package policy

import "time"

// Prefix identifies the cached request as attested by the native host. ID is
// an opaque fingerprint. It cannot be reconstructed from a cache-read count.
type Prefix struct {
	ID, Provider, Model string
	Tokens              uint64
}

func (p Prefix) valid() bool {
	return identifier.MatchString(p.ID) && identifier.MatchString(p.Provider) &&
		identifier.MatchString(p.Model) && p.Tokens > 0
}

type RenewalWindow struct {
	Prefix
	LastUserActivity, ObservedAt, ExpiresAt time.Time
	TTL, Lead                               time.Duration
	MinimumTokens, MaximumSuffixWrites      uint64
	Authoritative                           bool
}

func (w RenewalWindow) valid() bool {
	return w.Authoritative && w.Prefix.valid() && w.MinimumTokens > 0 && w.Tokens >= w.MinimumTokens &&
		w.TTL > 0 && w.TTL <= time.Duration(1<<62-1) && w.Lead > 0 && w.Lead < w.TTL &&
		!w.LastUserActivity.IsZero() && !w.ObservedAt.Before(w.LastUserActivity) &&
		w.ExpiresAt.After(w.ObservedAt) && w.ExpiresAt.Sub(w.ObservedAt) <= w.TTL
}

func (w RenewalWindow) deadline() time.Time {
	return earlier(w.ExpiresAt, w.LastUserActivity.Add(2*w.TTL))
}

func (w RenewalWindow) due(now time.Time) bool {
	return w.valid() && !now.Before(w.ObservedAt) && now.Before(w.deadline()) &&
		w.ExpiresAt.Sub(now) <= w.Lead
}

type RenewalResult struct {
	Prefix
	CacheRead, CacheWrites                  uint64
	ToolCalls, WorkspaceAccesses, ChatTurns uint64
	ExpiresAt                               time.Time
	Verified                                bool
}

func (w RenewalWindow) renewed(result RenewalResult) bool {
	return result.Verified && result.Prefix == w.Prefix && result.CacheRead == w.Tokens &&
		result.CacheWrites <= w.MaximumSuffixWrites && result.ToolCalls == 0 &&
		result.WorkspaceAccesses == 0 && result.ChatTurns == 0 && result.ExpiresAt.After(w.ExpiresAt)
}

func earlier(left, right time.Time) time.Time {
	if right.Before(left) {
		return right
	}
	return left
}
