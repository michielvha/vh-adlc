package policy

import (
	"errors"
	"testing"
	"time"
)

func compactFixture(now time.Time) CompactionWindow {
	return CompactionWindow{
		CompactionTerms:  CompactionTerms{Trigger: ElapsedIdle, MinimumIdle: time.Minute, MinimumContext: 1000},
		LastUserActivity: now.Add(-2 * time.Minute), ContextTokens: 2000, IdleClock: true, Recoverable: true,
	}
}

func TestCompactionTriggerAndContinuationRequirements(t *testing.T) {
	_, _, host, controller, now := fixture(t)
	for _, test := range []struct {
		name   string
		modify func(*CompactionWindow)
	}{
		{"unverified idle clock", func(w *CompactionWindow) { w.IdleClock = false }},
		{"native history unavailable", func(w *CompactionWindow) { w.Recoverable = false }},
		{"minimum idle", func(w *CompactionWindow) { w.LastUserActivity = now() }},
		{"minimum context", func(w *CompactionWindow) { w.ContextTokens = 500 }},
		{"elapsed despite authoritative expiry", func(w *CompactionWindow) { w.AuthoritativeExpiry = true }},
		{"missed cache window", func(w *CompactionWindow) {
			w.Trigger = CacheExpiry
			w.AuthoritativeExpiry = true
			w.ExpiresAt, w.Lead = now(), time.Minute
		}},
	} {
		t.Run(test.name, func(t *testing.T) {
			host.state.Compaction = compactFixture(now())
			test.modify(&host.state.Compaction)
			err := controller.Arm(t.Context(), Compact, now().Add(time.Hour))
			if err == nil {
				err = controller.Dispatch(t.Context())
			}
			if err == nil || len(host.submissions) != 0 {
				t.Fatalf("unqualified compaction reached the host: %v", err)
			}
		})
	}
}

func TestCompactionCompletionDistinguishesSizeFromNativeHistory(t *testing.T) {
	for _, test := range []struct {
		name    string
		result  CompactionResult
		outcome Outcome
	}{
		{"verified reduction", CompactionResult{Verified: true, HistoryRecoverable: true, Before: 2000, After: 420}, Completed},
		{"size unavailable", CompactionResult{Verified: true, HistoryRecoverable: true}, Completed},
		{"history unavailable", CompactionResult{Verified: true}, Failed},
		{"context grew", CompactionResult{Verified: true, HistoryRecoverable: true, Before: 2000, After: 2400}, Failed},
	} {
		t.Run(test.name, func(t *testing.T) {
			_, _, host, controller, now := fixture(t)
			host.state.Compaction = compactFixture(now())
			host.outcome = Completed
			host.fixResult = func(r *Resolution) { r.Compaction = test.result }
			if err := controller.Arm(t.Context(), Compact, now().Add(time.Hour)); err != nil {
				t.Fatal(err)
			}
			if err := controller.Dispatch(t.Context()); err != nil {
				t.Fatal(err)
			}
			if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrUnresolved) {
				t.Fatalf("submission before confirmed native completion: %v", err)
			}
			if err := controller.Reconcile(t.Context()); err != nil {
				t.Fatal(err)
			}
			receipt := controller.Receipts()[0]
			if receipt.Outcome != test.outcome || receipt.ContextBefore != test.result.Before || receipt.ContextAfter != test.result.After {
				t.Fatalf("completion receipt = %+v", receipt)
			}
		})
	}
}
