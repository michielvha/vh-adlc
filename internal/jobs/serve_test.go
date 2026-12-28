package jobs

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"testing"
	"testing/synctest"
	"time"
)

// fakeQueue is a list of issues in memory, shared by all hosts of a test.
type fakeQueue struct {
	mu       sync.Mutex
	issues   []*Issue
	claims   map[int]string
	results  map[int]string // ready, or the report for a person
	paused   bool
	distrust map[int]string
	down     error
	taken    []int
	free     []Issue // what the service may pick
	picks    []int   // what was taken that way
	closed   []int
}

func newQueue(issues ...Issue) *fakeQueue {
	q := &fakeQueue{claims: map[int]string{}, results: map[int]string{}, distrust: map[int]string{}}
	for _, i := range issues {
		q.issues = append(q.issues, &i)
	}
	return q
}

func (q *fakeQueue) Paused(context.Context) (bool, error) {
	q.mu.Lock()
	defer q.mu.Unlock()
	return q.paused, q.down
}

func (q *fakeQueue) Issues(context.Context, ...string) ([]Issue, error) {
	q.mu.Lock()
	defer q.mu.Unlock()
	var out []Issue
	for _, i := range q.issues {
		c := *i
		c.Labels = slices.Clone(i.Labels)
		out = append(out, c)
	}
	return out, q.down
}

func (q *fakeQueue) Candidates(context.Context, Pick) ([]Issue, error) {
	q.mu.Lock()
	defer q.mu.Unlock()
	return slices.Clone(q.free), q.down
}

func (q *fakeQueue) Take(_ context.Context, n int, worker string, pick *Pick) (Taken, error) {
	q.mu.Lock()
	defer q.mu.Unlock()
	if q.down != nil {
		return Taken{}, q.down
	}
	if at := slices.IndexFunc(q.free, func(i Issue) bool { return i.Number == n }); pick != nil && at >= 0 {
		q.picks = append(q.picks, n)
		q.issues = append(q.issues, &q.free[at])
		q.free = append([]Issue{}, append(slices.Clone(q.free[:at]), q.free[at+1:]...)...)
	}
	if q.claims[n] == "" {
		q.claims[n] = worker
		q.taken = append(q.taken, n)
	}
	for _, i := range q.issues {
		if i.Number == n && q.claims[n] == worker {
			i.Labels = append(slices.DeleteFunc(i.Labels, func(l string) bool { return l == "agent-job" }), "agent-job-running")
			return Taken{OK: true, Reason: q.distrust[n], Issue: *i, Request: "r"}, nil
		}
	}
	return Taken{}, nil
}

func (q *fakeQueue) Finish(_ context.Context, n int, _ string, ready bool, report string) error {
	q.mu.Lock()
	defer q.mu.Unlock()
	if q.down != nil {
		return q.down
	}
	if q.results[n] != "" {
		report = "finished twice"
	} else if ready {
		report = "ready"
	}
	q.results[n] = report
	return nil
}

func (q *fakeQueue) Closed(_ context.Context, n int) (bool, error) {
	q.mu.Lock()
	defer q.mu.Unlock()
	return slices.Contains(q.closed, n), q.down
}

func (q *fakeQueue) result(n int) string {
	q.mu.Lock()
	defer q.mu.Unlock()
	return q.results[n]
}

// slowBuilder takes ten minutes for a run, and does for each issue what the
// test says.
type slowBuilder struct {
	mu        sync.Mutex
	starts    []string // the titles, in order
	do        func(ctx context.Context, title string) error
	probe     error
	choice    string   // the answer of a read-only run
	prompts   []string // of read-only runs
	allowance func() (Allowance, error)
	archived  []string
	stay      bool // no chat can be archived now
}

func (b *slowBuilder) Archive(_ context.Context, chats []string) []string {
	b.mu.Lock()
	defer b.mu.Unlock()
	if b.stay {
		return chats
	}
	b.archived = append(b.archived, chats...)
	return nil
}

func (b *slowBuilder) put() []string {
	b.mu.Lock()
	defer b.mu.Unlock()
	return slices.Clone(b.archived)
}

func (b *slowBuilder) Probe(context.Context) error { return b.probe }

func (b *slowBuilder) Allowance(context.Context) (Allowance, error) {
	if b.allowance == nil {
		return used(10), nil
	}
	return b.allowance()
}

func (b *slowBuilder) Run(ctx context.Context, brief Brief) (Answer, error) {
	b.mu.Lock()
	b.starts = append(b.starts, brief.Title)
	if brief.ReadOnly {
		b.prompts = append(b.prompts, brief.Prompt)
	}
	chat := fmt.Sprintf("%s (%d)", brief.Title, len(b.starts))
	b.mu.Unlock()
	brief.Opened(chat)
	select {
	case <-ctx.Done():
		return Answer{}, errors.New("the app-server ended")
	case <-time.After(10 * time.Minute):
	}
	if b.do != nil {
		if err := b.do(ctx, brief.Title); err != nil {
			return Answer{}, err
		}
	}
	if brief.ReadOnly {
		return Answer{Text: b.choice, Model: "m"}, nil
	}
	return Answer{Text: `{"answer":"done","commit":"c","report":"r"}`, Model: "m"}, nil
}

func (b *slowBuilder) Command(context.Context, Command) (Result, error) { return Result{}, nil }

func (b *slowBuilder) started() []string {
	b.mu.Lock()
	defer b.mu.Unlock()
	return slices.Clone(b.starts)
}

func used(percent int) Allowance {
	return Allowance{Windows: []Window{{Length: week, Used: percent, Resets: time.Now().Add(5 * time.Hour)}}}
}

type reviewFunc func(context.Context, ReviewBrief) (Reviewed, error)

func (f reviewFunc) Review(ctx context.Context, b ReviewBrief) (Reviewed, error) { return f(ctx, b) }

// host is a service with one builder on a queue.
type host struct {
	*Service
	builder *slowBuilder
	logged  []string
	stop    func()
}

func newHost(t *testing.T, q *fakeQueue, workers ...string) *host {
	t.Helper()
	h := &host{builder: &slowBuilder{}}
	settings := Settings{Labels: labels, Builders: []BuilderSettings{{Harness: "one"}}, TimeLimitMinutes: 90, MaxSteps: 3, MinFreeGB: 20}
	var mu sync.Mutex
	h.Service = &Service{
		Dir: t.TempDir(), Repos: []string{"o/r"}, Workers: workers,
		Rules:    func(context.Context, string) (Rules, error) { return Rules{Settings: settings}, nil },
		Queue:    func(string, *Settings) Queue { return q },
		Tree:     func(string, *Job) Tree { return &fakeTree{commits: []string{"c"}} },
		Builders: map[string]Builder{"one": h.builder},
		Reviewer: func(Review) Reviewer {
			return reviewFunc(func(context.Context, ReviewBrief) (Reviewed, error) { return Reviewed{Model: "r"}, nil })
		},
		FreeGB: func() (int, error) { return 100, nil },
		Log: func(line string) {
			mu.Lock()
			defer mu.Unlock()
			h.logged = append(h.logged, line)
		},
	}
	return h
}

// run starts the service; stop ends it and waits, as a restart would.
func (h *host) run(t *testing.T) {
	t.Helper()
	ctx, cancel := context.WithCancel(t.Context())
	done := make(chan struct{})
	go func() {
		defer close(done)
		if err := h.Run(ctx); err != nil {
			t.Error(err)
		}
	}()
	h.stop = func() { cancel(); <-done }
}

func after(d time.Duration) { time.Sleep(d); synctest.Wait() }

func TestServeOrderAndFailures(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(3, "agent-job"), labelled(5, "agent-job"), labelled(9, "agent-job", "agent-job-priority"), labelled(4, "agent-job"), labelled(6, "agent-job"))
		q.distrust[6] = "the text changed after the job label was set"
		h := newHost(t, q, "a-1")
		h.builder.do = func(_ context.Context, title string) error {
			if strings.Contains(title, "#3") {
				return errors.New("it broke")
			}
			if strings.Contains(title, "#4") {
				return ErrTimeLimit
			}
			return nil
		}
		h.run(t)
		defer func() { h.stop() }()
		after(2 * time.Hour)
		want := []string{"o/r #9, step 1", "o/r #3, step 1", "o/r #4, step 1", "o/r #5, step 1"}
		if got := h.builder.started(); !slices.Equal(got, want) {
			t.Errorf("starts = %q, want %q", got, want)
		}
		for n, want := range map[int]string{9: "ready", 5: "ready", 3: "it broke", 4: "time limit", 6: "the text changed"} {
			if !strings.Contains(q.result(n), want) {
				t.Errorf("result of %d = %q, want %q", n, q.result(n), want)
			}
		}
	})
}

func TestServeManyWorkersAndHosts(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		var issues []Issue
		for n := range 12 {
			issues = append(issues, labelled(n+1, "agent-job"))
		}
		q := newQueue(issues...)
		one, two := newHost(t, q, "a-1", "a-2"), newHost(t, q, "b-1")
		one.run(t)
		two.run(t)
		defer func() { one.stop(); two.stop() }()
		// Three workers build twelve issues of ten minutes in four turns.
		after(48 * time.Minute)
		for n := range 12 {
			if q.result(n+1) != "ready" {
				t.Errorf("result of %d = %q", n+1, q.result(n+1))
			}
		}
		if a, b := len(one.builder.started()), len(two.builder.started()); a != 8 || b != 4 {
			t.Errorf("the hosts built %d and %d, want 8 and 4", a, b)
		}
	})
}

// While the reviewer fails, the workers build on, and no job gets a label.
func TestServeWithoutAReviewer(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"), labelled(2, "agent-job"))
		h := newHost(t, q, "a-1")
		var mu sync.Mutex
		broken := errors.New("no allowance")
		h.Reviewer = func(Review) Reviewer {
			return reviewFunc(func(context.Context, ReviewBrief) (Reviewed, error) {
				mu.Lock()
				defer mu.Unlock()
				return Reviewed{Model: "r"}, broken
			})
		}
		h.run(t)
		defer func() { h.stop() }()
		after(3 * time.Hour)
		if got := h.builder.started(); len(got) != 2 || len(q.results) != 0 {
			t.Fatalf("starts = %q, results = %v; want both built and none decided", got, q.results)
		}
		mu.Lock()
		broken = nil
		mu.Unlock()
		after(15 * time.Minute)
		if q.result(1) != "ready" || q.result(2) != "ready" || len(h.builder.started()) != 2 {
			t.Errorf("results = %v after %d runs", q.results, len(h.builder.started()))
		}
	})
}

// A fix round goes before a new job.
func TestServeFixesFirst(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"), labelled(2, "agent-job"), labelled(3, "agent-job"))
		h := newHost(t, q, "a-1")
		reviews := 0
		h.Reviewer = func(Review) Reviewer {
			return reviewFunc(func(context.Context, ReviewBrief) (Reviewed, error) {
				if reviews++; reviews == 1 {
					return Reviewed{Findings: []Finding{{"x", "y"}}}, nil
				}
				return Reviewed{}, nil
			})
		}
		h.run(t)
		defer func() { h.stop() }()
		after(time.Hour)
		want := []string{"o/r #1, step 1", "o/r #2, step 1", "o/r #1, fix 1", "o/r #3, step 1"}
		if got := h.builder.started(); !slices.Equal(got, want) && !slices.Equal(got, []string{want[0], want[2], want[1], want[3]}) {
			t.Errorf("starts = %q, want the fix before the third job", got)
		}
	})
}

func TestServeAllowance(t *testing.T) {
	cases := map[string]struct {
		used   int
		share  int
		err    error
		starts int
	}{
		"below the share": {79, 80, nil, 1},
		"at the share":    {80, 80, nil, 0},
		"all is allowed":  {80, 100, nil, 1},
		"used up":         {100, 100, nil, 0},
		"unreadable":      {0, 100, errors.New("no connection"), 0},
		"never told":      {0, 100, ErrNoAllowance, 1},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				q := newQueue(labelled(1, "agent-job"))
				h := newHost(t, q, "a-1")
				h.Rules = func(context.Context, string) (Rules, error) {
					return Rules{Settings: Settings{Labels: labels, Builders: []BuilderSettings{{Harness: "one", WeeklyLimitPercent: &c.share}}, TimeLimitMinutes: 9, MaxSteps: 1}}, nil
				}
				var mu sync.Mutex
				h.builder.allowance = func() (Allowance, error) {
					mu.Lock()
					defer mu.Unlock()
					return used(c.used), c.err
				}
				h.run(t)
				defer func() { h.stop() }()
				after(time.Hour)
				if got := h.builder.started(); len(got) != c.starts || len(q.taken) != c.starts {
					t.Fatalf("starts = %q, taken %v; want %d", got, q.taken, c.starts)
				}
				// The week begins again, and nobody has to do anything.
				mu.Lock()
				c.used, c.err = 0, nil
				mu.Unlock()
				after(30 * time.Minute)
				if q.result(1) != "ready" {
					t.Errorf("result = %q after the reset", q.result(1))
				}
			})
		})
	}
}

// The allowance runs out during a run. The job waits and is not failed, also
// when the builder cannot tell when it comes back.
func TestServeAllowanceRunsOut(t *testing.T) {
	for _, tells := range []bool{true, false} {
		t.Run(fmt.Sprintf("tells %v", tells), func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				q := newQueue(labelled(1, "agent-job"), labelled(2, "agent-job"))
				h := newHost(t, q, "a-1")
				var mu sync.Mutex
				empty := false
				h.builder.do = func(context.Context, string) error {
					mu.Lock()
					defer mu.Unlock()
					if len(h.builder.started()) == 1 {
						empty = true
					}
					if empty {
						return ErrAllowance
					}
					return nil
				}
				h.builder.allowance = func() (Allowance, error) {
					mu.Lock()
					defer mu.Unlock()
					switch {
					case !tells:
						return Allowance{}, ErrNoAllowance
					case empty:
						return used(100), nil
					}
					return used(1), nil
				}
				h.run(t)
				defer func() { h.stop() }()
				after(50 * time.Minute)
				if len(q.taken) != 1 || len(q.results) != 0 {
					t.Fatalf("taken %v, results %v; want the first job waiting", q.taken, q.results)
				}
				// Ten minutes between looks, or an hour when looking is all it can do.
				if n := len(h.builder.started()); n > 3 || !tells && n != 1 {
					t.Errorf("%d runs without an allowance", n)
				}
				mu.Lock()
				empty = false
				mu.Unlock()
				after(2 * time.Hour)
				if q.result(1) != "ready" || q.result(2) != "ready" {
					t.Errorf("results = %v", q.results)
				}
			})
		})
	}
}

// Two builders: what stops one does not stop the other.
func TestServeTwoBuilders(t *testing.T) {
	cases := map[string]struct {
		prepare func(first *slowBuilder)
		first   bool // whether the first builder's job is done after two hours
	}{
		"both work":         {func(*slowBuilder) {}, true},
		"a failed probe":    {func(b *slowBuilder) { b.probe = errors.New("a login was readable") }, false},
		"no allowance":      {func(b *slowBuilder) { b.allowance = func() (Allowance, error) { return used(100), nil } }, false},
		"runs out in a run": {func(b *slowBuilder) { b.do = func(context.Context, string) error { return ErrAllowance } }, false},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				q := newQueue(labelled(1, "agent-job"), labelled(2, "agent-job", "agent-job:two"), labelled(3, "agent-job", "agent-job:three"))
				h := newHost(t, q, "a-1")
				two := &slowBuilder{allowance: func() (Allowance, error) { return Allowance{}, ErrNoAllowance }}
				h.Builders["two"] = two
				h.Rules = func(context.Context, string) (Rules, error) {
					return Rules{Settings: Settings{Labels: labels, Builders: []BuilderSettings{{Harness: "one"}, {Harness: "two"}}, TimeLimitMinutes: 9, MaxSteps: 1}}, nil
				}
				c.prepare(h.builder)
				h.run(t)
				defer func() { h.stop() }()
				after(2 * time.Hour)
				if got := two.started(); !slices.Equal(got, []string{"o/r #2, step 1"}) || q.result(2) != "ready" {
					t.Errorf("the second builder ran %q, result %q", got, q.result(2))
				}
				if (q.result(1) == "ready") != c.first {
					t.Errorf("result of the first builder's job = %q, want done %v", q.result(1), c.first)
				}
				if !strings.Contains(q.result(3), "agent-job:three") {
					t.Errorf("a label for no builder ended as %q", q.result(3))
				}
			})
		})
	}
}

// The log says each trouble once, until it changes or is over.
func TestServeLogsTroubleOnce(t *testing.T) {
	var lines []string
	s := &Service{Log: func(line string) { lines = append(lines, line) }}
	for _, err := range []error{errors.New("a"), errors.New("a"), errors.New("b"), errors.New("b"), nil, errors.New("b")} {
		s.trouble("o/r", "o/r takes no jobs now", err)
	}
	s.trouble("other", "it waits", errors.New("b"))
	if want := []string{"o/r takes no jobs now: a", "o/r takes no jobs now: b", "o/r takes no jobs now: b", "it waits: b"}; !slices.Equal(lines, want) {
		t.Errorf("log = %q", lines)
	}
}

func TestServeTakesNothing(t *testing.T) {
	cases := map[string]func(*host, *fakeQueue){
		"paused":         func(_ *host, q *fakeQueue) { q.paused = true },
		"GitHub is away": func(_ *host, q *fakeQueue) { q.down = errors.New("no connection") },
		"a full disk":    func(h *host, _ *fakeQueue) { h.FreeGB = func() (int, error) { return 19, nil } },
		"wrong settings": func(h *host, _ *fakeQueue) {
			h.Rules = func(context.Context, string) (Rules, error) { return Rules{}, errors.New("unknown field") }
		},
		"builder not installed": func(h *host, _ *fakeQueue) { h.Builders = nil },
	}
	for name, prepare := range cases {
		t.Run(name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				q := newQueue(labelled(1, "agent-job"))
				h := newHost(t, q, "a-1")
				prepare(h, q)
				h.run(t)
				after(time.Hour)
				h.stop()
				if len(q.taken) != 0 || len(h.builder.started()) != 0 {
					t.Errorf("taken %v", q.taken)
				}
			})
		})
	}
}

// The service stops in the middle of a run and starts again.
func TestServeRestarts(t *testing.T) {
	for stops, want := range map[int]string{1: "ready", 2: "interrupted twice"} {
		t.Run(fmt.Sprintf("%d stops", stops), func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				q := newQueue(labelled(1, "agent-job"))
				h := newHost(t, q, "a-1")
				h.run(t)
				for range stops {
					after(5 * time.Minute)
					h.stop()
					h.run(t)
				}
				after(time.Hour)
				h.stop()
				if !strings.Contains(q.result(1), want) || len(q.taken) != 1 {
					t.Errorf("result = %q, want %q; taken %v", q.result(1), want, q.taken)
				}
			})
		})
	}
}

// GitHub goes away at the end of a job. The worker waits for it instead of
// taking more work, and the result is written once.
func TestServeGitHubAwayAtTheEnd(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"), labelled(2, "agent-job"))
		h := newHost(t, q, "a-1")
		h.run(t)
		defer func() { h.stop() }()
		set := func(err error) { q.mu.Lock(); q.down = err; q.mu.Unlock() }
		after(5 * time.Minute)
		set(errors.New("no connection"))
		after(time.Hour)
		if len(q.results) != 0 || len(q.taken) != 1 {
			t.Fatalf("results %v, taken %v", q.results, q.taken)
		}
		set(nil)
		after(time.Hour)
		if q.result(1) != "ready" || q.result(2) != "ready" {
			t.Errorf("results = %v", q.results)
		}
	})
}

// The same when origin is away and GitHub is not: the worker must not take the
// whole list and get stuck with each job.
func TestServeOriginAway(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"), labelled(2, "agent-job"), labelled(3, "agent-job"))
		h := newHost(t, q, "a-1")
		h.Tree = func(string, *Job) Tree { return &fakeTree{open: ErrUnreachable} }
		h.run(t)
		after(time.Hour)
		h.stop()
		if len(q.taken) != 1 || len(q.results) != 0 {
			t.Errorf("taken %v, results %v; want one job waiting", q.taken, q.results)
		}
	})
}

// A host set up again with fewer workers still ends the jobs of the others.
func TestServeFewerWorkers(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"), labelled(2, "agent-job"))
		h := newHost(t, q, "a-1", "a-2")
		h.run(t)
		after(5 * time.Minute)
		h.stop()
		h.Workers = []string{"a-1"}
		h.run(t)
		after(time.Hour)
		h.stop()
		if q.result(1) != "ready" || q.result(2) != "ready" || len(q.taken) != 2 {
			t.Errorf("results = %v, taken %v", q.results, q.taken)
		}
	})
}

// A claim that was cut off belongs to its worker, although the issue still
// looks free in the list.
func TestServeLeavesACutOffClaim(t *testing.T) {
	q := newQueue(labelled(1, "agent-job"))
	h := newHost(t, q, "a-1", "a-2")
	h.busy, h.later = map[string]bool{}, map[string]time.Time{}
	jobs, _ := h.waiting(t.Context())
	c := jobs[0]
	q.down = errors.New("no connection")
	h.start(t.Context(), "a-1", c, false)
	q.down = nil
	if h.start(t.Context(), "a-2", c, false) || len(q.taken) != 0 {
		t.Error("a second worker of the host took it over")
	}
	if j, err := loadJob(h.folder("o/r", 1)); err != nil || j.Worker != "a-1" || j.Stage != stageTake || j.Waiting != "no connection" {
		t.Errorf("folder = %+v, %v; want the first worker's claim", j, err)
	}
}

// A stop during a run loses no chat, and one that could not be archived gets
// another try with the next job.
func TestServeArchivesChatsAfterARestart(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"))
		h := newHost(t, q, "a-1")
		h.run(t)
		after(5 * time.Minute)
		h.stop()
		if got := h.builder.put(); len(got) != 0 {
			t.Errorf("archived during the job: %q", got)
		}
		h.builder.mu.Lock()
		h.builder.stay = true
		h.builder.mu.Unlock()
		h.run(t)
		after(time.Hour)
		if q.result(1) != "ready" {
			t.Fatalf("result = %q; a chat that stays held the job", q.result(1))
		}
		h.builder.mu.Lock()
		h.builder.stay = false
		h.builder.mu.Unlock()
		q.mu.Lock()
		q.claims[1], q.results[1] = "", ""
		q.issues[0].Labels = []string{"agent-job"}
		q.mu.Unlock()
		after(time.Hour)
		h.stop()
		want := []string{"o/r #1, step 1 (1)", "o/r #1, step 1 (2)", "o/r #1, step 1 (3)"}
		if got := h.builder.put(); !slices.Equal(got, want) {
			t.Errorf("archived %q, want %q", got, want)
		}
	})
}

// A second job on an issue takes over the chats that the first could not
// archive, also when the service is cut off while it clears the folder.
func TestStartCutOffKeepsTheChats(t *testing.T) {
	q := newQueue(labelled(1, "agent-job"))
	h := newHost(t, q, "a-1")
	h.busy, h.later = map[string]bool{}, map[string]time.Time{} // as Run does
	dir := h.folder("o/r", 1)
	stuck := filepath.Join(dir, "stuck")
	if err := os.MkdirAll(stuck, 0o700); err != nil {
		t.Fatal(err)
	}
	plant(t, filepath.Join(stuck, "file"), "x")
	if err := (&Job{Repo: "o/r", Number: 1, Stage: stageDone, Chats: []string{"chat-1"}}).save(dir); err != nil {
		t.Fatal(err)
	}
	rules, err := h.Rules(t.Context(), "o/r")
	if err != nil {
		t.Fatal(err)
	}
	again := candidate{repo: "o/r", issue: labelled(1, "agent-job"), rules: rules}
	if err := os.Chmod(stuck, 0o500); err != nil { //nolint:gosec // Nobody can clear this folder now.
		t.Fatal(err)
	}
	h.start(t.Context(), "a-1", again, false)
	if err := os.Chmod(stuck, 0o700); err != nil { //nolint:gosec // The test's own folder.
		t.Error(err)
	}
	for _, when := range []string{"after the cut", "in the new job"} {
		j, err := loadJob(dir)
		if err != nil || !slices.Equal(j.Chats, []string{"chat-1"}) {
			t.Fatalf("%s: job = %+v, %v", when, j, err)
		}
		if when == "in the new job" && j.Stage == stageDone {
			t.Error("the new job did not start")
		}
		h.start(t.Context(), "a-1", again, false)
	}
	there(t, stuck, false)
}

// What an earlier job on the issue left is still named after a new one lost its
// claim to another host, was refused, or never got a worktree.
func TestStartKeepsWhatAnEarlierJobLeft(t *testing.T) {
	for name, c := range map[string]struct {
		change func(q *fakeQueue, h *host, i *Issue)
		ready  bool // the record of the earlier job is back
	}{
		"another host has it": {func(q *fakeQueue, _ *host, _ *Issue) { q.claims[1] = "b-1" }, true},
		"refused":             {func(q *fakeQueue, _ *host, _ *Issue) { q.distrust[1] = "the text changed" }, false},
		"no such builder":     {func(_ *fakeQueue, _ *host, i *Issue) { i.Labels = append(i.Labels, labels.builder("two")) }, false},
		"no worktree": {func(_ *fakeQueue, h *host, _ *Issue) {
			h.Tree = func(string, *Job) Tree { return &fakeTree{open: errTest} }
		}, false},
	} {
		for _, leaves := range []string{"chat", "worktree", "nothing"} {
			t.Run(name+", "+leaves, func(t *testing.T) {
				again := labelled(1, "agent-job")
				q := newQueue(again)
				h := newHost(t, q, "a-1")
				h.busy, h.later = map[string]bool{}, map[string]time.Time{} // as Run does
				c.change(q, h, q.issues[0])
				again = *q.issues[0]
				h.builder.stay = true
				dir, worktree := h.folder("o/r", 1), filepath.Join(t.TempDir(), "worktree")
				old := &Job{Repo: "o/r", Number: 1, Stage: stageDone, Ready: true, Request: "old", Builder: BuilderSettings{Harness: "one"}, Place: Place{Dir: worktree}}
				if leaves == "chat" {
					old.Chats = []string{"chat-1"}
				}
				if leaves == "worktree" {
					plant(t, filepath.Join(worktree, "file"), "x")
				}
				if err := errors.Join(os.Mkdir(dir, 0o700), old.save(dir)); err != nil {
					t.Fatal(err)
				}
				rules, err := h.Rules(t.Context(), "o/r")
				if err != nil {
					t.Fatal(err)
				}
				h.start(t.Context(), "a-1", candidate{repo: "o/r", issue: again, rules: rules}, false)
				for range 5 {
					if j, err := loadJob(dir); err == nil && j.Stage != stageDone {
						h.advance(t.Context(), dir, 0, func(*Job) bool { return true })
					}
				}

				q.closed = []int{1}
				h.tidy(t.Context())
				there(t, dir, leaves != "nothing")
				if leaves != "nothing" {
					if j, err := loadJob(dir); err != nil || j.Stage != stageDone || j.Ready != c.ready {
						t.Errorf("record = %+v, %v", j, err)
					}
				}
				h.builder.stay = false
				if err := os.RemoveAll(worktree); err != nil {
					t.Fatal(err)
				}
				h.tidy(t.Context())
				there(t, dir, false)
				if got := h.builder.put(); (leaves == "chat") != slices.Equal(got, []string{"chat-1"}) {
					t.Errorf("archived %q", got)
				}
			})
		}
	}
}
