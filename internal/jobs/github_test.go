package jobs

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"
)

// fakeGitHub answers the calls of `gh api` for one issue the way GitHub does:
// whole-second times, an event only for a label that was not there yet, and
// one page of comments per hundred. Every request takes one second.
type fakeGitHub struct {
	state    string // the answer about the issue itself
	t        *testing.T
	issue    Issue
	comments []Comment
	now      time.Time
	login    string // the account behind gh
	access   map[string]string
	paused   string
	seen     string // the repository's visibility
	requests int
	path     string                  // the arguments of the last request
	before   func(request int) error // runs before a request is applied
	after    func(request int) error // runs after it was applied
	graph    func()                  // runs when the issue is read
	labels   map[string]bool         // those of the repository
	raced    string                  // a label that another host makes at the same moment
}

func newFake(t *testing.T) *fakeGitHub {
	t.Helper()
	f := &fakeGitHub{
		t: t, now: t0, seen: "PRIVATE", login: "service", access: map[string]string{"service": "write", "writer": "write", "stranger": "read"},
		issue: Issue{Number: 7, Title: "title", Body: "first text", Author: "stranger"},
	}
	f.label("writer", "agent-job")
	return f
}

// first is the request that newFake's job label makes.
var first = t0.Format(time.RFC3339)

func (f *fakeGitHub) client() *GitHub {
	return &GitHub{Repo: "o/r", Labels: labels, run: f.run}
}

func (f *fakeGitHub) label(actor string, names ...string) {
	for _, n := range names {
		if !f.issue.Has(n) {
			f.issue.Labels = append(f.issue.Labels, n)
			f.issue.Events = append(f.issue.Events, Event{Label: n, Actor: actor, At: f.now})
		}
	}
}

func (f *fakeGitHub) unlabel(name string) {
	f.issue.Labels = slices.DeleteFunc(f.issue.Labels, func(l string) bool { return strings.EqualFold(l, name) })
}

func (f *fakeGitHub) edit(text string) {
	f.editAs("writer", text)
}

func (f *fakeGitHub) editAs(login, text string) {
	f.issue.Body, f.issue.LastEditedAt, f.issue.Editors = text, f.now, append(f.issue.Editors, login)
}

func (f *fakeGitHub) say(author, body string) {
	f.comments = append(f.comments, Comment{ID: int64(len(f.comments) + 1), Author: author, Body: body})
}

func (f *fakeGitHub) run(_ context.Context, stdin []byte, args ...string) ([]byte, error) {
	f.requests++
	f.path = strings.Join(args, " ")
	n := f.requests
	f.now = f.now.Add(time.Second)
	if f.before != nil {
		if err := f.before(n); err != nil {
			return nil, err
		}
	}
	out, err := f.apply(stdin, args)
	if f.after != nil && err == nil {
		if err := f.after(n); err != nil {
			return nil, err
		}
	}
	return out, err
}

func (f *fakeGitHub) apply(stdin []byte, args []string) ([]byte, error) {
	method, path := "GET", ""
	for i, a := range args {
		switch {
		case a == "--method":
			method = args[i+1]
		case strings.HasPrefix(a, "repos/") || a == "graphql":
			path = a
		}
	}
	missing := errors.New("gh: Not Found (HTTP 404)")
	const label = "repos/o/r/labels"
	if name, ok := strings.CutPrefix(path, label+"/"); ok {
		if name, _ = url.PathUnescape(name); !f.labels[name] {
			return nil, missing
		}
		return []byte("{}"), nil
	}
	const issue = "repos/o/r/issues/7/"
	switch {
	case method == "GET" && path == "repos/o/r/issues/7":
		return []byte(f.state), nil
	case path == "graphql":
		return f.graphql(), nil
	case path == "repos/o/r/actions/variables/VH_ADLC_JOBS":
		if f.paused == "" {
			return nil, missing
		}
		return json.Marshal(map[string]string{"value": f.paused})
	case strings.HasPrefix(path, "repos/o/r/collaborators/"):
		p, ok := f.access[strings.Split(path, "/")[4]]
		if !ok {
			return nil, missing
		}
		return json.Marshal(map[string]string{"permission": p})
	case path == label && method == "POST":
		var in struct{ Name, Color, Description string }
		if err := json.Unmarshal(stdin, &in); err != nil {
			f.t.Fatal(err)
		}
		if f.labels == nil {
			f.labels = map[string]bool{}
		}
		if f.labels[in.Name] || in.Name == f.raced || len(in.Color) != 6 || in.Description == "" {
			f.labels[in.Name] = true
			return nil, errors.New("gh: Validation Failed (HTTP 422)")
		}
		f.labels[in.Name] = true
		return []byte("{}"), nil
	case path == issue+"comments" && method == "POST":
		var in struct{ Body string }
		if err := json.Unmarshal(stdin, &in); err != nil {
			f.t.Fatal(err)
		}
		f.say(f.login, in.Body)
		return []byte("{}"), nil
	case strings.HasPrefix(path, issue+"comments"):
		var out []byte
		for page := range slices.Chunk(f.comments, 100) {
			var list []map[string]any
			for _, c := range page {
				list = append(list, map[string]any{"id": c.ID, "body": c.Body, "user": map[string]string{"login": c.Author}})
			}
			b, _ := json.Marshal(list)
			out = append(out, b...)
		}
		return out, nil
	case path == issue+"labels" && method == "POST":
		var in struct{ Labels []string }
		if err := json.Unmarshal(stdin, &in); err != nil {
			f.t.Fatal(err)
		}
		f.label(f.login, in.Labels...)
		return []byte("[]"), nil
	case strings.HasPrefix(path, issue+"labels/") && method == "DELETE":
		name, _ := url.PathUnescape(strings.TrimPrefix(path, issue+"labels/"))
		if !f.issue.Has(name) {
			return nil, missing
		}
		f.unlabel(name)
		return []byte("[]"), nil
	}
	f.t.Fatalf("unexpected request %s %s", method, path)
	return nil, nil
}

func (f *fakeGitHub) graphql() []byte {
	if f.graph != nil {
		f.graph()
	}
	who := func(login string) any {
		if login == "" {
			return nil
		}
		return map[string]string{"login": login, "__typename": "User"}
	}
	var events, names, edits []any
	for _, e := range f.issue.Events {
		event := map[string]any{"createdAt": e.At, "actor": who(e.Actor), "__typename": "LabeledEvent", "label": map[string]string{"name": e.Label}}
		if e.Renamed {
			event = map[string]any{"createdAt": e.At, "actor": who(e.Actor), "__typename": "RenamedTitleEvent"}
		}
		events = append(events, event)
	}
	for _, login := range f.issue.Editors {
		edits = append(edits, map[string]any{"editor": who(login)})
	}
	for _, l := range f.issue.Labels {
		names = append(names, map[string]string{"name": l})
	}
	node := map[string]any{
		"number": f.issue.Number, "title": f.issue.Title, "body": f.issue.Body, "state": "OPEN", "author": who(f.issue.Author),
		"lastEditedAt": nil, "assignees": map[string]int{"totalCount": 0}, "closedByPullRequestsReferences": map[string]int{"totalCount": 0},
		"labels":           map[string]any{"nodes": names},
		"userContentEdits": map[string]any{"pageInfo": map[string]bool{"hasNextPage": false}, "nodes": edits},
		"timelineItems":    map[string]any{"pageInfo": map[string]bool{"hasPreviousPage": false}, "nodes": events},
	}
	if !f.issue.LastEditedAt.IsZero() {
		node["lastEditedAt"] = f.issue.LastEditedAt
	}
	b, err := json.Marshal(map[string]any{"data": map[string]any{"repository": map[string]any{"visibility": f.seen, "issue": node, "issues": map[string]any{"nodes": []any{node}}}}})
	if err != nil {
		f.t.Fatal(err)
	}
	return b
}

func (f *fakeGitHub) has(names ...string) bool {
	return len(f.issue.Labels) == len(names) && !slices.ContainsFunc(names, func(n string) bool { return !f.issue.Has(n) })
}

func take(t *testing.T, g *GitHub, worker string) Taken {
	t.Helper()
	got, err := g.Take(t.Context(), 7, worker, nil)
	if err != nil {
		t.Fatal(err)
	}
	return got
}

func TestTake(t *testing.T) {
	f := newFake(t)
	f.label("writer", "agent-job-needs-person")
	got := take(t, f.client(), "a-1")
	if !got.OK || got.Reason != "" || got.Issue.Body != "first text" || got.Request != first {
		t.Errorf("take = %+v", got)
	}
	if !f.has("agent-job-running") {
		t.Errorf("labels = %v, want only the running label", f.issue.Labels)
	}
	if again := take(t, f.client(), "b-1"); again.OK {
		t.Error("a second worker took the same job")
	}
}

func TestTakeRefuses(t *testing.T) {
	cases := map[string]struct {
		change func(*fakeGitHub)
		ok     bool
	}{
		"labelled by a reader": {func(f *fakeGitHub) { f.issue.Events[0].Actor = "stranger" }, true},
		"edited after":         {func(f *fakeGitHub) { f.now = f.now.Add(time.Minute); f.edit("other") }, true},
		"label taken off":      {func(f *fakeGitHub) { f.unlabel("agent-job") }, false},
		"already running":      {func(f *fakeGitHub) { f.label("service", "agent-job-running") }, false},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			f := newFake(t)
			c.change(f)
			got := take(t, f.client(), "a-1")
			if got.OK != c.ok || (got.OK && got.Reason == "") {
				t.Errorf("take = %+v, want taken %v and then a reason", got, c.ok)
			}
			if !c.ok && len(f.comments) != 0 {
				t.Errorf("comments = %v, want none", f.comments)
			}
		})
	}
}

// A gh login that cannot write makes claims nobody counts, so the service must
// say so and not run the job.
func TestTakeWithoutWriteAccess(t *testing.T) {
	f := newFake(t)
	f.access["service"] = "read"
	if got, err := f.client().Take(t.Context(), 7, "a-1", nil); err == nil || len(f.comments) != 1 {
		t.Errorf("take = %+v, error %v, %d claims; want an error after one", got, err, len(f.comments))
	}
}

// eachRequest repeats a scenario once for every request the plain one makes.
func eachRequest(t *testing.T, plain func(*fakeGitHub), scenario func(t *testing.T, f *fakeGitHub, at int)) {
	t.Helper()
	f := newFake(t)
	plain(f)
	if f.requests < 4 {
		t.Fatalf("the plain run made %d requests, too few to mean anything", f.requests)
	}
	for at := 1; at <= f.requests; at++ {
		t.Run(fmt.Sprintf("request %d", at), func(t *testing.T) { scenario(t, newFake(t), at) })
	}
}

func TestTakeTogether(t *testing.T) {
	plain := func(f *fakeGitHub) { take(t, f.client(), "a-1") }
	eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
		var other Taken
		f.before = func(n int) error {
			if n == at {
				f.before = nil
				other = take(t, f.client(), "b-1")
			}
			return nil
		}
		if one := take(t, f.client(), "a-1"); one.OK == other.OK {
			t.Errorf("taken by the first %v, by the second %v; want exactly one", one.OK, other.OK)
		}
	})
}

// A worker that dies before or after any request finishes the same claim later.
func TestTakeInterrupted(t *testing.T) {
	plain := func(f *fakeGitHub) { take(t, f.client(), "a-1") }
	for _, applied := range []bool{false, true} {
		eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
			hook := func(n int) error {
				if n == at {
					return errTest
				}
				return nil
			}
			if applied {
				f.after = hook
			} else {
				f.before = hook
			}
			if _, err := f.client().Take(t.Context(), 7, "a-1", nil); !errors.Is(err, errTest) {
				t.Fatalf("error = %v, want the interruption", err)
			}
			got := take(t, f.client(), "a-1")
			if !got.OK || got.Reason != "" || !f.has("agent-job-running") || len(f.comments) != 1 {
				t.Errorf("take = %+v, labels %v, %d comments", got, f.issue.Labels, len(f.comments))
			}
		})
	}
}

// Whenever a person changes the text and labels again, the new text is either
// what this worker got or still waiting as a job. It is never lost, and the old
// text never runs under the new label.
func TestTakeWhileLabelledAgain(t *testing.T) {
	plain := func(f *fakeGitHub) { take(t, f.client(), "a-1") }
	for _, interrupted := range []bool{false, true} {
		eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
			f.after = func(n int) error {
				if n != at {
					return nil
				}
				f.edit("second text")
				f.now = f.now.Add(time.Second)
				f.unlabel("agent-job")
				f.label("writer", "agent-job")
				if interrupted {
					return errTest
				}
				return nil
			}
			got, err := f.client().Take(t.Context(), 7, "a-1", nil)
			if interrupted {
				if !errors.Is(err, errTest) {
					t.Fatalf("error = %v, want the interruption", err)
				}
				got = take(t, f.client(), "a-1")
			} else if err != nil {
				t.Fatal(err)
			}
			waiting := f.issue.Has("agent-job")
			if !got.OK || got.Reason != "" || (got.Issue.Body == "second text") == waiting {
				t.Errorf("take = %+v while the new label waits: %v", got, waiting)
			}
		})
	}
}

func TestFinish(t *testing.T) {
	for _, ready := range []bool{true, false} {
		want := map[bool]string{true: "agent-job-ready", false: "agent-job-needs-person"}[ready]
		done := func(t *testing.T, f *fakeGitHub) {
			t.Helper()
			if err := f.client().Finish(t.Context(), 7, first, ready, "thanks @writer"); err != nil {
				t.Fatal(err)
			}
		}
		start := func(f *fakeGitHub) { take(t, f.client(), "a-1"); f.requests = 0 }
		plain := func(f *fakeGitHub) { start(f); done(t, f) }

		f := newFake(t)
		plain(f)
		if last := f.comments[len(f.comments)-1].Body; !f.has(want) || strings.Contains(last, "@writer") || !strings.Contains(last, "thanks") {
			t.Errorf("ready %v: labels %v, comment %q", ready, f.issue.Labels, last)
		}
		eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
			start(f)
			f.after = func(n int) error {
				if n == at {
					return errTest
				}
				return nil
			}
			if err := f.client().Finish(t.Context(), 7, first, ready, "x"); !errors.Is(err, errTest) {
				t.Fatalf("error = %v, want the interruption", err)
			}
			done(t, f)
			if !f.has(want) || len(f.comments) != 2 {
				t.Errorf("labels %v, %d comments; want one result", f.issue.Labels, len(f.comments))
			}
		})
		// A label set again at any moment stays, and can be taken afterwards.
		eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
			start(f)
			f.after = func(n int) error {
				if n == at {
					f.label("writer", "agent-job")
				}
				return nil
			}
			done(t, f)
			if !f.issue.Has("agent-job") || f.issue.Has("agent-job-running") {
				t.Fatalf("labels = %v, want the new request to wait", f.issue.Labels)
			}
			if got := take(t, f.client(), "b-1"); !got.OK || !f.has("agent-job-running") {
				t.Errorf("take = %+v, labels %v", got, f.issue.Labels)
			}
		})
	}
}

// pickable turns the issue into one that was never a job and that only people
// with write access wrote.
func (f *fakeGitHub) pickable() {
	f.issue.Labels, f.issue.Events, f.issue.Author = nil, nil, "writer"
	f.label("writer", "bug")
}

func TestTakePicked(t *testing.T) {
	pick := &Pick{Labels: []string{"bug"}}
	pickBy := func(t *testing.T, f *fakeGitHub, worker string) Taken {
		t.Helper()
		got, err := f.client().Take(t.Context(), 7, worker, pick)
		if err != nil {
			t.Fatal(err)
		}
		return got
	}
	plain := func(f *fakeGitHub) { f.pickable(); pickBy(t, f, "a-1") }

	f := newFake(t)
	f.pickable()
	if got := pickBy(t, f, "a-1"); !got.OK || got.Reason != "" || got.Request != picked || !f.has("bug", "agent-job-running") {
		t.Errorf("take = %+v, labels %v", got, f.issue.Labels)
	}
	if err := f.client().Finish(t.Context(), 7, picked, false, "x"); err != nil {
		t.Fatal(err)
	}
	if got := pickBy(t, f, "a-1"); got.OK {
		t.Error("the same issue was picked twice")
	}

	// Two workers choose it, or a person labels it, at any moment.
	eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
		f.pickable()
		var other Taken
		f.before = func(n int) error {
			if n == at {
				f.before = nil
				other = pickBy(t, f, "b-1")
			}
			return nil
		}
		if one := pickBy(t, f, "a-1"); one.OK == other.OK {
			t.Errorf("taken by the first %v, by the second %v; want exactly one", one.OK, other.OK)
		}
	})
	eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
		f.pickable()
		var other Taken
		f.before = func(n int) error {
			if n == at {
				f.before = nil
				f.label("writer", "agent-job")
				other = take(t, f.client(), "b-1")
			}
			return nil
		}
		one := pickBy(t, f, "a-1")
		if one.OK && other.OK || !one.OK && !other.OK && !f.issue.Has("agent-job") {
			t.Errorf("picked %+v, taken by label %+v, labels %v", one, other, f.issue.Labels)
		}
	})
	eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
		f.pickable()
		f.after = func(n int) error {
			if n == at {
				f.editAs("stranger", "changed by a stranger")
			}
			return nil
		}
		if got := pickBy(t, f, "a-1"); got.OK && got.Reason == "" && got.Issue.Body != "first text" {
			t.Errorf("take = %+v, want no text of a stranger", got)
		}
	})
}

// A label set while a picked job runs is a request that waits for its end.
func TestLabelDuringAPickedJob(t *testing.T) {
	f := newFake(t)
	f.pickable()
	if got, err := f.client().Take(t.Context(), 7, "a-1", &Pick{Labels: []string{"bug"}}); err != nil || !got.OK {
		t.Fatalf("pick = %+v, %v", got, err)
	}
	f.now = f.now.Add(time.Minute)
	f.label("writer", "agent-job")
	if got := take(t, f.client(), "b-1"); got.OK {
		t.Fatal("a second host started while the picked job ran")
	}
	if err := f.client().Finish(t.Context(), 7, picked, true, "x"); err != nil {
		t.Fatal(err)
	}
	if got := take(t, f.client(), "b-1"); !got.OK {
		t.Errorf("take = %+v, labels %v; want the waiting request", got, f.issue.Labels)
	}
}

// newFake's issue is a stranger's, with a writer's label.
func TestTakeInAPublicRepository(t *testing.T) {
	cases := map[string]struct {
		seen        string
		writersOnly bool
		author      string
		trusted     bool
	}{
		"public":                       {"PUBLIC", false, "stranger", false},
		"internal":                     {"INTERNAL", false, "stranger", false},
		"not told":                     {"", false, "stranger", false},
		"private":                      {"PRIVATE", false, "stranger", true},
		"private with writers_only":    {"PRIVATE", true, "stranger", false},
		"public, a writer's own":       {"PUBLIC", false, "writer", true},
		"writers_only, a writer's own": {"PRIVATE", true, "writer", true},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			f := newFake(t)
			f.seen, f.issue.Author = c.seen, c.author
			g := f.client()
			g.WritersOnly = c.writersOnly
			if got := take(t, g, "a-1"); !got.OK || (got.Reason == "") != c.trusted {
				t.Errorf("take = %+v, want trusted %v", got, c.trusted)
			}
		})
	}
}

// What GitHub does not tell about the edits counts against the issue.
func TestEditsThatAreNotTold(t *testing.T) {
	for name, node := range map[string]string{
		"more edits than one answer holds": `{"userContentEdits":{"pageInfo":{"hasNextPage":true},"nodes":[{"editor":{"login":"writer"}}]}}`,
		"an edit without an entry":         `{"lastEditedAt":"2026-12-27T09:00:00Z","userContentEdits":{"nodes":[]}}`,
		"an account that is gone":          `{"userContentEdits":{"nodes":[{"editor":{"login":"writer"}},{"editor":null}]}}`,
	} {
		var n issueNode
		if err := json.Unmarshal([]byte(node), &n); err != nil {
			t.Fatal(err)
		}
		n.Author = &account{Login: "writer"}
		outside, err := outsider(n.issue("PUBLIC"), func(login string) (string, error) { return map[string]string{"writer": "write"}[login], nil })
		if err != nil || !outside {
			t.Errorf("%s: outsider = %v, %v; want true", name, outside, err)
		}
	}
}

// The repository becomes public at any moment while a stranger's issue is
// taken: only a change after the last reading comes too late.
func TestTakeWhileMadePublic(t *testing.T) {
	plain := func(f *fakeGitHub) { take(t, f.client(), "a-1") }
	eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
		judged := ""
		f.before = func(n int) error {
			if n == at {
				f.seen = "PUBLIC"
			}
			return nil
		}
		f.graph = func() { judged = f.seen }
		if got := take(t, f.client(), "a-1"); !got.OK || (got.Reason == "") != (judged == "PRIVATE") {
			t.Errorf("take = %+v although the last reading said %s", got, judged)
		}
	})
}

// GitHub's times are whole seconds, so a label set twice in one second is one
// request. A text that changed in that second is then refused, never built.
func TestTakeWhileLabelledInTheSameSecond(t *testing.T) {
	plain := func(f *fakeGitHub) { take(t, f.client(), "a-1") }
	for name, c := range map[string]struct {
		text, by string
		refused  bool
	}{
		"again":     {"first text", "writer", false},
		"edited":    {"second text", "writer", true},
		"by others": {"first text", "reader", true},
	} {
		eachRequest(t, plain, func(t *testing.T, f *fakeGitHub, at int) {
			f.after = func(n int) error {
				if n == at {
					if c.text != f.issue.Body {
						f.edit(c.text)
					}
					f.unlabel("agent-job")
					f.label(c.by, "agent-job")
				}
				return nil
			}
			got, err := f.client().Take(t.Context(), 7, "a-1", nil)
			if err != nil || !got.OK {
				t.Fatalf("%s: take = %+v, %v", name, got, err)
			}
			// A label that is still there came after the last reading.
			waiting := f.issue.Has("agent-job")
			if (got.Reason != "") != (c.refused && !waiting) || got.Issue.Body != c.text && !waiting {
				t.Errorf("%s: text %q, refused %q, while the new label waits: %v", name, got.Issue.Body, got.Reason, waiting)
			}
		})
	}
}

// A new request that comes in around the end of a job is never shown with the
// old job's outcome.
func TestFinishWithANewRequest(t *testing.T) {
	for name, when := range map[string]func(*fakeGitHub) bool{
		"before the end":    func(*fakeGitHub) bool { return true },
		"after the outcome": func(f *fakeGitHub) bool { return f.issue.Has("agent-job-ready") },
	} {
		t.Run(name, func(t *testing.T) {
			f := newFake(t)
			take(t, f.client(), "a-1")
			f.now = f.now.Add(time.Minute)
			f.before = func(int) error {
				if when(f) {
					f.label("writer", "agent-job")
				}
				return nil
			}
			if err := f.client().Finish(t.Context(), 7, first, true, "x"); err != nil {
				t.Fatal(err)
			}
			if !f.has("agent-job") {
				t.Errorf("labels = %v, want only the new request", f.issue.Labels)
			}
			shown := slices.ContainsFunc(f.issue.Events, func(e Event) bool { return e.Label == "agent-job-ready" })
			if name == "before the end" && shown {
				t.Error("the issue was marked ready while a new request waited")
			}
		})
	}
}

// A worker that repeats the end of its job after another one took the next
// request must leave that one's labels alone.
func TestFinishAfterTheNextTake(t *testing.T) {
	f := newFake(t)
	finish := func() {
		if err := f.client().Finish(t.Context(), 7, first, true, "x"); err != nil {
			t.Fatal(err)
		}
	}
	take(t, f.client(), "a-1")
	finish()
	f.now = f.now.Add(time.Minute)
	f.label("writer", "agent-job")
	take(t, f.client(), "b-1")
	finish()
	if !f.has("agent-job-running") {
		t.Errorf("labels = %v, want the other worker's", f.issue.Labels)
	}
}

// Somebody who cannot write may not fake a result or a claim.
func TestForgedComments(t *testing.T) {
	f := newFake(t)
	f.say("stranger", claimText("b-1", first))
	if got := take(t, f.client(), "a-1"); !got.OK {
		t.Error("a stranger's claim kept the job")
	}
	f.say("stranger", resultText(first, "x"))
	before := len(f.comments)
	if err := f.client().Finish(t.Context(), 7, first, true, "x"); err != nil || len(f.comments) != before+1 {
		t.Errorf("error %v, %d new comments; want the real result", err, len(f.comments)-before)
	}
}

// A claim of a newer version, in a form this one does not know, still counts.
func TestUnreadableClaim(t *testing.T) {
	const claim = "<!-- vh-adlc-job v2 {} -->"
	for author, want := range map[string]bool{"service": false, "stranger": true} {
		f := newFake(t)
		f.say(author, claim)
		if got := take(t, f.client(), "a-1"); got.OK != want {
			t.Errorf("claim by %s: taken = %v, want %v", author, got.OK, want)
		}
	}
}

func TestCommentsOverPages(t *testing.T) {
	f := newFake(t)
	for range 150 {
		f.say("stranger", "noise")
	}
	f.say("service", claimText("b-1", first))
	if got := take(t, f.client(), "a-1"); got.OK {
		t.Error("a claim on the second page was not seen")
	}
}

func TestPaused(t *testing.T) {
	for value, want := range map[string]bool{"": false, "running": false, "paused": true} {
		f := newFake(t)
		f.paused = value
		if got, err := f.client().Paused(t.Context()); err != nil || got != want {
			t.Errorf("%q: paused = %v, %v; want %v", value, got, err, want)
		}
	}
	f := newFake(t)
	f.before = func(int) error { return errTest }
	if _, err := f.client().Paused(t.Context()); err == nil {
		t.Error("an unreadable variable counted as not paused")
	}
}

func TestResultTextLimit(t *testing.T) {
	if n := len([]rune(resultText(first, strings.Repeat("é", 100_000)))); n > 65_536 {
		t.Errorf("%d characters, more than GitHub accepts", n)
	}
}

func TestCandidates(t *testing.T) {
	f := newFake(t)
	pick := Pick{Labels: []string{"bug"}}
	list := func() []Issue {
		t.Helper()
		got, err := f.client().Candidates(t.Context(), pick)
		if err != nil {
			t.Fatal(err)
		}
		return got
	}
	if got := list(); len(got) != 0 {
		t.Errorf("candidates = %+v, want none of a stranger", got)
	}
	f.pickable()
	if got := list(); len(got) != 1 || got[0].Body != "first text" {
		t.Errorf("candidates = %+v, want the writer's bug", got)
	}
	f.before = func(int) error {
		if strings.Contains(f.path, "collaborators") {
			return errTest
		}
		return nil
	}
	if got, err := f.client().Candidates(t.Context(), pick); err == nil {
		t.Errorf("candidates = %+v although the permission could not be read", got)
	}
}

func TestPropose(t *testing.T) {
	var asked []string
	var sent map[string]string
	open := `[]`
	g := &GitHub{Repo: "o/r", run: func(_ context.Context, stdin []byte, args ...string) ([]byte, error) {
		call := args[2] + " " + args[3]
		asked = append(asked, call)
		switch call {
		case "GET repos/o/r/pulls?state=open&head=o%3Ajob%2F7":
			return []byte(open), nil
		case "GET repos/o/r":
			return []byte(`{"default_branch":"trunk"}`), nil
		case "POST repos/o/r/pulls":
			return []byte(`{"html_url":"https://example.test/1"}`), json.Unmarshal(stdin, &sent)
		}
		return nil, errTest
	}}
	got, err := g.Propose(t.Context(), 7, "a title", "job/7")
	if err != nil || got != "https://example.test/1" || sent["head"] != "job/7" || sent["base"] != "trunk" || sent["title"] != "a title" || !strings.Contains(sent["body"], "#7") {
		t.Errorf("pull request = %q, %v, sent %v", got, err, sent)
	}
	open, asked = `[{"html_url":"https://example.test/0"}]`, nil
	if got, err = g.Propose(t.Context(), 7, "a title", "job/7"); err != nil || got != "https://example.test/0" || len(asked) != 1 {
		t.Errorf("second pull request = %q, %v after %q", got, err, asked)
	}
}

func TestMakeLabels(t *testing.T) {
	f := newFake(t)
	f.labels, f.raced = map[string]bool{"agent-job": true}, "agent-job-running"
	one, two := []BuilderSettings{{Harness: "one"}}, []BuilderSettings{{Harness: "one"}, {Harness: "two"}}
	if err := f.client().MakeLabels(t.Context(), one); err != nil || len(f.labels) != 5 {
		t.Errorf("labels = %v, %v", f.labels, err)
	}
	if err := f.client().MakeLabels(t.Context(), two); err != nil || len(f.labels) != 7 || !f.labels["agent-job:two"] {
		t.Errorf("labels = %v, %v", f.labels, err)
	}
	f.before = func(int) error { return errors.New("no connection") }
	if err := f.client().MakeLabels(t.Context(), one); err == nil {
		t.Error("an unreachable GitHub was no error")
	}
}

// A connection that is dead must not hold a worker.
func TestRequestLimit(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "gh"), []byte("#!/bin/sh\nsleep 30\n"), 0o700); err != nil { //nolint:gosec // It has to be a program.
		t.Fatal(err)
	}
	t.Setenv("PATH", dir+":"+os.Getenv("PATH"))
	old := requestLimit
	requestLimit = 100 * time.Millisecond
	defer func() { requestLimit = old }()
	begin := time.Now()
	_, err := NewGitHub("o/r", labels).Closed(t.Context(), 7)
	if err == nil || !strings.Contains(err.Error(), "no answer within 100ms") || time.Since(begin) > 15*time.Second {
		t.Errorf("after %v: %v", time.Since(begin), err)
	}
}
