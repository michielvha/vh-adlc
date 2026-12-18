package policy

import (
	"math/bits"
	"time"
)

type Accounting int

const (
	Subscription Accounting = 1 << iota
	UsageBilling
	Combined = Subscription | UsageBilling
)

type OfferKind int

const (
	NoOffer OfferKind = iota
	OrdinaryOffer
	ExtraUsageOffer
)

type TrialScope struct {
	Host, Version, Account, Model, Provider, Workload string
	Idle                                              time.Duration
}

func (s TrialScope) valid() bool {
	return s.Host != "" && s.Version != "" && s.Account != "" && s.Model != "" &&
		s.Provider != "" && s.Workload != "" && s.Idle > 0
}

// UsageReading contains attributable counters from the governing account
// meter. Model-token totals and estimated charges belong in diagnostics.
type UsageReading struct {
	Source, Unit        string
	Preparation, Return uint64
	Verified            bool
}

type TrialRun struct {
	Scope          TrialScope
	Continuity     bool
	UsefulAfter    time.Duration
	Plan, Bill     UsageReading
	ReportedTokens uint64
}

type Difference struct {
	Source, Unit        string
	Baseline, Candidate uint64
}

type Eligibility struct {
	Kind       OfferKind
	Scope      TrialScope
	Accounting Accounting
	TimeSaved  time.Duration
	Plan, Bill Difference
	Reason     string
}

func compareReading(base, candidate UsageReading, name string) (Difference, string) {
	if !base.Verified || !candidate.Verified || base.Source == "" || candidate.Source == "" ||
		base.Unit == "" || candidate.Unit == "" {
		return Difference{}, "The comparison needs attributable " + name + "."
	}
	before, beforeOverflow := bits.Add64(base.Preparation, base.Return, 0)
	after, afterOverflow := bits.Add64(candidate.Preparation, candidate.Return, 0)
	if beforeOverflow != 0 || afterOverflow != 0 || base.Source != candidate.Source || base.Unit != candidate.Unit {
		return Difference{}, "The comparison needs comparable " + name + " readings."
	}
	return Difference{Source: base.Source, Unit: base.Unit, Baseline: before, Candidate: after}, ""
}

func CompareUsage(mode Accounting, base, candidate TrialRun) Eligibility {
	if base.Scope != candidate.Scope || !base.Scope.valid() {
		return Eligibility{Reason: "The comparison needs matched sessions."}
	}
	if !base.Continuity || !candidate.Continuity {
		return Eligibility{Reason: "The work did not continue correctly."}
	}
	if base.UsefulAfter <= 0 || candidate.UsefulAfter <= 0 {
		return Eligibility{Reason: "The comparison needs a measured time to the first useful response."}
	}
	if mode != Subscription && mode != UsageBilling && mode != Combined {
		return Eligibility{Reason: "The comparison needs a verified accounting mode."}
	}
	offer := Eligibility{Scope: base.Scope, Accounting: mode, TimeSaved: base.UsefulAfter - candidate.UsefulAfter}
	if mode&Subscription != 0 {
		offer.Plan, offer.Reason = compareReading(base.Plan, candidate.Plan, "plan quota")
		if offer.Reason != "" {
			return offer
		}
	}
	if mode&UsageBilling != 0 {
		offer.Bill, offer.Reason = compareReading(base.Bill, candidate.Bill, "billed charges")
		if offer.Reason != "" {
			return offer
		}
	}
	switch {
	case offer.Plan.Candidate > offer.Plan.Baseline || offer.Bill.Candidate > offer.Bill.Baseline:
		if offer.TimeSaved > 0 {
			offer.Kind = ExtraUsageOffer
		} else {
			offer.Reason = "The action used more quota or billing usage without a faster result."
		}
	case offer.Plan.Candidate < offer.Plan.Baseline || offer.Bill.Candidate < offer.Bill.Baseline || offer.TimeSaved > 0:
		offer.Kind = OrdinaryOffer
	default:
		offer.Reason = "The comparison showed equal usage and no faster result."
	}
	return offer
}

func (e Eligibility) matches(state HostState) bool {
	if e.Reason != "" || e.Accounting != state.Accounting || !e.Scope.valid() ||
		e.Scope.Account != state.Account || e.Scope.Host != state.Host ||
		e.Scope.Provider != state.Provider || e.Scope.Model != state.Model || e.Scope.Version != state.Version {
		return false
	}
	if e.Accounting != Subscription && e.Accounting != UsageBilling && e.Accounting != Combined {
		return false
	}
	if e.Accounting&Subscription != 0 && (e.Plan.Source == "" || e.Plan.Unit == "") ||
		e.Accounting&UsageBilling != 0 && (e.Bill.Source == "" || e.Bill.Unit == "") {
		return false
	}
	higher := e.Plan.Candidate > e.Plan.Baseline || e.Bill.Candidate > e.Bill.Baseline
	lower := e.Plan.Candidate < e.Plan.Baseline || e.Bill.Candidate < e.Bill.Baseline
	return e.Kind == ExtraUsageOffer && higher && e.TimeSaved > 0 ||
		e.Kind == OrdinaryOffer && !higher && (lower || e.TimeSaved > 0)
}
