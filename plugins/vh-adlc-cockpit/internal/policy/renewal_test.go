package policy

import (
	"errors"
	"testing"
	"time"
)

func warmFixture(now time.Time) RenewalWindow {
	return RenewalWindow{
		Prefix:           Prefix{ID: "host-prefix", Provider: "fixture-provider", Model: "fixture-model", Tokens: 4096},
		LastUserActivity: now.Add(-4 * time.Minute), ObservedAt: now,
		ExpiresAt: now.Add(time.Minute), TTL: 5 * time.Minute, Lead: time.Minute,
		MinimumTokens: 1024, MaximumSuffixWrites: 8, Authoritative: true,
	}
}

func renewFixture(window RenewalWindow) RenewalResult {
	return RenewalResult{
		Prefix: window.Prefix, CacheRead: window.Tokens, CacheWrites: 3,
		ExpiresAt: window.ExpiresAt.Add(time.Minute), Verified: true,
	}
}

func TestWarmWindowRequiresAConfirmedDueCache(t *testing.T) {
	_, _, host, controller, now := fixture(t)
	window := warmFixture(now())
	host.state.Warm = window
	if err := controller.Arm(t.Context(), KeepWarm, now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	for name, modify := range map[string]func(*RenewalWindow){
		"estimated expiry": func(w *RenewalWindow) { w.Authoritative = false },
		"missing prefix":   func(w *RenewalWindow) { w.ID = "" },
		"already expired":  func(w *RenewalWindow) { w.ExpiresAt = now() },
		"before lead":      func(w *RenewalWindow) { w.Lead = 30 * time.Second },
		"below minimum":    func(w *RenewalWindow) { w.Tokens = w.MinimumTokens - 1 },
		"hard stop":        func(w *RenewalWindow) { w.LastUserActivity = now().Add(-2 * w.TTL) },
	} {
		t.Run(name, func(t *testing.T) {
			host.state.Warm = window
			modify(&host.state.Warm)
			if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrPreflight) {
				t.Fatalf("unqualified window dispatched: %v", err)
			}
			if len(host.submissions) != 0 || len(controller.Receipts()) != 0 {
				t.Fatal("ineligible cache sent an action")
			}
		})
	}
	host.state.Warm = window
	if err := controller.Dispatch(t.Context()); err != nil {
		t.Fatal(err)
	}
	if len(host.submissions) != 1 || !host.submissions[0].ExpiresAt.Equal(window.ExpiresAt) {
		t.Fatalf("native expiry did not limit the request: %+v", host.submissions)
	}
	if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrUnresolved) {
		t.Fatalf("renewal while result is pending: %v", err)
	}
}

func TestRenewalNeedsAFullHitAndBoundedSideEffects(t *testing.T) {
	for name, change := range map[string]func(*RenewalResult){
		"no provider receipt": func(r *RenewalResult) { r.Verified = false },
		"partial hit":         func(r *RenewalResult) { r.CacheRead-- },
		"prefix rewrite":      func(r *RenewalResult) { r.ID = "different-prefix" },
		"different model":     func(r *RenewalResult) { r.Model = "different-model" },
		"different provider":  func(r *RenewalResult) { r.Provider = "different-provider" },
		"unbounded write":     func(r *RenewalResult) { r.CacheWrites = 9 },
		"turn added":          func(r *RenewalResult) { r.ChatTurns = 1 },
		"tools used":          func(r *RenewalResult) { r.ToolCalls = 1 },
		"workspace touched":   func(r *RenewalResult) { r.WorkspaceAccesses = 1 },
		"expiry unchanged":    func(r *RenewalResult) { r.ExpiresAt = time.Time{} },
	} {
		t.Run(name, func(t *testing.T) {
			_, _, host, controller, now := fixture(t)
			host.state.Warm = warmFixture(now())
			host.outcome = Completed
			host.fixResult = func(r *Resolution) { change(&r.Warm) }
			if err := controller.Arm(t.Context(), KeepWarm, now().Add(time.Hour)); err != nil {
				t.Fatal(err)
			}
			if err := controller.Dispatch(t.Context()); err != nil {
				t.Fatal(err)
			}
			if err := controller.Reconcile(t.Context()); err != nil {
				t.Fatal(err)
			}
			if receipts := controller.Receipts(); len(receipts) != 1 || receipts[0].Outcome != Failed {
				t.Fatalf("an unverified renewal was accepted: %+v", receipts)
			}
			if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrObserve) {
				t.Fatalf("unverified renewal left automatic actions enabled: %v", err)
			}
		})
	}
}
