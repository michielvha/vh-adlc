package jobs

import (
	"cmp"
	"fmt"
	"slices"
	"strings"
	"time"
)

// Issue is what one GitHub query returned about an issue. Its text, its last
// edit and its events come from the same answer, so they belong together.
type Issue struct {
	Number       int
	Title        string
	Body         string
	Labels       []string
	LastEditedAt time.Time // zero when the text was never edited
	Events       []Event   // label and rename events, oldest first
}

// Event is a label that was set or, with Renamed, a title that changed.
type Event struct {
	Label   string
	Renamed bool
	Actor   string // empty when the account is gone
	Bot     bool
	At      time.Time
}

// Has reports whether the issue carries a label. GitHub ignores case in label
// names.
func (i Issue) Has(label string) bool {
	return slices.ContainsFunc(i.Labels, func(l string) bool { return strings.EqualFold(l, label) })
}

// Order returns the issues that are waiting jobs, in the order to run them:
// priority first, then the lowest number.
func Order(issues []Issue, l Labels) []Issue {
	var out []Issue
	for _, i := range issues {
		if i.Has(l.Job) && !i.Has(l.Running) {
			out = append(out, i)
		}
	}
	slices.SortFunc(out, func(a, b Issue) int {
		if pa, pb := a.Has(l.Priority), b.Has(l.Priority); pa != pb {
			if pa {
				return -1
			}
			return 1
		}
		return cmp.Compare(a.Number, b.Number)
	})
	return out
}

// Distrust returns why an issue may not be given to Codex, or "" when a person
// with write access set the job label and the text has not changed since.
// Permission answers with GitHub's permission for a login; its error is passed
// on, so an unreadable permission is retried and never counts as a verdict.
func Distrust(i Issue, job string, permission func(login string) (string, error)) (string, error) {
	var set *Event
	for n := range i.Events {
		e := &i.Events[n]
		if !e.Renamed && strings.EqualFold(e.Label, job) && (set == nil || !e.At.Before(set.At)) {
			set = e
		}
	}
	switch {
	case set == nil:
		return "GitHub does not show who set the job label", nil
	case set.Bot || set.Actor == "":
		return "the job label was not set by a person", nil
	}
	p, err := permission(set.Actor)
	if err != nil {
		return "", fmt.Errorf("reading the permission of the person who set the label: %w", err)
	}
	if p != "write" && p != "admin" {
		return "the person who set the job label has no write access", nil
	}
	// GitHub's times are whole seconds, so a change in the same second counts
	// as a change after the label.
	if !i.LastEditedAt.IsZero() && !i.LastEditedAt.Before(set.At) {
		return "the text changed after the job label was set", nil
	}
	for _, e := range i.Events {
		if e.Renamed && !e.At.Before(set.At) {
			return "the title changed after the job label was set", nil
		}
	}
	return "", nil
}
