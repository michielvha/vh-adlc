package policy

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"maps"
	"os"
	"regexp"
	"slices"
	"syscall"
)

const (
	stateVersion = 1
	maxSessions  = 128
	maxReceipts  = 8
	maxStateSize = 1 << 20
)

const stateName = "idle-actions.json"

var identifier = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$`)

func (b Binding) valid() bool {
	return (b.Host == "codex" || b.Host == "claude") && identifier.MatchString(b.Account) &&
		identifier.MatchString(b.ID) && identifier.MatchString(b.Instance)
}

func (s Session) key() string {
	hash := sha256.Sum256([]byte(s.Host + "\x00" + s.Account + "\x00" + s.ID))
	return hex.EncodeToString(hash[:])
}

type ledger struct {
	Version  int                   `json:"version"`
	Stopped  bool                  `json:"stopped"`
	Sessions map[string]sessionLog `json:"sessions"`
}

type sessionLog struct {
	IdlePeriod    uint64
	Warm, Compact int
	Receipts      []Receipt
}

func (l ledger) entry(session Session) sessionLog { return l.Sessions[session.key()] }

func (s sessionLog) pending() *Receipt {
	if len(s.Receipts) == 0 || s.Receipts[len(s.Receipts)-1].Outcome != Pending {
		return nil
	}
	receipt := s.Receipts[len(s.Receipts)-1]
	return &receipt
}

func (s sessionLog) reserve(receipt Receipt) (sessionLog, error) {
	if s.IdlePeriod != receipt.IdlePeriod {
		s.IdlePeriod, s.Warm, s.Compact = receipt.IdlePeriod, 0, 0
	}
	switch receipt.Policy {
	case KeepWarm:
		if s.Warm >= 2 {
			return sessionLog{}, ErrBudget
		}
		s.Warm++
	case Compact:
		if s.Compact >= 1 {
			return sessionLog{}, ErrBudget
		}
		s.Compact++
	}
	retained := s.Receipts[max(0, len(s.Receipts)-maxReceipts+1):]
	s.Receipts = append(slices.Clone(retained), receipt)
	return s, nil
}

func (m *Manager) saveEntry(session Session, entry sessionLog) error {
	key := session.key()
	data := m.ledger
	if _, exists := data.Sessions[key]; !exists && len(data.Sessions) >= maxSessions {
		return ErrBudget
	}
	data.Sessions = maps.Clone(data.Sessions)
	data.Sessions[key] = entry
	return m.persist(data)
}

func (m *Manager) persist(data ledger) error {
	if m.closed || m.fault != nil {
		return ErrState
	}
	if err := m.store.save(data); err != nil {
		m.fault = err
		return errors.Join(ErrState, err)
	}
	m.ledger = data
	return nil
}

type store struct {
	root *os.Root
	lock *os.File
}

func openStore(path string) (*store, ledger, error) {
	if err := os.MkdirAll(path, 0o700); err != nil {
		return nil, ledger{}, err
	}
	info, err := os.Lstat(path)
	if err != nil || !info.IsDir() || info.Mode().Perm()&0o077 != 0 {
		return nil, ledger{}, ErrState
	}
	root, err := os.OpenRoot(path)
	if err != nil {
		return nil, ledger{}, err
	}
	lock, err := root.OpenFile("writer.lock", os.O_CREATE|os.O_RDWR|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0o600)
	if err != nil {
		_ = root.Close()
		return nil, ledger{}, err
	}
	file := &store{root: root, lock: lock}
	lockInfo, err := lock.Stat()
	if err != nil || !lockInfo.Mode().IsRegular() || lockInfo.Mode().Perm()&0o077 != 0 {
		_ = file.close()
		return nil, ledger{}, ErrState
	}
	if err := syscall.Flock(int(lock.Fd()), syscall.LOCK_EX|syscall.LOCK_NB); err != nil {
		_ = file.close()
		return nil, ledger{}, errors.Join(ErrControllerExists, err)
	}
	data, err := file.load()
	if err != nil {
		_ = file.close()
		return nil, ledger{}, errors.Join(ErrState, err)
	}
	return file, data, nil
}

func (s *store) close() error { return errors.Join(s.lock.Close(), s.root.Close()) }

func (s *store) load() (ledger, error) {
	f, err := s.root.OpenFile(stateName, os.O_RDONLY|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0)
	if errors.Is(err, os.ErrNotExist) {
		return ledger{Version: stateVersion, Sessions: make(map[string]sessionLog)}, nil
	}
	if err != nil {
		return ledger{}, err
	}
	defer func() { _ = f.Close() }()
	info, err := f.Stat()
	if err != nil || !info.Mode().IsRegular() || info.Mode().Perm()&0o077 != 0 || info.Size() > maxStateSize {
		return ledger{}, ErrState
	}
	bytes, err := io.ReadAll(io.LimitReader(f, maxStateSize+1))
	var data ledger
	if err != nil || len(bytes) > maxStateSize || json.Unmarshal(bytes, &data) != nil ||
		data.Version != stateVersion || data.Sessions == nil || len(data.Sessions) > maxSessions {
		return ledger{}, ErrState
	}
	for key, log := range data.Sessions {
		if len(log.Receipts) > maxReceipts || log.Warm < 0 || log.Warm > 2 || log.Compact < 0 || log.Compact > 1 {
			return ledger{}, ErrState
		}
		for i, receipt := range log.Receipts {
			if !receipt.valid() || key != receipt.key() || !identifier.MatchString(receipt.ID) ||
				receipt.IdlePeriod == 0 || receipt.IdlePeriod > log.IdlePeriod ||
				(receipt.Policy != Compact && receipt.Policy != KeepWarm) ||
				(receipt.Policy == KeepWarm && !receipt.Warm.valid()) {
				return ledger{}, ErrState
			}
			switch receipt.Outcome {
			case Completed, Failed:
			case Pending:
				if i != len(log.Receipts)-1 || receipt.IdlePeriod != log.IdlePeriod {
					return ledger{}, ErrState
				}
			default:
				return ledger{}, ErrState
			}
		}
	}
	return data, nil
}

func (s *store) save(data ledger) error {
	body, err := json.Marshal(data)
	if err != nil || len(body) > maxStateSize {
		return ErrState
	}
	dir, err := s.root.Open(".")
	if err != nil {
		return err
	}
	defer func() { _ = dir.Close() }()
	tempName := ".idle-actions-" + rand.Text()
	temp, err := s.root.OpenFile(tempName, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	defer func() { _ = s.root.Remove(tempName) }()
	_, err = temp.Write(body)
	if err == nil {
		err = temp.Sync()
	}
	if err := errors.Join(err, temp.Close()); err != nil {
		return err
	}
	if err := s.root.Rename(tempName, stateName); err != nil {
		return err
	}
	return dir.Sync()
}
