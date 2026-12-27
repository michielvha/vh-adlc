package jobs

import (
	"encoding/json"
	"errors"
	"fmt"
	"time"
)

// Brief is what one run gets.
type Brief struct {
	Dir    string // the worktree
	Title  string // how the harness shows the run, where it can
	Prompt string
	Model  string // empty for the harness's own default
	Effort string
	Schema json.RawMessage // the form of the answer
}

// Answer is the last message of a finished run.
type Answer struct {
	Text  string
	Model string // the model that ran
}

// ErrAllowance marks a run that ended because the allowance was used up. The
// job has not failed; the same step runs again later.
var ErrAllowance = errors.New("the allowance is used up")

// week is the length of the window that the configured share is about.
const week = 7 * 24 * time.Hour

// Window is one of the periods a harness counts use in.
type Window struct {
	Length time.Duration
	Used   int // percent
	Resets time.Time
}

// Allowance is what a harness says about the use that is left.
type Allowance struct {
	Windows []Window
	Blocked bool // the harness refuses use whatever the windows say
}

// Room reports whether a job may start when jobs may use the given share of the
// week, and otherwise when to look again. An answer that does not settle this
// is an error, never room.
func (a Allowance) Room(share int) (bool, time.Time, error) {
	if len(a.Windows) == 0 {
		return false, time.Time{}, errors.New("the harness named no allowance window")
	}
	weekly, full := false, a.Blocked
	var until time.Time
	for _, w := range a.Windows {
		limit := 100
		if w.Length == week {
			weekly, limit = true, share
		}
		if w.Used >= limit {
			full = true
			if w.Resets.After(until) {
				until = w.Resets
			}
		}
	}
	if !weekly && share < 100 {
		return false, time.Time{}, fmt.Errorf("the harness named no weekly window, so %d percent of it cannot be kept", share)
	}
	if full && until.IsZero() {
		for _, w := range a.Windows {
			if w.Resets.After(until) {
				until = w.Resets
			}
		}
	}
	return !full, until, nil
}
