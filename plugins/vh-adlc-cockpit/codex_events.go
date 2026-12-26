package cockpit

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"sync"
	"syscall"
	"time"
)

var codexHookKinds = []string{
	"SessionStart", "UserPromptSubmit", "PreModelRequest", "PermissionRequest",
	"SubagentStart", "SubagentStop", "Stop", "Interrupt",
}

type codexEvent struct {
	Kind      string `json:"hook_event_name"`
	SessionID string `json:"session_id"`
	ThreadID  string `json:"thread_id,omitempty"`
	TurnID    string `json:"turn_id,omitempty"`
	AgentID   string `json:"agent_id,omitempty"`
	AgentType string `json:"agent_type,omitempty"`
	Model     string `json:"model,omitempty"`
}

func (e codexEvent) valid() bool {
	if !codexID.MatchString(e.thread()) || (e.TurnID != "" && !codexID.MatchString(e.TurnID)) ||
		(e.AgentID != "" && !codexID.MatchString(e.AgentID)) {
		return false
	}
	return slices.Contains(codexHookKinds, e.Kind)
}

// Request observers can name a thread within a shared session. Legacy
// lifecycle hooks carry their routing identifier in session_id.
func (e codexEvent) thread() string {
	if e.ThreadID != "" {
		return e.ThreadID
	}
	return e.SessionID
}

func readCodexHook(input io.Reader) (codexEvent, error) {
	var event codexEvent
	if err := json.NewDecoder(io.LimitReader(input, 1<<20)).Decode(&event); err != nil {
		return codexEvent{}, err
	}
	if !codexID.MatchString(event.Model) {
		event.Model = ""
	}
	if !codexID.MatchString(event.AgentType) {
		event.AgentType = ""
	}
	return event, nil
}

func codexSocket(dir, id string) (string, error) {
	if !filepath.IsAbs(dir) {
		return "", errors.New("use an absolute path for the private Codex events directory")
	}
	info, err := os.Lstat(dir)
	if err != nil {
		return "", err
	}
	if !info.IsDir() || info.Mode().Perm()&0o077 != 0 {
		return "", errors.New("the Codex events directory must be private")
	}
	digest := sha256.Sum256([]byte(id))
	return filepath.Join(dir, hex.EncodeToString(digest[:12])+".sock"), nil
}

// RecordCodexHook forwards only the allowlisted metadata. With the panel
// closed there is no listener and no event history to write.
func RecordCodexHook(dir string, input io.Reader) error {
	event, err := readCodexHook(input)
	if err != nil || !event.valid() {
		return err
	}
	path, err := codexSocket(dir, event.thread())
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	conn, err := net.DialTimeout("unix", path, 100*time.Millisecond)
	if errors.Is(err, os.ErrNotExist) || errors.Is(err, syscall.ECONNREFUSED) {
		return nil
	}
	if err != nil {
		return fmt.Errorf("connecting to the Codex Observe listener: %w", err)
	}
	defer func() { _ = conn.Close() }()
	if err := conn.SetWriteDeadline(time.Now().Add(100 * time.Millisecond)); err != nil {
		return err
	}
	return json.NewEncoder(conn).Encode(event)
}

func listenCodexEvents(dir, session string) (*codexEventState, func() error, error) {
	path, err := codexSocket(dir, session)
	if err != nil {
		return nil, nil, err
	}
	listener, err := net.Listen("unix", path)
	if err != nil {
		return nil, nil, fmt.Errorf("binding the Codex Observe listener: %w", err)
	}
	state := &codexEventState{session: session}
	go func() {
		for {
			conn, err := listener.Accept()
			if err != nil {
				return
			}
			if conn.SetReadDeadline(time.Now().Add(100*time.Millisecond)) == nil {
				event, err := readCodexHook(io.LimitReader(conn, 2048))
				if err == nil {
					state.record(event, time.Now().UTC())
				}
			}
			_ = conn.Close()
		}
	}()
	return state, listener.Close, nil
}

type codexReading struct {
	Value      string    `json:"value"`
	ObservedAt time.Time `json:"observedAt"`
}

type codexChild struct {
	ID         string     `json:"id"`
	ParentID   string     `json:"parentId"`
	AgentType  string     `json:"agentType,omitempty"`
	State      string     `json:"state"`
	StartedAt  time.Time  `json:"startedAt"`
	ObservedAt time.Time  `json:"observedAt"`
	EndedAt    *time.Time `json:"endedAt,omitempty"`
	turn       string
}

type codexEventState struct {
	mu       sync.Mutex
	session  string
	turn     string
	activity *codexReading
	model    *codexReading
	children []codexChild
}

func (s *codexEventState) record(event codexEvent, at time.Time) {
	if event.thread() != s.session || !event.valid() {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if event.AgentID != "" {
		s.recordChild(event, at)
		return
	}
	if event.Kind == "UserPromptSubmit" || (s.turn == "" && event.Kind == "PreModelRequest") {
		s.turn = event.TurnID
	} else if s.turn != "" && event.TurnID != "" && s.turn != event.TurnID {
		return
	}
	if s.activity != nil && s.activity.Value == "idle" && s.turn != "" && s.turn == event.TurnID &&
		(event.Kind == "PermissionRequest" || event.Kind == "PreModelRequest") {
		return
	}
	if event.Model != "" {
		s.model = &codexReading{event.Model, at}
	}
	switch event.Kind {
	case "UserPromptSubmit", "PreModelRequest":
		s.activity = &codexReading{"running", at}
	case "PermissionRequest":
		s.activity = &codexReading{"waiting-permission", at}
	case "Stop", "Interrupt":
		s.activity = &codexReading{"idle", at}
	}
}

func (s *codexEventState) recordChild(event codexEvent, at time.Time) {
	// The lifecycle hook binds the child to this session. Its turn belongs
	// to the child, so only compare it with other events for that child.
	if event.AgentID == s.session || event.TurnID == "" {
		return
	}
	for i := range s.children {
		child := &s.children[i]
		if child.ID != event.AgentID {
			continue
		}
		if event.Kind == "SubagentStart" && child.turn != event.TurnID {
			*child = s.newChild(event, at)
		} else if child.turn == event.TurnID && child.EndedAt == nil {
			switch event.Kind {
			case "SubagentStop":
				child.State, child.ObservedAt, child.EndedAt = "completed", at, &at
			case "PermissionRequest":
				child.State, child.ObservedAt = "waiting-permission", at
			case "PreModelRequest":
				child.State, child.ObservedAt = "running", at
			}
		}
		return
	}
	if event.Kind == "SubagentStart" {
		const maxObservedChildren = 64
		if len(s.children) >= maxObservedChildren {
			s.children = s.children[1:]
		}
		s.children = append(s.children, s.newChild(event, at))
	}
}

func (s *codexEventState) newChild(event codexEvent, at time.Time) codexChild {
	return codexChild{
		ID: event.AgentID, ParentID: s.session, AgentType: event.AgentType,
		State: "running", StartedAt: at, ObservedAt: at, turn: event.TurnID,
	}
}

func (s *codexEventState) addTo(snapshot *codexSnapshot) {
	if s == nil || snapshot.Binding.SessionID != s.session {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	snapshot.LiveActivity = s.activity
	snapshot.Model = s.model
	snapshot.Children = append([]codexChild(nil), s.children...)
	sort.Slice(snapshot.Children, func(i, j int) bool {
		return snapshot.Children[i].StartedAt.Before(snapshot.Children[j].StartedAt)
	})
}
