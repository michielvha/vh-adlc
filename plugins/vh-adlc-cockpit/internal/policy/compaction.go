package policy

import "time"

type Trigger string

const (
	CacheExpiry Trigger = "cache-expiry"
	ElapsedIdle Trigger = "elapsed-idle"
)

type CompactionTerms struct {
	Trigger
	MinimumIdle    time.Duration
	MinimumContext uint64
}

type CompactionWindow struct {
	CompactionTerms
	LastUserActivity, ExpiresAt time.Time
	ContextTokens               uint64
	Lead                        time.Duration
	AuthoritativeExpiry         bool
	IdleClock, Recoverable      bool
}

func (w CompactionWindow) qualified() bool {
	if w.MinimumIdle <= 0 || w.MinimumContext == 0 || !w.IdleClock || !w.Recoverable || w.LastUserActivity.IsZero() {
		return false
	}
	switch w.Trigger {
	case CacheExpiry:
		return w.AuthoritativeExpiry && w.ExpiresAt.After(w.LastUserActivity) && w.Lead > 0
	case ElapsedIdle:
		return !w.AuthoritativeExpiry
	default:
		return false
	}
}

func (w CompactionWindow) due(now time.Time) bool {
	return w.qualified() && w.ContextTokens >= w.MinimumContext && now.Sub(w.LastUserActivity) >= w.MinimumIdle &&
		(w.Trigger == ElapsedIdle || (now.Before(w.ExpiresAt) && w.ExpiresAt.Sub(now) <= w.Lead))
}

type CompactionResult struct {
	Verified, HistoryRecoverable bool
	Before, After                uint64
}

func (r CompactionResult) valid() bool {
	return r.Verified && r.HistoryRecoverable && (r.Before == 0 || r.After == 0 || r.After < r.Before)
}
