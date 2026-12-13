package policy

import (
	"testing"
	"time"
)

func matchedUsage() (TrialRun, TrialRun) {
	scope := TrialScope{
		Host: "codex", Version: "fixture-build", Account: "owner", Model: "fixture-model",
		Provider: "fixture-provider", Workload: "pending-feature", Idle: 12 * time.Second,
	}
	base := TrialRun{
		Scope: scope, Continuity: true, UsefulAfter: 3 * time.Second,
		Plan: UsageReading{Source: "native plan meter", Unit: "credits", Return: 100, Verified: true},
		Bill: UsageReading{Source: "native billing ledger", Unit: "USD micros", Return: 60, Verified: true},
	}
	return base, base
}

func TestUsageOfferUsesGoverningAccountsAndCountsPreparation(t *testing.T) {
	for _, test := range []struct {
		name   string
		mode   Accounting
		change func(*TrialRun)
		want   OfferKind
		reason string
	}{
		{"lower quota", Subscription, func(run *TrialRun) { run.Plan.Return-- }, OrdinaryOffer, ""},
		{"faster with equal spend", UsageBilling, func(run *TrialRun) { run.UsefulAfter -= time.Second }, OrdinaryOffer, ""},
		{"higher quota with lower diagnostic tokens", Subscription, func(run *TrialRun) {
			run.ReportedTokens = 1
			run.Plan.Preparation = 40
			run.Plan.Return = 70
			run.UsefulAfter -= time.Second
		}, ExtraUsageOffer, ""},
		{"both units apply and one worsens", Combined, func(run *TrialRun) {
			run.Plan.Return--
			run.Bill.Return++
			run.UsefulAfter -= time.Second
		}, ExtraUsageOffer, ""},
		{"higher quota with equal speed", Subscription, func(run *TrialRun) { run.Plan.Preparation++ }, NoOffer, "The action used more quota or billing usage without a faster result."},
		{"no measurable benefit", Subscription, func(*TrialRun) {}, NoOffer, "The comparison showed equal usage and no faster result."},
		{"failed continuation", Combined, func(run *TrialRun) { run.Continuity = false }, NoOffer, "The work did not continue correctly."},
		{"different model", Subscription, func(run *TrialRun) { run.Scope.Model = "other" }, NoOffer, "The comparison needs matched sessions."},
		{"only one of two meters available", Combined, func(run *TrialRun) { run.Bill.Verified = false }, NoOffer, "The comparison needs attributable billed charges."},
		{"estimated bill", UsageBilling, func(run *TrialRun) { run.Bill.Verified = false }, NoOffer, "The comparison needs attributable billed charges."},
		{"different quota units", Subscription, func(run *TrialRun) { run.Plan.Unit = "tokens" }, NoOffer, "The comparison needs comparable plan quota readings."},
		{"unknown accounting", 0, func(*TrialRun) {}, NoOffer, "The comparison needs a verified accounting mode."},
	} {
		t.Run(test.name, func(t *testing.T) {
			base, run := matchedUsage()
			base.ReportedTokens = 250
			test.change(&run)
			got := CompareUsage(test.mode, base, run)
			if got.Kind != test.want || got.Reason != test.reason {
				t.Fatalf("offer = %+v, want %v (%s)", got, test.want, test.reason)
			}
			if test.name == "higher quota with lower diagnostic tokens" &&
				(got.Plan.Baseline != 100 || got.Plan.Candidate != 110 || got.TimeSaved != time.Second) {
				t.Fatalf("disclosed difference did not include preparation: %+v", got)
			}
		})
	}
}
