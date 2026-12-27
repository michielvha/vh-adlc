package jobs

import (
	"slices"
	"strings"
	"testing"
	"time"
)

var (
	t0     = time.Date(2026, 12, 27, 10, 0, 0, 0, time.UTC)
	labels = defaultLabels()
)

func labelled(n int, names ...string) Issue {
	i := Issue{Number: n, Title: "t", Body: "b", Labels: names}
	for _, l := range names {
		i.Events = append(i.Events, Event{Label: l, Actor: "writer", At: t0})
	}
	return i
}

func TestOrder(t *testing.T) {
	in := []Issue{
		labelled(9, "agent-job"), labelled(4, "agent-job"), labelled(12, "agent-job", "agent-job-priority"),
		labelled(11, "Agent-Job", "Agent-Job-Priority"), labelled(1, "agent-job", "agent-job-running"), labelled(2, "bug"),
	}
	var got []int
	for _, i := range Order(in, labels) {
		got = append(got, i.Number)
	}
	if want := []int{11, 12, 4, 9}; !slices.Equal(got, want) {
		t.Errorf("order = %v, want %v", got, want)
	}
}

func TestTrust(t *testing.T) {
	permissions := map[string]string{"writer": "write", "admin": "admin", "triager": "read", "stranger": "none"}
	permission := func(login string) (string, error) { return permissions[login], nil }
	event := func(actor string, at time.Time) Event { return Event{Label: "agent-job", Actor: actor, At: at} }
	cases := []struct {
		name   string
		change func(*Issue)
		ok     bool
	}{
		{"a writer", func(*Issue) {}, true},
		{"an administrator", func(i *Issue) { i.Events = []Event{event("admin", t0)} }, true},
		{"a triager", func(i *Issue) { i.Events = []Event{event("triager", t0)} }, false},
		{"a stranger through an issue template", func(i *Issue) { i.Events = []Event{event("stranger", t0)} }, false},
		{"a bot", func(i *Issue) { i.Events = []Event{{Label: "agent-job", Actor: "writer", Bot: true, At: t0}} }, false},
		{"a deleted account", func(i *Issue) { i.Events = []Event{event("", t0)} }, false},
		{"no event for the label", func(i *Issue) { i.Events = nil }, false},
		{"a writer's other label", func(i *Issue) {
			i.Events = []Event{event("stranger", t0), {Label: "bug", Actor: "writer", At: t0.Add(time.Hour)}}
		}, false},
		{"a stranger who labels after a writer", func(i *Issue) {
			i.Events = []Event{event("writer", t0), event("stranger", t0.Add(time.Hour))}
		}, false},
		{"an edit before the label", func(i *Issue) { i.LastEditedAt = t0.Add(-time.Second) }, true},
		{"an edit in the same second", func(i *Issue) { i.LastEditedAt = t0 }, false},
		{"an edit after the label", func(i *Issue) { i.LastEditedAt = t0.Add(time.Minute) }, false},
		{"a title changed after the label", func(i *Issue) {
			i.Events = append(i.Events, Event{Renamed: true, Actor: "writer", At: t0.Add(time.Minute)})
		}, false},
		{"a title changed before the label", func(i *Issue) {
			i.Events = append([]Event{{Renamed: true, Actor: "stranger", At: t0.Add(-time.Minute)}}, i.Events...)
		}, true},
		{"an edit and then the label again", func(i *Issue) {
			i.LastEditedAt = t0.Add(time.Minute)
			i.Events = append(i.Events, event("writer", t0.Add(time.Hour)))
		}, true},
		{"another letter case", func(i *Issue) { i.Events = []Event{{Label: "Agent-Job", Actor: "writer", At: t0}} }, true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			i := labelled(1, "agent-job")
			c.change(&i)
			reason, err := Distrust(i, labels.Job, false, permission)
			if err != nil {
				t.Fatal(err)
			}
			if (reason == "") != c.ok {
				t.Errorf("reason %q, want trusted %v", reason, c.ok)
			}
		})
	}
}

// In a public repository a writer's label is not enough: nobody without write
// access may have had a hand in the text, now or earlier.
func TestTrustOfTheText(t *testing.T) {
	permission := func(login string) (string, error) {
		return map[string]string{"writer": "write", "stranger": "read"}[login], nil
	}
	renamed := func(actor string) Event { return Event{Renamed: true, Actor: actor, At: t0.Add(-time.Hour)} }
	cases := map[string]struct {
		change func(*Issue)
		ok     bool // under the strict rule; without it all of these are trusted
	}{
		"a writer's own":                      {func(*Issue) {}, true},
		"edited and renamed by writers":       {func(i *Issue) { i.Editors, i.Events = []string{"writer"}, append(i.Events, renamed("writer")) }, true},
		"a stranger's":                        {func(i *Issue) { i.Author = "stranger" }, false},
		"a deleted author":                    {func(i *Issue) { i.Author = "" }, false},
		"a stranger's edit before a writer's": {func(i *Issue) { i.Editors = []string{"stranger", "writer"} }, false},
		"an edit by a deleted account":        {func(i *Issue) { i.Editors = []string{""} }, false},
		"a stranger's title changed back":     {func(i *Issue) { i.Events = append(i.Events, renamed("stranger"), renamed("writer")) }, false},
		"more history than was read":          {func(i *Issue) { i.Truncated = true }, false},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			i := labelled(1, "agent-job")
			i.Author = "writer"
			c.change(&i)
			for _, strict := range []bool{true, false} {
				reason, err := Distrust(i, labels.Job, strict, permission)
				if err != nil {
					t.Fatal(err)
				}
				if ok := c.ok || !strict; (reason == "") != ok {
					t.Errorf("strict %v: reason %q, want trusted %v", strict, reason, ok)
				}
				if reason != "" && !strings.Contains(reason, "new issue") {
					t.Errorf("reason %q does not say what to do", reason)
				}
			}
		})
	}
}

// A permission that cannot be read is an error to retry, never a verdict.
func TestTrustPermissionError(t *testing.T) {
	_, err := Distrust(labelled(1, "agent-job"), labels.Job, false, func(string) (string, error) { return "", errTest })
	if err == nil {
		t.Error("an unreadable permission was treated as an answer")
	}
}

func TestClaimed(t *testing.T) {
	permission := func(login string) (string, error) {
		return map[string]string{"writer": "write", "stranger": "read"}[login], nil
	}
	claim := func(id int64, actor, worker string, at time.Time) Comment {
		return Comment{ID: id, Author: actor, Body: claimText(worker, at.Format(time.RFC3339))}
	}
	cases := []struct {
		name     string
		comments []Comment
		want     string
	}{
		{"none", nil, ""},
		{"the first of two", []Comment{claim(8, "writer", "b", t0), claim(7, "writer", "a", t0)}, "a"},
		{"a stranger's", []Comment{claim(1, "stranger", "x", t0), claim(2, "writer", "a", t0)}, "a"},
		{"one for an earlier label", []Comment{claim(1, "writer", "x", t0.Add(-time.Hour)), claim(2, "writer", "a", t0)}, "a"},
		{"one that quotes a claim", []Comment{
			{ID: 1, Author: "writer", Body: "> " + claimText("x", first)}, claim(2, "writer", "a", t0),
		}, "a"},
		{"ordinary talk", []Comment{{ID: 1, Author: "writer", Body: "taken"}}, ""},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got, err := claimed(c.comments, first, permission)
			if err != nil || got != c.want {
				t.Errorf("claimed by %q, %v, want %q", got, err, c.want)
			}
		})
	}
	if _, err := claimed([]Comment{claim(1, "writer", "a", t0)}, first, func(string) (string, error) { return "", errTest }); err == nil {
		t.Error("an unreadable permission was treated as an answer")
	}
}

func TestPickable(t *testing.T) {
	permission := func(login string) (string, error) {
		return map[string]string{"writer": "write", "triager": "read"}[login], nil
	}
	pick := Pick{Labels: []string{"bug", "accepted"}, Exclude: []string{"security"}}
	cases := []struct {
		name   string
		change func(*Issue)
		ok     bool
	}{
		{"a writer's bug", func(*Issue) {}, true},
		{"another letter case", func(i *Issue) { i.Labels = []string{"Bug"} }, true},
		{"no pick label", func(i *Issue) { i.Labels = []string{"docs"} }, false},
		{"an excluded label", func(i *Issue) { i.Labels = append(i.Labels, "Security") }, false},
		{"one that needs a person", func(i *Issue) { i.Labels = append(i.Labels, "agent-job-needs-person") }, false},
		{"one that is ready", func(i *Issue) { i.Labels = append(i.Labels, "agent-job-ready") }, false},
		{"one that was a job before", func(i *Issue) { i.Events = []Event{{Label: "agent-job", Actor: "writer", At: t0}} }, false},
		{"more events than were read", func(i *Issue) { i.Truncated = true }, false},
		{"closed", func(i *Issue) { i.Closed = true }, false},
		{"assigned", func(i *Issue) { i.Assigned = true }, false},
		{"a linked pull request", func(i *Issue) { i.HasPullRequest = true }, false},
		{"a stranger's", func(i *Issue) { i.Author = "stranger" }, false},
		{"a deleted author", func(i *Issue) { i.Author = "" }, false},
		{"last edited by the writer", func(i *Issue) { i.Editors = []string{"writer"} }, true},
		{"last edited by a triager", func(i *Issue) { i.Editors = []string{"writer", "triager"} }, false},
		{"first edited by a triager", func(i *Issue) { i.Editors = []string{"triager", "writer"} }, false},
		{"edited by a deleted account", func(i *Issue) { i.Editors = []string{"", "writer"} }, false},
		{"a title changed by a triager", func(i *Issue) {
			i.Events = []Event{{Renamed: true, Actor: "triager", At: t0}, {Renamed: true, Actor: "writer", At: t0.Add(time.Hour)}}
		}, false},
		{"a title changed by a writer", func(i *Issue) { i.Events = []Event{{Renamed: true, Actor: "writer", At: t0}} }, true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			i := Issue{Number: 1, Author: "writer", Labels: []string{"bug"}}
			c.change(&i)
			ok, err := Pickable(i, pick, labels, permission)
			if err != nil {
				t.Fatal(err)
			}
			if ok != c.ok {
				t.Errorf("pickable = %v, want %v", ok, c.ok)
			}
		})
	}
}
