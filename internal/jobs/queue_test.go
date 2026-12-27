package jobs

import (
	"slices"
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
		labelled(9, "codex"), labelled(4, "codex"), labelled(12, "codex", "codex-priority"),
		labelled(11, "Codex", "Codex-Priority"), labelled(1, "codex", "codex-running"), labelled(2, "bug"),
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
	event := func(actor string, at time.Time) Event { return Event{Label: "codex", Actor: actor, At: at} }
	cases := []struct {
		name   string
		change func(*Issue)
		ok     bool
	}{
		{"a writer", func(*Issue) {}, true},
		{"an administrator", func(i *Issue) { i.Events = []Event{event("admin", t0)} }, true},
		{"a triager", func(i *Issue) { i.Events = []Event{event("triager", t0)} }, false},
		{"a stranger through an issue template", func(i *Issue) { i.Events = []Event{event("stranger", t0)} }, false},
		{"a bot", func(i *Issue) { i.Events = []Event{{Label: "codex", Actor: "writer", Bot: true, At: t0}} }, false},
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
		{"another letter case", func(i *Issue) { i.Events = []Event{{Label: "Codex", Actor: "writer", At: t0}} }, true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			i := labelled(1, "codex")
			c.change(&i)
			reason, err := Distrust(i, labels.Job, permission)
			if err != nil {
				t.Fatal(err)
			}
			if (reason == "") != c.ok {
				t.Errorf("reason %q, want trusted %v", reason, c.ok)
			}
		})
	}
}

// A permission that cannot be read is an error to retry, never a verdict.
func TestTrustPermissionError(t *testing.T) {
	_, err := Distrust(labelled(1, "codex"), labels.Job, func(string) (string, error) { return "", errTest })
	if err == nil {
		t.Error("an unreadable permission was treated as an answer")
	}
}
