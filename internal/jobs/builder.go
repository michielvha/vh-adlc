package jobs

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"slices"
	"strings"
	"time"
)

// Builder is a harness that builds. The rest of the service knows harnesses
// only through it.
type Builder interface {
	// Probe returns an error unless commands cannot read the logins and nothing
	// that the user or a repository configured runs outside the sandbox.
	Probe(ctx context.Context) error
	// Allowance returns ErrNoAllowance when the harness can never tell. Any
	// other error means that it could not tell now.
	Allowance(ctx context.Context) (Allowance, error)
	// Run does one run and waits for its end. It returns ErrAllowance or
	// ErrTimeLimit for those two ends; any other error is a failed run.
	Run(ctx context.Context, b Brief) (Answer, error)
	// Command runs one shell command in the sandbox of the runs.
	Command(ctx context.Context, c Command) (Result, error)
	// Archive puts away the chats of runs that have ended and keeps their
	// transcripts. It returns those to try again later. That is only for the
	// display, so it logs what went wrong and no job waits for it.
	Archive(ctx context.Context, chats []string) (left []string)
}

// Command is one line of a repository's setup or checks.
type Command struct {
	Box
	Line  string
	Limit time.Duration
}

// Result is how a command that ran to its end came out.
type Result struct {
	Code   int
	Output string
}

// BuilderFor returns the builder of an issue: the one its label names, or the
// first in the settings. The reason is set when a person must look instead.
func (s *Settings) BuilderFor(i Issue) (BuilderSettings, string) {
	named, chosen := "", s.Builders[0]
	for _, l := range i.Labels {
		harness, ok := strings.CutPrefix(strings.ToLower(l), strings.ToLower(s.Labels.builder("")))
		if !ok {
			continue
		}
		if named != "" {
			return BuilderSettings{}, "more than one label names a builder"
		}
		named = l
		n := slices.IndexFunc(s.Builders, func(b BuilderSettings) bool { return strings.EqualFold(b.Harness, harness) })
		if n < 0 {
			return BuilderSettings{}, fmt.Sprintf("the label %q names no builder of this repository", l)
		}
		chosen = s.Builders[n]
	}
	return chosen, ""
}

// Brief is what one run gets.
type Brief struct {
	Box
	Title  string // how the harness shows the run, where it can
	Prompt string
	Model  string // empty for the harness's own default
	Effort string
	Schema json.RawMessage // the form of the answer
	Limit  time.Duration
	// Opened gets the name of the run's chat before the run begins, in a harness
	// that has chats.
	Opened func(chat string)
}

// Answer is the last message of a finished run.
type Answer struct {
	Text  string
	Model string // the model that ran
}

// ErrAllowance marks a run that ended because the allowance was used up. The
// job has not failed; the same step runs again later.
var ErrAllowance = errors.New("the allowance is used up")

// ErrTimeLimit marks a run or a command that was ended by its time limit.
var ErrTimeLimit = errors.New("the time limit was reached")

// ErrNoAllowance says that a harness has no way to tell what is left.
var ErrNoAllowance = errors.New("this harness does not tell what is left")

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
