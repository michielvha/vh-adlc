package policy

import (
	"errors"
	"testing"
	"time"
)

func extraOffer() Eligibility {
	observe, candidate := matchedUsage()
	candidate.Plan.Preparation = 12
	candidate.UsefulAfter -= time.Second
	return CompareUsage(Subscription, observe, candidate)
}

func TestHigherUsageRequiresTwoExactOwnerDecisions(t *testing.T) {
	for _, test := range []struct {
		name     string
		decision Decision
		want     bool
	}{
		{"separate approval", OwnerApproved, true},
		{"dismissal", OwnerDeclined, false},
		{"automatic approval", AutomaticApproval, false},
		{"existing grant", ExistingGrant, false},
	} {
		t.Run(test.name, func(t *testing.T) {
			_, _, host, controller, now := fixture(t)
			host.state.WarmOffer = extraOffer()
			host.decide = func(challenge Challenge) Decision {
				if challenge.Step == OrdinaryConsent {
					return OwnerApproved
				}
				if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrObserve) {
					t.Fatalf("ordinary consent armed a higher-usage policy: %v", err)
				}
				return test.decision
			}
			err := controller.Arm(t.Context(), KeepWarm, now().Add(time.Hour))
			if (err == nil) != test.want {
				t.Fatalf("arming after extra-usage decision = %v", err)
			}
			prompts := host.prompts
			if len(prompts) != 2 || prompts[0].ID == prompts[1].ID || prompts[1].Step != ExtraUsageConsent ||
				prompts[1].Binding != host.state.Binding || prompts[1].Policy != KeepWarm ||
				prompts[1].Offer != host.state.WarmOffer || prompts[1].Offer.Plan.Unit != "credits" ||
				prompts[1].Offer.Plan.Candidate-prompts[1].Offer.Plan.Baseline != 12 ||
				prompts[1].Offer.TimeSaved != time.Second {
				t.Fatalf("missing separate and fully disclosed prompt: %+v", prompts)
			}
			if err := controller.Dispatch(t.Context()); (err == nil) != test.want {
				t.Fatalf("dispatch after extra-usage decision = %v", err)
			}
			if (len(host.submissions) == 1) != test.want {
				t.Fatalf("unexpected host dispatch count: %d", len(host.submissions))
			}
		})
	}
}

func TestChangedDisclosureAndReconnectRequireRearm(t *testing.T) {
	manager, _, host, controller, now := fixture(t)
	host.state.WarmOffer = extraOffer()
	host.decide = func(challenge Challenge) Decision {
		if challenge.Step == OrdinaryConsent {
			host.state.WarmOffer.Plan.Candidate++
		}
		return OwnerApproved
	}
	if err := controller.Arm(t.Context(), KeepWarm, now().Add(time.Hour)); !errors.Is(err, ErrApproval) || len(host.prompts) != 1 {
		t.Fatalf("changed usage after ordinary consent: %v, %d prompts", err, len(host.prompts))
	}
	host.decide = nil
	if err := controller.Arm(t.Context(), KeepWarm, now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	host.state.WarmOffer.TimeSaved += time.Second
	if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrObserve) {
		t.Fatalf("stale disclosed terms still dispatch: %v", err)
	}
	if err := controller.Arm(t.Context(), KeepWarm, now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	controller.Detach()
	host.state.Instance = "new-connection"
	reopened, err := manager.Attach(host.state.Binding, host)
	if err != nil {
		t.Fatal(err)
	}
	if err := reopened.Dispatch(t.Context()); !errors.Is(err, ErrObserve) {
		t.Fatalf("reconnect inherited consent: %v", err)
	}
	if err := reopened.Arm(t.Context(), KeepWarm, now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	if err := reopened.Dispatch(t.Context()); err != nil || len(host.submissions) != 1 {
		t.Fatalf("fresh two-step opt-in did not dispatch once: %v", err)
	}
}

func TestAnExpiredOrMisboundExtraDecisionLeavesObserveSelected(t *testing.T) {
	t.Run("expired", func(t *testing.T) {
		manager, _, host, controller, now := fixture(t)
		host.state.WarmOffer = extraOffer()
		expires := now().Add(time.Hour)
		host.decide = func(challenge Challenge) Decision {
			if challenge.Step == ExtraUsageConsent {
				manager.now = func() time.Time { return expires }
			}
			return OwnerApproved
		}
		if err := controller.Arm(t.Context(), KeepWarm, expires); !errors.Is(err, ErrApproval) {
			t.Fatalf("expired extra consent armed a policy: %v", err)
		}
	})
	t.Run("wrong decision scope", func(t *testing.T) {
		_, _, host, controller, now := fixture(t)
		host.state.WarmOffer = extraOffer()
		host.change = func(challenge *Challenge) {
			if challenge.Step == ExtraUsageConsent {
				challenge.Step = OrdinaryConsent
			}
		}
		if err := controller.Arm(t.Context(), KeepWarm, now().Add(time.Hour)); !errors.Is(err, ErrApproval) {
			t.Fatalf("ordinary decision reused for extra consent: %v", err)
		}
		if err := controller.Dispatch(t.Context()); !errors.Is(err, ErrObserve) {
			t.Fatalf("misbound consent enabled dispatch: %v", err)
		}
	})
}
