package policy

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"sync"
	"testing"
	"time"
)

type fixtureHost struct {
	state       HostState
	vote        Decision
	decide      func(Challenge) Decision
	prompts     []Challenge
	change      func(*Challenge)
	beforeSend  func(*HostState)
	outcome     Outcome
	fixResult   func(*Resolution)
	lostAck     bool
	submissions []Receipt
}

func (h *fixtureHost) Inspect(context.Context) (HostState, error) { return h.state, nil }

func (h *fixtureHost) Confirm(_ context.Context, challenge Challenge) (Approval, error) {
	h.prompts = append(h.prompts, challenge)
	vote := h.vote
	if h.decide != nil {
		vote = h.decide(challenge)
	}
	if h.change != nil {
		h.change(&challenge)
	}
	return Approval{Challenge: challenge, Decision: vote}, nil
}

func (h *fixtureHost) Submit(_ context.Context, expected HostState, request Receipt) (bool, error) {
	if h.beforeSend != nil {
		h.beforeSend(&h.state)
	}
	if h.state != expected {
		return false, nil
	}
	h.submissions = append(h.submissions, request)
	if h.lostAck {
		return false, errors.New("fixture connection dropped after acceptance")
	}
	return true, nil
}

func (h *fixtureHost) Lookup(_ context.Context, request Receipt) (Resolution, error) {
	result := Resolution{
		Binding: request.Binding, ID: request.ID, Outcome: h.outcome, Warm: renewFixture(request.Warm),
		Compaction: CompactionResult{Verified: true, HistoryRecoverable: true},
	}
	if h.fixResult != nil {
		h.fixResult(&result)
	}
	return result, nil
}

func fixture(t *testing.T) (*Manager, string, *fixtureHost, *Controller, func() time.Time) {
	t.Helper()
	root := filepath.Join(t.TempDir(), "policy")
	anchor := time.Now().UTC()
	now := func() time.Time { return anchor }
	manager, err := Open(root, now)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = manager.Close() })
	binding := Binding{Session: Session{Host: "codex", Account: "owner", ID: "chat"}, Instance: "native-1"}
	base, candidate := matchedUsage()
	candidate.Plan.Return--
	offer := CompareUsage(Subscription, base, candidate)
	host := &fixtureHost{
		state: HostState{
			Binding: binding, Enabled: true, Installed: true, OwnerControl: true,
			AtomicDispatch: true, Idle: true, IdlePeriod: 11, Revision: 9, CompactReady: true, WarmReady: true,
			Warm: warmFixture(anchor), Compaction: compactFixture(anchor), WarmOffer: offer, CompactOffer: offer,
			Version: base.Scope.Version, Provider: base.Scope.Provider, Model: base.Scope.Model, Accounting: Subscription,
		},
		vote: OwnerApproved,
	}
	controller, err := manager.Attach(binding, host)
	if err != nil {
		t.Fatal(err)
	}
	return manager, root, host, controller, now
}

func TestOwnerApprovalIsExactAndUnavailableWithoutHostControl(t *testing.T) {
	for name, modify := range map[string]func(*fixtureHost){
		"automatic reviewer": func(h *fixtureHost) { h.vote = AutomaticApproval },
		"existing grant":     func(h *fixtureHost) { h.vote = ExistingGrant },
		"declined":           func(h *fixtureHost) { h.vote = OwnerDeclined },
		"foreign session":    func(h *fixtureHost) { h.change = func(c *Challenge) { c.Session.ID = "fork" } },
		"foreign account":    func(h *fixtureHost) { h.change = func(c *Challenge) { c.Account = "other" } },
		"different policy":   func(h *fixtureHost) { h.change = func(c *Challenge) { c.Policy = KeepWarm } },
		"no human control":   func(h *fixtureHost) { h.state.OwnerControl = false },
		"no atomic guard":    func(h *fixtureHost) { h.state.AtomicDispatch = false },
		"switched during approval": func(h *fixtureHost) {
			h.change = func(*Challenge) { h.state.Instance = "new-connection" }
		},
	} {
		t.Run(name, func(t *testing.T) {
			_, _, host, controller, now := fixture(t)
			modify(host)
			if err := controller.Arm(t.Context(), Compact, now().Add(time.Hour)); err == nil {
				t.Fatal("armed without the exact native owner decision")
			}
			if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrObserve) {
				t.Fatalf("dispatch after rejected arm: %v", err)
			}
			if len(host.submissions) != 0 {
				t.Fatal("unapproved request reached the host")
			}
		})
	}
}

func TestNativePreflightAndActivityRaces(t *testing.T) {
	for name, race := range map[string]func(*HostState){
		"user activity":  func(s *HostState) { s.Idle = false },
		"tool running":   func(s *HostState) { s.Busy = true },
		"approval wait":  func(s *HostState) { s.WaitingApproval = true },
		"native compact": func(s *HostState) { s.Compacting = true },
		"external child": func(s *HostState) { s.Busy = true },
		"disconnect":     func(s *HostState) { s.Instance = "new-connection" },
		"same-name fork": func(s *HostState) { s.ID = "same-label-different-id" },
		"plugin disable": func(s *HostState) { s.Enabled = false },
		"plugin removal": func(s *HostState) { s.Installed = false },
	} {
		t.Run(name, func(t *testing.T) {
			_, _, host, controller, now := fixture(t)
			if err := controller.Arm(t.Context(), Compact, now().Add(time.Hour)); err != nil {
				t.Fatal(err)
			}
			host.beforeSend = race
			if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrPreflight) {
				t.Fatalf("lost native preflight: %v", err)
			}
			if len(host.submissions) != 0 || len(controller.Receipts()) != 0 {
				t.Fatal("a native race produced a submission or a retained receipt")
			}
			host.beforeSend = nil
			if err := controller.Dispatch(t.Context()); err == nil {
				t.Fatal("ineligible or detached host accepted a later dispatch")
			}
		})
	}
}

func TestOneControllerAndOneSubmissionAcrossConcurrentCalls(t *testing.T) {
	manager, root, host, controller, now := fixture(t)
	if _, err := manager.Attach(host.state.Binding, host); !errors.Is(err, ErrControllerExists) {
		t.Fatalf("second controller: %v", err)
	}
	if other, err := Open(root, now); err == nil {
		_ = other.Close()
		t.Fatal("second process could open the private ledger")
	}
	if err := controller.Arm(t.Context(), Compact, now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	var calls sync.WaitGroup
	for range 10 {
		calls.Go(func() { _ = controller.Dispatch(t.Context()) })
	}
	calls.Wait()
	if got := len(host.submissions); got != 1 {
		t.Fatalf("host submissions = %d, want 1", got)
	}
	host.outcome = Completed
	if err := controller.Reconcile(t.Context()); err != nil {
		t.Fatal(err)
	}
	if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrBudget) {
		t.Fatalf("same idle period dispatched twice: %v", err)
	}
}

func TestUnknownReceiptSurvivesResetAndRestart(t *testing.T) {
	manager, root, host, controller, now := fixture(t)
	if err := controller.Arm(t.Context(), Compact, now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	host.lostAck = true
	if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrUnresolved) {
		t.Fatalf("lost acknowledgement: %v", err)
	}
	sent := host.submissions[0]
	if err := controller.Reset(); err != nil {
		t.Fatal(err)
	}
	if err := manager.Close(); err != nil {
		t.Fatal(err)
	}
	fresh, err := Open(root, now)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = fresh.Close() }()
	host.state.Instance = "native-2"
	reopened, err := fresh.Attach(host.state.Binding, host)
	if err != nil {
		t.Fatal(err)
	}
	if err := reopened.Dispatch(t.Context()); !errors.Is(err, ErrObserve) {
		t.Fatalf("reopened armed: %v", err)
	}
	if got := reopened.Receipts(); !reflect.DeepEqual(got, []Receipt{sent}) {
		t.Fatalf("unresolved receipt after restart = %+v, want %+v", got, sent)
	}
	if err := reopened.Arm(t.Context(), Compact, now().Add(time.Hour)); !errors.Is(err, ErrUnresolved) {
		t.Fatalf("rearm with unresolved native action: %v", err)
	}
	host.outcome = Completed
	host.fixResult = func(r *Resolution) { r.ID = "different-action" }
	if err := reopened.Reconcile(t.Context()); !errors.Is(err, ErrUnresolved) {
		t.Fatalf("mismatched completion cleared the pending receipt: %v", err)
	}
	host.fixResult = nil
	if err := reopened.Reconcile(t.Context()); err != nil {
		t.Fatal(err)
	}
	if err := reopened.Reset(); err != nil {
		t.Fatal(err)
	}
	host.lostAck = false
	if err := reopened.Arm(t.Context(), Compact, now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	if err := reopened.Dispatch(t.Context()); !errors.Is(err, ErrBudget) {
		t.Fatalf("reset erased the prior idle-period attempt: %v", err)
	}
	host.state.IdlePeriod++
	if err := reopened.Dispatch(t.Context()); err != nil || len(host.submissions) != 2 {
		t.Fatalf("fresh idle period: %v, %d submissions", err, len(host.submissions))
	}
}

func TestStopRevokesPendingConsentAndSurvivesReopen(t *testing.T) {
	manager, root, host, controller, now := fixture(t)
	started, release := make(chan struct{}), make(chan struct{})
	host.change = func(*Challenge) {
		close(started)
		<-release
	}
	approval := make(chan error, 1)
	go func() { approval <- controller.Arm(t.Context(), KeepWarm, now().Add(time.Hour)) }()
	<-started
	err := manager.SetStopped(true)
	close(release)
	if err != nil {
		t.Fatal(err)
	}
	if err := <-approval; !errors.Is(err, ErrApproval) {
		t.Fatalf("global stop left an in-flight consent valid: %v", err)
	}
	if err := manager.Close(); err != nil {
		t.Fatal(err)
	}
	fresh, err := Open(root, now)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = fresh.Close() }()
	host.change = nil
	reopened, err := fresh.Attach(host.state.Binding, host)
	if err != nil {
		t.Fatal(err)
	}
	if err := reopened.Arm(t.Context(), KeepWarm, now().Add(time.Hour)); !errors.Is(err, ErrUnavailable) {
		t.Fatalf("restart cleared the global stop: %v", err)
	}
	if err := fresh.SetStopped(false); err != nil {
		t.Fatal(err)
	}
	if err := reopened.Dispatch(t.Context()); !errors.Is(err, ErrObserve) {
		t.Fatalf("clearing stop restored previous consent: %v", err)
	}
}

func TestReceiptHistoryAndWarmAttemptsAreBounded(t *testing.T) {
	_, _, host, controller, now := fixture(t)
	host.outcome = Completed
	if err := controller.Arm(t.Context(), KeepWarm, now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	for range maxReceipts {
		for range 2 {
			if err := controller.Dispatch(t.Context()); err != nil {
				t.Fatal(err)
			}
			if err := controller.Reconcile(t.Context()); err != nil {
				t.Fatal(err)
			}
		}
		if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrBudget) {
			t.Fatalf("third renewal: %v", err)
		}
		host.state.IdlePeriod++
	}
	if receipts := controller.Receipts(); len(receipts) != maxReceipts || receipts[0].ID == host.submissions[0].ID {
		t.Fatalf("receipt history did not discard old outcomes: %+v", receipts)
	}
}

func TestUnknownStateVersionCannotArm(t *testing.T) {
	root := filepath.Join(t.TempDir(), "policy")
	if err := os.Mkdir(root, 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(root, stateName), []byte(`{"version":50,"sessions":{}}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if manager, err := Open(root, time.Now); !errors.Is(err, ErrState) {
		if manager != nil {
			_ = manager.Close()
		}
		t.Fatalf("unknown on-disk state opened: %v", err)
	}
}
