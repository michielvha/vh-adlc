// Package policy holds the idle-action authority inside a qualified native
// adapter. The browser renderer and the hook recorder have no access to it.
package policy

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"slices"
	"sync"
	"time"
)

type Mode string

const (
	Observe  Mode = ""
	KeepWarm Mode = "keep-warm"
	Compact  Mode = "compact"
)

type Decision int

const (
	OwnerDeclined Decision = iota
	OwnerApproved
	AutomaticApproval
	ExistingGrant
)

type Outcome string

const (
	Pending   Outcome = "pending"
	Completed Outcome = "completed"
	Failed    Outcome = "failed"
)

var (
	ErrObserve          = errors.New("the session is in Observe")
	ErrUnavailable      = errors.New("the host cannot verify control of this session")
	ErrApproval         = errors.New("the exact policy needs a verified owner decision")
	ErrPreflight        = errors.New("the host did not verify an eligible idle action")
	ErrControllerExists = errors.New("the session already has a controller")
	ErrUnresolved       = errors.New("an earlier idle action needs a verified outcome")
	ErrBudget           = errors.New("the idle period has no more attempts for this policy")
	ErrState            = errors.New("the local idle-action ledger cannot be trusted")
)

type Session struct {
	Host, Account, ID string
}

type Binding struct {
	Session  `json:"session"`
	Instance string
}

type HostState struct {
	Binding
	Enabled, Installed, OwnerControl, AtomicDispatch bool
	Idle, Busy, WaitingApproval, Compacting          bool
	WarmReady, CompactReady                          bool
	// Revision changes on a relevant host-state transition. IdlePeriod
	// advances on new user activity and survives a controller restart.
	Revision, IdlePeriod uint64
	Warm                 RenewalWindow
	Compaction           CompactionWindow
}

func (s HostState) qualified(binding Binding, mode Mode) bool {
	ready := mode == KeepWarm && s.WarmReady || mode == Compact && s.CompactReady && s.Compaction.qualified()
	return ready && s.Binding == binding && s.Enabled && s.Installed &&
		s.OwnerControl && s.AtomicDispatch && s.Revision > 0 && s.IdlePeriod > 0
}

type Challenge struct {
	Binding
	ID        string
	Policy    Mode
	ExpiresAt time.Time
	Compact   CompactionTerms
}

type Approval struct {
	Challenge
	Decision Decision
}

type Receipt struct {
	Binding
	ID                          string
	Policy                      Mode
	IdlePeriod                  uint64
	ExpiresAt                   time.Time
	Outcome                     Outcome
	Warm                        RenewalWindow `json:"warm,omitzero"`
	ContextBefore, ContextAfter uint64
}

type Resolution struct {
	Binding
	ID         string
	Outcome    Outcome
	Warm       RenewalResult
	Compaction CompactionResult
}

// Host is implemented by a qualified native adapter. Inspect and Lookup read
// attested state for the exact root, and Confirm obtains the owner's decision
// through the host's own control. The caller cannot supply an approval result.
type Host interface {
	Inspect(context.Context) (HostState, error)
	Confirm(context.Context, Challenge) (Approval, error)
	// Submit atomically compares the expected state and the request's expiry
	// at the host's action boundary. False with no error attests no request
	// was sent. An error leaves its outcome unknown.
	Submit(context.Context, HostState, Receipt) (bool, error)
	Lookup(context.Context, Receipt) (Resolution, error)
}

type Manager struct {
	mu          sync.Mutex
	store       *store
	ledger      ledger
	now         func() time.Time
	controllers map[Session]*Controller
	closed      bool
	fault       error
}

type Controller struct {
	manager *Manager
	binding Binding
	host    Host

	requesting bool
	revision   uint64
	consent    Challenge
}

func Open(dir string, now func() time.Time) (*Manager, error) {
	file, data, err := openStore(dir)
	if err != nil {
		return nil, err
	}
	if now == nil {
		now = time.Now
	}
	return &Manager{store: file, ledger: data, now: now, controllers: make(map[Session]*Controller)}, nil
}

func (m *Manager) Attach(binding Binding, host Host) (*Controller, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if !binding.valid() || host == nil || m.closed || m.fault != nil {
		return nil, ErrUnavailable
	}
	if m.controllers[binding.Session] != nil {
		return nil, ErrControllerExists
	}
	c := &Controller{manager: m, binding: binding, host: host}
	m.controllers[binding.Session] = c
	return c, nil
}

func (m *Manager) Close() error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.closed {
		return nil
	}
	m.closed = true
	clear(m.controllers)
	return m.store.close()
}

func (m *Manager) SetStopped(stopped bool) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, c := range m.controllers {
		c.expire()
	}
	data := m.ledger
	data.Stopped = stopped
	return m.persist(data)
}

func (c *Controller) Detach() {
	m := c.manager
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.controllers[c.binding.Session] == c {
		delete(m.controllers, c.binding.Session)
	}
}

func (c *Controller) Stop() {
	m := c.manager
	m.mu.Lock()
	defer m.mu.Unlock()
	c.expire()
}

func (c *Controller) expire() {
	c.revision++
	c.consent = Challenge{}
}

func (c *Controller) active() bool {
	m := c.manager
	return !m.closed && m.fault == nil && m.controllers[c.binding.Session] == c
}

func (c *Controller) Arm(ctx context.Context, mode Mode, expires time.Time) error {
	m := c.manager
	m.mu.Lock()
	if !c.active() || m.ledger.Stopped {
		m.mu.Unlock()
		return ErrUnavailable
	}
	if c.requesting {
		m.mu.Unlock()
		return ErrApproval
	}
	if m.ledger.entry(c.binding.Session).pending() != nil {
		m.mu.Unlock()
		return ErrUnresolved
	}
	c.expire()
	revision := c.revision
	c.requesting = true
	m.mu.Unlock()

	challenge := Challenge{Binding: c.binding, ID: rand.Text(), Policy: mode, ExpiresAt: expires.UTC()}
	check, err := c.host.Inspect(ctx)
	if mode == Compact {
		challenge.Compact = check.Compaction.CompactionTerms
	}
	var approval Approval
	if err == nil && check.qualified(c.binding, mode) && m.now().Before(expires) {
		approval, err = c.host.Confirm(ctx, challenge)
	}
	if err == nil && approval.Decision == OwnerApproved && approval.Challenge == challenge {
		check, err = c.host.Inspect(ctx)
	}

	m.mu.Lock()
	defer m.mu.Unlock()
	c.requesting = false
	if err != nil {
		return fmt.Errorf("%w: native approval flow failed", ErrApproval)
	}
	if !c.active() || m.ledger.Stopped || c.revision != revision ||
		!m.now().Before(expires) || ctx.Err() != nil ||
		approval.Decision != OwnerApproved || approval.Challenge != challenge || !check.qualified(c.binding, mode) ||
		(mode == Compact && challenge.Compact != check.Compaction.CompactionTerms) {
		return ErrApproval
	}
	c.consent = challenge
	return nil
}

func (c *Controller) Dispatch(ctx context.Context) error {
	m := c.manager
	m.mu.Lock()
	defer m.mu.Unlock()
	if !c.active() || c.consent.Policy == Observe || m.ledger.Stopped || !m.now().Before(c.consent.ExpiresAt) {
		c.expire()
		return ErrObserve
	}
	previous := m.ledger.entry(c.binding.Session)
	if previous.pending() != nil {
		return ErrUnresolved
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	state, err := c.host.Inspect(ctx)
	if err != nil || !state.qualified(c.binding, c.consent.Policy) {
		c.expire()
		return ErrUnavailable
	}
	if !state.Idle || state.Busy || state.WaitingApproval || state.Compacting || ctx.Err() != nil {
		return ErrPreflight
	}
	if state.IdlePeriod < previous.IdlePeriod {
		c.expire()
		return ErrUnavailable
	}

	receipt := Receipt{
		Binding: c.binding, ID: rand.Text(), Policy: c.consent.Policy,
		IdlePeriod: state.IdlePeriod, ExpiresAt: c.consent.ExpiresAt, Outcome: Pending,
	}
	switch receipt.Policy {
	case KeepWarm:
		if !state.Warm.due(m.now()) {
			return ErrPreflight
		}
		receipt.Warm = state.Warm
		receipt.ExpiresAt = earlier(receipt.ExpiresAt, state.Warm.deadline())
	case Compact:
		if c.consent.Compact != state.Compaction.CompactionTerms || !state.Compaction.due(m.now()) {
			return ErrPreflight
		}
		if state.Compaction.Trigger == CacheExpiry {
			receipt.ExpiresAt = earlier(receipt.ExpiresAt, state.Compaction.ExpiresAt)
		}
	}
	prepared, err := previous.reserve(receipt)
	if err != nil {
		return err
	}
	if err := m.saveEntry(c.binding.Session, prepared); err != nil {
		return err
	}
	sent, err := c.host.Submit(ctx, state, receipt)
	if err != nil {
		c.expire()
		return ErrUnresolved
	}
	if !sent {
		c.expire()
		if err := m.saveEntry(c.binding.Session, previous); err != nil {
			return err
		}
		return ErrPreflight
	}
	return nil
}

func (c *Controller) Reconcile(ctx context.Context) error {
	m := c.manager
	m.mu.Lock()
	defer m.mu.Unlock()
	if !c.active() {
		return ErrUnavailable
	}
	entry := m.ledger.entry(c.binding.Session)
	pending := entry.pending()
	if pending == nil {
		return nil
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	state, err := c.host.Inspect(ctx)
	if err != nil || state.Binding != c.binding {
		return ErrUnavailable
	}
	result, err := c.host.Lookup(ctx, *pending)
	if err != nil || result.Binding != pending.Binding || result.ID != pending.ID ||
		(result.Outcome != Completed && result.Outcome != Failed) {
		return ErrUnresolved
	}
	if pending.Policy == KeepWarm && (result.Outcome != Completed || !pending.Warm.renewed(result.Warm)) {
		result.Outcome = Failed
		c.expire()
	}
	entry.Receipts = slices.Clone(entry.Receipts)
	record := &entry.Receipts[len(entry.Receipts)-1]
	record.Outcome = result.Outcome
	if pending.Policy == Compact && result.Outcome == Completed {
		record.ContextBefore, record.ContextAfter = result.Compaction.Before, result.Compaction.After
		if !result.Compaction.valid() {
			record.Outcome = Failed
			c.expire()
		}
	}
	return m.saveEntry(c.binding.Session, entry)
}

func (c *Controller) Receipts() []Receipt {
	m := c.manager
	m.mu.Lock()
	defer m.mu.Unlock()
	if !c.active() {
		return nil
	}
	return slices.Clone(m.ledger.entry(c.binding.Session).Receipts)
}

// Reset removes confirmed history. The pending action and the attempt budget
// survive so a reset cannot repeat a possibly accepted request.
func (c *Controller) Reset() error {
	m := c.manager
	m.mu.Lock()
	defer m.mu.Unlock()
	if !c.active() {
		return ErrUnavailable
	}
	c.expire()
	entry := m.ledger.entry(c.binding.Session)
	entry.Receipts = nil
	if pending := m.ledger.entry(c.binding.Session).pending(); pending != nil {
		entry.Receipts = []Receipt{*pending}
	}
	return m.saveEntry(c.binding.Session, entry)
}
