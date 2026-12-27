package jobs

import (
	"cmp"
	"fmt"
	"regexp"
	"slices"
	"strings"
	"time"
)

// Issue is what one GitHub query returned about an issue. Its text, its last
// edit and its events come from the same answer, so they belong together.
type Issue struct {
	Number         int
	Closed         bool
	Title          string
	Body           string
	Author         string // empty when the account is gone
	Labels         []string
	Assigned       bool
	HasPullRequest bool
	LastEditedAt   time.Time // zero when the text was never edited
	Editors        []string  // everyone who edited the text; empty for an account that is gone
	Events         []Event   // label and rename events, oldest first
	Truncated      bool      // there are more events or edits than these
	Public         bool      // people without access to the repository can see it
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
		if !i.Closed && i.Has(l.Job) && !i.Has(l.Running) {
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

// Permission answers with GitHub's permission for a login: admin, write, read
// or none.
type Permission func(login string) (string, error)

// mayWrite reports whether an account may write now. Its error is passed on,
// so an unreadable permission is retried and never counts as a verdict.
func mayWrite(login string, permission Permission) (bool, error) {
	if login == "" {
		return false, nil
	}
	p, err := permission(login)
	if err != nil {
		return false, fmt.Errorf("reading the permission of %s: %w", login, err)
	}
	return p == "write" || p == "admin", nil
}

func newestLabel(i Issue, label string) *Event {
	var set *Event
	for n := range i.Events {
		e := &i.Events[n]
		if !e.Renamed && strings.EqualFold(e.Label, label) && (set == nil || !e.At.Before(set.At)) {
			set = e
		}
	}
	return set
}

// outsider reports whether somebody without write access had a hand in the
// title or the text of an issue, or whether that cannot be told.
func outsider(i Issue, permission Permission) (bool, error) {
	if i.Truncated {
		return true, nil
	}
	people := append([]string{i.Author}, i.Editors...)
	for _, e := range i.Events {
		if e.Renamed {
			people = append(people, e.Actor)
		}
	}
	slices.Sort(people)
	for _, login := range slices.Compact(people) {
		if ok, err := mayWrite(login, permission); err != nil || !ok {
			return !ok, err
		}
	}
	return false, nil
}

// Distrust returns why an issue may not be given to a builder, or "" when a person
// with write access set the job label and the text has not changed since. With
// strict, all of the text must also come from people with write access: an issue
// can hold text that the person who labels it does not see.
func Distrust(i Issue, job string, strict bool, permission Permission) (string, error) {
	if strict {
		if outside, err := outsider(i, permission); err != nil {
			return "", err
		} else if outside {
			return "not all of its title and text comes from people with write access. " +
				"Write the job as a new issue in your own words and link this one", nil
		}
	}
	set := newestLabel(i, job)
	switch {
	case set == nil:
		return "GitHub does not show who set the job label", nil
	case set.Bot || set.Actor == "":
		return "the job label was not set by a person", nil
	}
	if ok, err := mayWrite(set.Actor, permission); err != nil {
		return "", err
	} else if !ok {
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

// Comment is one comment on an issue.
type Comment struct {
	ID     int64
	Author string
	Body   string
}

// picked is the request of an issue that the service chose itself.
const picked = "picked"

// newestRequest names what a worker takes: the newest time the job label was set, or
// picked when it never was. A job label set again is therefore a new request,
// and an issue can be picked only once.
func newestRequest(i Issue, job string) string {
	if set := newestLabel(i, job); set != nil {
		return set.At.UTC().Format(time.RFC3339)
	}
	return picked
}

// claimStart begins every claim, also those of versions this one cannot read.
const claimStart = "<!-- vh-adlc-job "

var claimLine = regexp.MustCompile(`^<!-- vh-adlc-job worker=(\S+) request=(\S+) -->`)

// claimText is the comment with which a worker takes a request.
func claimText(worker, request string) string {
	return fmt.Sprintf("<!-- vh-adlc-job worker=%s request=%s -->\nWorker `%s` has taken this job.", worker, request, worker)
}

// unreadable stands for the worker of a claim in a form this version does not
// know. No worker has this name, so the issue is left alone.
const unreadable = "?"

// claimed returns the worker that has a request, or "". The oldest claim by
// somebody with write access wins, so workers that claim at the same moment
// agree without talking to each other.
func claimed(comments []Comment, request string, permission Permission) (string, error) {
	sorted := slices.SortedFunc(slices.Values(comments), func(a, b Comment) int { return cmp.Compare(a.ID, b.ID) })
	for _, c := range sorted {
		m := claimLine.FindStringSubmatch(c.Body)
		if m == nil && strings.HasPrefix(c.Body, claimStart) {
			m = []string{"", unreadable, request}
		}
		if m == nil || m[2] != request {
			continue
		}
		ok, err := mayWrite(c.Author, permission)
		if err != nil {
			return "", err
		}
		if ok {
			return m[1], nil
		}
	}
	return "", nil
}

// Pickable reports whether the service may choose this issue itself: somebody
// with write access stands behind all of its text, it was never a job before,
// and nobody else is on it.
func Pickable(i Issue, p Pick, l Labels, permission Permission) (bool, error) {
	if i.Closed || newestLabel(i, l.Job) != nil || i.Assigned || i.HasPullRequest || !slices.ContainsFunc(p.Labels, i.Has) ||
		slices.ContainsFunc(p.Exclude, i.Has) || slices.ContainsFunc(l.all(), i.Has) {
		return false, nil
	}
	outside, err := outsider(i, permission)
	return !outside && err == nil, err
}
