package jobs

import (
	"context"
	"errors"
	"slices"
	"strings"
	"testing"
	"testing/synctest"
	"time"
)

func pickHost(t *testing.T, q *fakeQueue, on bool, workers ...string) *host {
	t.Helper()
	h := newHost(t, q, workers...)
	settings := Settings{Labels: labels, Builders: []BuilderSettings{{Harness: "one"}}, TimeLimitMinutes: 9, MaxSteps: 1}
	if on {
		settings.Pick = &Pick{Labels: []string{"bug"}}
	}
	h.Rules = func(context.Context, string) (Rules, error) { return Rules{Settings: settings}, nil }
	return h
}

func bug(n int, body string) Issue {
	return Issue{Number: n, Title: "a bug", Body: body, Labels: []string{"bug"}}
}

func TestServePicks(t *testing.T) {
	const choosing = "o/r, choosing an issue"
	cases := map[string]struct {
		on     bool
		choice string
		labels []Issue
		starts []string // in two hours, with bugs 4 and 5 open
		picks  []int
	}{
		"off":            {false, `{"issue":5,"reason":"clear"}`, nil, nil, nil},
		"one, then none": {true, `{"issue":5,"reason":"clear"}`, nil, []string{choosing, "o/r #5, step 1", choosing}, []int{5}},
		"none":           {true, `{"issue":0,"reason":"unclear"}`, nil, []string{choosing}, nil},
		"not offered":    {true, `{"issue":77,"reason":"made up"}`, nil, []string{choosing}, nil},
		"a job first":    {true, `{"issue":0,"reason":"unclear"}`, []Issue{labelled(9, "agent-job")}, []string{"o/r #9, step 1", choosing}, nil},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				q := newQueue(c.labels...)
				q.free = []Issue{bug(4, "first"), bug(5, "second")}
				h := pickHost(t, q, c.on, "a-1")
				h.builder.choice = c.choice
				h.run(t)
				after(2 * time.Hour)
				h.stop()
				if got := h.builder.started(); !slices.Equal(got, c.starts) || !slices.Equal(q.picks, c.picks) {
					t.Errorf("starts = %q, picks %v; want %q and %v", got, q.picks, c.starts, c.picks)
				}
				for _, n := range c.picks {
					if q.result(n) != "ready" {
						t.Errorf("result of %d = %q", n, q.result(n))
					}
				}
			})
		})
	}
}

func TestPickOffersAListOnce(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue()
		q.free = []Issue{bug(4, "first text")}
		h := pickHost(t, q, true, "a-1", "a-2")
		h.builder.choice = `{"issue":0,"reason":"unclear"}`
		offers := func(want int) {
			t.Helper()
			after(time.Hour)
			if got := len(h.builder.started()); got != want {
				t.Errorf("%d offers, want %d", got, want)
			}
		}
		h.run(t)
		offers(1)
		h.stop()
		h.run(t)
		defer func() { h.stop() }()
		offers(1)
		q.mu.Lock()
		q.free = []Issue{bug(4, "second text")}
		q.mu.Unlock()
		offers(2)
		if got := h.builder.put(); len(got) != 2 || !strings.Contains(got[0], "choosing") {
			t.Errorf("archived %q, want the chats of both choices", got)
		}
		if p := h.builder.prompts[1]; !strings.Contains(p, "second text") || !strings.Contains(p, "Issue 4: a bug") {
			t.Errorf("the choice was made from\n%s", p)
		}
	})
}

// A choice that failed says nothing about the list.
func TestPickTriesAgain(t *testing.T) {
	for name, failure := range map[string]error{"broken": errors.New("it broke"), "no allowance": ErrAllowance} {
		t.Run(name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				q := newQueue()
				q.free = []Issue{bug(4, "x")}
				h := pickHost(t, q, true, "a-1")
				h.builder.choice = `{"issue":4,"reason":"clear"}`
				h.builder.do = func(context.Context, string) error {
					if len(h.builder.started()) == 1 {
						return failure
					}
					return nil
				}
				h.run(t)
				defer func() { h.stop() }()
				after(2 * time.Hour)
				if q.result(4) != "ready" {
					t.Errorf("starts = %q, result %q", h.builder.started(), q.result(4))
				}
			})
		})
	}
}

func TestPickWithoutRoom(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue()
		q.free = []Issue{bug(4, "x")}
		h := pickHost(t, q, true, "a-1")
		h.builder.allowance = func() (Allowance, error) { return used(100), nil }
		h.run(t)
		defer func() { h.stop() }()
		after(time.Hour)
		if got := h.builder.started(); len(got) != 0 {
			t.Errorf("starts = %q without an allowance", got)
		}
	})
}

// A job that waits for a builder on another host is still a job: nothing is
// picked while people have work in the list.
func TestPickOnlyWithoutJobs(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(9, "agent-job", "agent-job:two"))
		q.free = []Issue{bug(4, "x")}
		h := pickHost(t, q, true, "a-1")
		rules, _ := h.Rules(t.Context(), "o/r")
		rules.Settings.Builders = append(rules.Settings.Builders, BuilderSettings{Harness: "two"})
		h.Rules = func(context.Context, string) (Rules, error) { return rules, nil }
		h.run(t)
		defer func() { h.stop() }()
		after(time.Hour)
		if got := h.builder.started(); len(got) != 0 {
			t.Errorf("starts = %q while a job waits", got)
		}
	})
}
