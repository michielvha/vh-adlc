package jobs

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"strings"
	"testing"
	"time"
)

// fakeTree stands in for a worktree: it counts what was committed.
type fakeTree struct {
	dirty      bool
	commits    []string
	opened     int
	closed     bool
	delivered  int
	open       error
	commit     error
	deliver    error
	left       string // what Close says about a worktree that stays
	closeError error
}

func (f *fakeTree) Open(context.Context) (Place, bool, error) {
	f.opened++
	return Place{Dir: "/work", Copy: "/copy", Cache: "/cache"}, len(f.commits) == 0, f.open
}

func (f *fakeTree) Commit(_ context.Context, message string) (string, error) {
	if f.commit != nil {
		return "", f.commit
	}
	if f.dirty {
		f.commits, f.dirty = append(f.commits, message), false
	}
	return f.head(), nil
}
func (f *fakeTree) head() string { return fmt.Sprintf("commit-%d", len(f.commits)) }

func (f *fakeTree) Dirty(context.Context) (bool, error)    { return f.dirty, nil }
func (f *fakeTree) Changed(context.Context) (bool, error)  { return len(f.commits) > 0, nil }
func (f *fakeTree) Export(context.Context) (string, error) { return "/export", nil }

func (f *fakeTree) Deliver(context.Context) (Delivery, error) {
	f.delivered++
	return Delivery{Branch: "job/7", Commit: f.head()}, f.deliver
}

func (f *fakeTree) Close(context.Context) (string, error) {
	f.closed = true
	return f.left, f.closeError
}

// fakeBuilder plays one script entry per run and one exit code per command.
type fakeBuilder struct {
	tree      *fakeTree
	runs      []func() (string, error)
	briefs    []Brief
	commands  []Command
	command   func(n int, line string) (Result, error)
	allowance func() (Allowance, error)
	archived  []string
	stay      func() []string // the chats that cannot be archived
}

func (f *fakeBuilder) Archive(_ context.Context, chats []string) []string {
	f.archived = append(f.archived, chats...)
	if f.stay == nil {
		return nil
	}
	return f.stay()
}

func (f *fakeBuilder) Probe(context.Context) error { return nil }

func (f *fakeBuilder) Allowance(context.Context) (Allowance, error) {
	if f.allowance == nil {
		return Allowance{Windows: []Window{{Length: week, Used: 10}}}, nil
	}
	return f.allowance()
}

func (f *fakeBuilder) Run(_ context.Context, b Brief) (Answer, error) {
	f.briefs = append(f.briefs, b)
	if len(f.briefs) > len(f.runs) {
		return Answer{}, errors.New("more runs than the test expects")
	}
	b.Opened(fmt.Sprintf("chat-%d", len(f.briefs)))
	text, err := f.runs[len(f.briefs)-1]()
	return Answer{Text: text, Model: "model-b"}, err
}

func (f *fakeBuilder) Command(_ context.Context, c Command) (Result, error) {
	f.commands = append(f.commands, c)
	if f.command == nil {
		return Result{}, nil
	}
	return f.command(len(f.commands), c.Line)
}

// says is a run that changes a file and gives an answer.
func (f *fakeBuilder) says(answer string) func() (string, error) {
	return func() (string, error) {
		f.tree.dirty = true
		return fmt.Sprintf(`{"answer":%q,"commit":"feat: a change","report":"report %d"}`, answer, len(f.briefs)), nil
	}
}

// only answers without changing anything.
func only(answer string) func() (string, error) {
	return func() (string, error) { return `{"answer":"` + answer + `","commit":"","report":"evidence"}`, nil }
}

type fakeReviewer struct {
	briefs  []ReviewBrief
	results [][]Finding // the last one repeats
	err     error
}

func (f *fakeReviewer) Review(_ context.Context, b ReviewBrief) (Reviewed, error) {
	f.briefs = append(f.briefs, b)
	if f.err != nil {
		return Reviewed{}, f.err
	}
	n := min(len(f.briefs), len(f.results))
	if n == 0 {
		return Reviewed{Model: "model-r"}, nil
	}
	return Reviewed{Findings: f.results[n-1], Model: "model-r"}, nil
}

type jobTest struct {
	*runner
	tree     *fakeTree
	builder  *fakeBuilder
	reviewer *fakeReviewer
	finished []string // the reports, at most one
}

func newJobTest(t *testing.T) *jobTest {
	t.Helper()
	jt := &jobTest{tree: &fakeTree{}, reviewer: &fakeReviewer{}}
	jt.builder = &fakeBuilder{tree: jt.tree}
	jt.runner = &runner{
		dir: t.TempDir(), tree: jt.tree, builder: jt.builder, reviewer: jt.reviewer,
		finish: func(_ context.Context, _ *Job, report string) error {
			jt.finished = append(jt.finished, report)
			return nil
		},
		job: &Job{
			Repo: "o/r", Number: 7, Request: first, Worker: "a-1", Title: "a title", Body: "the task", Stage: stageSetup, Base: "base-1",
			Instructions: "house rules", ReviewInstructions: "review rules", Builder: BuilderSettings{Harness: "h", Model: "m", ReasoningEffort: "high"},
			Settings: Settings{TimeLimitMinutes: 5, MaxSteps: 3, Setup: []string{"prepare"}, Checks: []string{"check"}, Env: map[string]string{"DB": "db_{worker}"}},
		},
	}
	return jt
}

// play runs the job to its end; more steps than any job needs is a failure.
func (jt *jobTest) play(t *testing.T) *Job {
	t.Helper()
	for range 40 {
		if jt.job.Stage == stageDone {
			return jt.job
		}
		if err := jt.step(t.Context()); err != nil {
			t.Fatalf("stage %s: %v", jt.job.Stage, err)
		}
	}
	t.Fatalf("the job never ended; it is at %s", jt.job.Stage)
	return nil
}

func TestJob(t *testing.T) {
	jt := newJobTest(t)
	jt.builder.runs = []func() (string, error){jt.builder.says("done")}
	j := jt.play(t)
	if !j.Ready || j.Reason != "" || jt.tree.delivered != 1 || !jt.tree.closed || len(jt.finished) != 1 {
		t.Fatalf("job = %+v, tree %+v", j, jt.tree)
	}
	b := jt.builder.briefs[0]
	if b.Dir != "/work" || b.Copy != "/copy" || b.Cache != "/cache" || b.Network || b.Title != "o/r #7, step 1" || b.Model != "m" || b.Effort != "high" || b.Limit != 5*time.Minute || b.Env["DB"] != "db_1" {
		t.Errorf("brief = %+v", b)
	}
	for _, want := range []string{"a title", "the task", "house rules", "--merge-base base-1"} {
		if !strings.Contains(b.Prompt, want) {
			t.Errorf("the run was not told %q", want)
		}
	}
	setup, check := jt.builder.commands[0], jt.builder.commands[1]
	if setup.Line != "prepare" || !setup.Network || check.Line != "check" || check.Network {
		t.Errorf("setup %+v, check %+v; only setup may use the network", setup, check)
	}
	r := jt.reviewer.briefs[0]
	if r.Dir != "/export" || r.Limit != 5*time.Minute {
		t.Errorf("review = %+v", r)
	}
	for _, want := range []string{"a title", "the task", "review rules", "report 1", "check"} {
		if !strings.Contains(r.Prompt, want) {
			t.Errorf("the review was not told %q", want)
		}
	}
	for _, want := range []string{"a-1", "job/7", "commit-1", "check", "model-r", "report 1"} {
		if !strings.Contains(jt.finished[0], want) {
			t.Errorf("the comment does not hold %q:\n%s", want, jt.finished[0])
		}
	}
}

func TestJobOnAnOldBranchHasNoNetworkInSetup(t *testing.T) {
	jt := newJobTest(t)
	jt.tree.commits = []string{"from an earlier attempt"}
	jt.builder.runs = []func() (string, error){jt.builder.says("done")}
	jt.play(t)
	if jt.builder.commands[0].Network {
		t.Error("setup used the network on a branch with a job's changes")
	}
}

func TestJobInSteps(t *testing.T) {
	jt := newJobTest(t)
	b := jt.builder
	b.runs = []func() (string, error){b.says("continue"), b.says("continue"), b.says("done")}
	if j := jt.play(t); !j.Ready || len(jt.tree.commits) != 3 || len(jt.reviewer.briefs) != 1 {
		t.Errorf("ready %v, commits %q, reviews %d", j.Ready, jt.tree.commits, len(jt.reviewer.briefs))
	}
	last := b.briefs[2].Prompt
	if !strings.Contains(last, "the task") || !strings.Contains(last, "report 1") || !strings.Contains(last, "report 2") {
		t.Errorf("the third run was told\n%s", last)
	}
}

func TestJobEndsWithAPerson(t *testing.T) {
	fails := func(err error) func(*jobTest) {
		return func(jt *jobTest) {
			jt.builder.runs = []func() (string, error){func() (string, error) { jt.tree.dirty = true; return "", err }}
		}
	}
	cases := map[string]struct {
		prepare func(*jobTest)
		want    string
		runs    int
	}{
		"cannot":     {func(jt *jobTest) { jt.builder.runs = []func() (string, error){only("cannot")} }, "cannot", 1},
		"run fails":  {fails(errors.New("it broke")), "it broke", 1},
		"time limit": {fails(fmt.Errorf("waiting: %w", ErrTimeLimit)), "time limit", 1},
		"no answer": {func(jt *jobTest) {
			jt.builder.runs = []func() (string, error){func() (string, error) { return "hello", nil }}
		}, "answer", 1},
		"other answer": {func(jt *jobTest) { jt.builder.runs = []func() (string, error){only("maybe")} }, "maybe", 1},
		"no change":    {func(jt *jobTest) { jt.builder.runs = []func() (string, error){only("done")} }, "changed nothing", 1},
		"fix undoes everything": {func(jt *jobTest) {
			undo := func() (string, error) { jt.tree.commits = nil; return only("done")() }
			jt.builder.runs = []func() (string, error){jt.builder.says("done"), undo}
			jt.reviewer.results = [][]Finding{{{Where: "x", Problem: "y"}}, nil}
		}, "changed nothing", 2},
		"steps run out": {func(jt *jobTest) {
			c := jt.builder.says("continue")
			jt.builder.runs = []func() (string, error){c, c, c, c}
		}, "3 steps", 3},
		"setup fails": {func(jt *jobTest) {
			jt.builder.command = func(int, string) (Result, error) { return Result{Code: 3, Output: "no such tool"}, nil }
		}, "no such tool", 0},
		"check without its program": {func(jt *jobTest) {
			jt.builder.runs = []func() (string, error){jt.builder.says("done")}
			jt.builder.command = func(_ int, line string) (Result, error) {
				if line == jt.job.Settings.Checks[0] {
					return Result{Code: 127, Output: "go: not found"}, nil
				}
				return Result{}, nil
			}
		}, "cannot run on this host", 1},
		"check that cannot start": {func(jt *jobTest) {
			jt.builder.runs = []func() (string, error){jt.builder.says("done")}
			jt.builder.command = func(_ int, line string) (Result, error) {
				if line == jt.job.Settings.Checks[0] {
					return Result{}, errors.New("no unit")
				}
				return Result{}, nil
			}
		}, "no unit", 1},
		"worktree fails": {func(jt *jobTest) { jt.tree.open = errors.New("disk error") }, "disk error", 0},
		"commit fails": {func(jt *jobTest) {
			jt.builder.runs = []func() (string, error){jt.builder.says("done")}
			jt.tree.commit = errors.New("index is locked")
		}, "index is locked", 1},
		"delivery refused": {func(jt *jobTest) {
			jt.builder.runs = []func() (string, error){jt.builder.says("done")}
			jt.tree.deliver = errors.New("the branch job/7 is somebody else's")
		}, "somebody else's", 1},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			jt := newJobTest(t)
			c.prepare(jt)
			j := jt.play(t)
			if j.Ready || !strings.Contains(j.Reason, c.want) || len(jt.finished) != 1 || !strings.Contains(jt.finished[0], c.want) {
				t.Errorf("ready %v, reason %q, comments %q; want %q", j.Ready, j.Reason, jt.finished, c.want)
			}
			if len(jt.builder.briefs) != c.runs {
				t.Errorf("%d runs, want %d", len(jt.builder.briefs), c.runs)
			}
			if jt.tree.dirty && jt.tree.commit == nil {
				t.Error("unfinished work was not committed")
			}
		})
	}
}

func TestUnfinishedWorkSaysSo(t *testing.T) {
	jt := newJobTest(t)
	jt.builder.runs = []func() (string, error){func() (string, error) { jt.tree.dirty = true; return "", errors.New("it broke") }}
	jt.tree.left = "/work"
	jt.play(t)
	if len(jt.tree.commits) != 1 || !strings.HasPrefix(jt.tree.commits[0], "Unfinished: ") {
		t.Errorf("commits = %q", jt.tree.commits)
	}
	if !strings.Contains(jt.finished[0], "/work") {
		t.Errorf("the comment does not say where the worktree is:\n%s", jt.finished[0])
	}
}

func TestJobReviews(t *testing.T) {
	found := []Finding{{Where: "main.go", Problem: "it leaks"}}
	pass, fail := Result{}, Result{Code: 1, Output: "one test failed"}
	cases := map[string]struct {
		reviews [][]Finding
		checks  []Result // the last one repeats
		ready   bool
		runs    int
	}{
		"a finding once":        {[][]Finding{found, nil}, []Result{pass}, true, 2},
		"a finding twice":       {[][]Finding{found, found, nil}, []Result{pass}, true, 3},
		"a finding three times": {[][]Finding{found, found, found, nil}, []Result{pass}, false, 3},
		"a check once":          {nil, []Result{fail, pass}, true, 2},
		"a check always":        {nil, []Result{fail}, false, 3},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			jt := newJobTest(t)
			b := jt.builder
			b.runs = []func() (string, error){b.says("done"), only("done"), b.says("done"), b.says("done")}
			jt.reviewer.results = c.reviews
			checks := 0
			b.command = func(_ int, line string) (Result, error) {
				if line != "check" {
					return Result{}, nil
				}
				checks++
				return c.checks[min(checks, len(c.checks))-1], nil
			}
			j := jt.play(t)
			if j.Ready != c.ready || len(b.briefs) != c.runs || len(jt.reviewer.briefs) != c.runs || checks != c.runs {
				t.Errorf("ready %v, %d runs, %d reviews, %d checks; want %v and %d of each", j.Ready, len(b.briefs), len(jt.reviewer.briefs), checks, c.ready, c.runs)
			}
			want := "it leaks"
			if c.reviews == nil {
				want = "one test failed"
			}
			if !strings.Contains(b.briefs[1].Prompt, want) || !strings.Contains(b.briefs[1].Prompt, "the task") || !strings.Contains(b.briefs[1].Prompt, "--merge-base base-1") {
				t.Errorf("the fix run was told\n%s", b.briefs[1].Prompt)
			}
			if !strings.Contains(jt.reviewer.briefs[1].Prompt, "evidence") {
				t.Error("the second review did not get the answer of the fix run")
			}
			if !c.ready && !strings.Contains(jt.finished[0], want) {
				t.Errorf("the comment does not say what is left:\n%s", jt.finished[0])
			}
		})
	}
}

// A check that repairs a file passes on files that are not in the commit.
func TestCheckThatChangesFiles(t *testing.T) {
	jt := newJobTest(t)
	b := jt.builder
	b.runs = []func() (string, error){b.says("done"), only("done")}
	checks := 0
	b.command = func(_ int, line string) (Result, error) {
		if line == "check" {
			if checks++; checks == 1 {
				jt.tree.dirty = true
			}
		}
		return Result{}, nil
	}
	if j := jt.play(t); !j.Ready || checks != 2 || len(jt.tree.commits) != 2 {
		t.Errorf("ready %v after %d checks and commits %q; want the repair committed and checked again", j.Ready, checks, jt.tree.commits)
	}
}

// A run that used its whole time is not repeated, also when the allowance
// happens to be used up as well.
func TestTimeLimitAtTheAllowance(t *testing.T) {
	jt := newJobTest(t)
	jt.builder.runs = []func() (string, error){func() (string, error) { return "", ErrTimeLimit }}
	jt.builder.allowance = func() (Allowance, error) { return Allowance{Windows: []Window{{Length: week, Used: 100}}}, nil }
	if j := jt.play(t); !strings.Contains(j.Reason, "time limit") {
		t.Errorf("reason = %q", j.Reason)
	}
}

func TestCheckTimeLimit(t *testing.T) {
	jt := newJobTest(t)
	jt.job.Settings.Checks = []string{"check", "later"}
	b := jt.builder
	b.runs = []func() (string, error){b.says("done"), b.says("done")}
	slow := true
	b.command = func(_ int, line string) (Result, error) {
		if line == "check" && slow {
			slow = false
			return Result{Output: "still at it"}, ErrTimeLimit
		}
		return Result{}, nil
	}
	j := jt.play(t)
	if !j.Ready || !strings.Contains(b.briefs[1].Prompt, "time limit") || !strings.Contains(b.briefs[1].Prompt, "still at it") {
		t.Errorf("ready %v; the fix run was told\n%s", j.Ready, b.briefs[1].Prompt)
	}
}

// Nothing here says anything about the work, so the job stays where it is.
func TestJobWaits(t *testing.T) {
	full := func() (Allowance, error) { return Allowance{Windows: []Window{{Length: week, Used: 100}}}, nil }
	broke := func() (string, error) { return "", errors.New("it broke") }
	cases := map[string]struct {
		prepare func(*jobTest)
		repair  func(*jobTest)
		stage   stage
	}{
		"allowance used up": {
			func(jt *jobTest) {
				jt.builder.runs = []func() (string, error){func() (string, error) { return "", ErrAllowance }, jt.builder.says("done")}
			},
			func(*jobTest) {}, stageBuild,
		},
		"failed at the limit": {
			func(jt *jobTest) {
				jt.builder.runs, jt.builder.allowance = []func() (string, error){broke, jt.builder.says("done")}, full
			},
			func(jt *jobTest) { jt.builder.allowance = nil }, stageBuild,
		},
		"failed and no answer about the allowance": {
			func(jt *jobTest) {
				jt.builder.runs = []func() (string, error){broke, jt.builder.says("done")}
				jt.builder.allowance = func() (Allowance, error) { return Allowance{}, errors.New("no connection") }
			},
			func(jt *jobTest) { jt.builder.allowance = nil }, stageBuild,
		},
		"origin away": {
			func(jt *jobTest) { jt.tree.open = fmt.Errorf("fetching: %w", ErrUnreachable) },
			func(jt *jobTest) { jt.tree.open = nil }, stageSetup,
		},
		"origin away at the end": {
			func(jt *jobTest) { jt.tree.deliver = fmt.Errorf("pushing: %w", ErrUnreachable) },
			func(jt *jobTest) { jt.tree.deliver = nil }, stageDeliver,
		},
		"reviewer fails": {
			func(jt *jobTest) { jt.reviewer.err = errors.New("no allowance") },
			func(jt *jobTest) { jt.reviewer.err = nil }, stageReview,
		},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			jt := newJobTest(t)
			jt.builder.runs = []func() (string, error){jt.builder.says("done")}
			c.prepare(jt)
			var err error
			for range 10 {
				if err = jt.step(t.Context()); err != nil {
					break
				}
			}
			if err == nil || jt.job.Stage != c.stage || len(jt.finished) != 0 {
				t.Fatalf("error %v at %s, comments %q; want a wait at %s", err, jt.job.Stage, jt.finished, c.stage)
			}
			// Waiting is no interruption, however often it happens.
			for range 3 {
				if c.stage != stageBuild {
					if err := jt.step(t.Context()); err == nil {
						t.Fatal("the job went on")
					}
				}
			}
			c.repair(jt)
			if j := jt.play(t); !j.Ready {
				t.Errorf("reason = %q", j.Reason)
			}
		})
	}
}

// A failure is a failure for a builder that has no allowance to tell of.
func TestFailureWithoutAnAllowance(t *testing.T) {
	jt := newJobTest(t)
	jt.builder.runs = []func() (string, error){func() (string, error) { return "", errors.New("it broke") }}
	jt.builder.allowance = func() (Allowance, error) { return Allowance{}, ErrNoAllowance }
	if j := jt.play(t); !strings.Contains(j.Reason, "it broke") {
		t.Errorf("reason = %q", j.Reason)
	}
}

// The service can stop at any moment. The next one reads the folder and goes
// on; the second interruption in one step is for a person.
func TestJobInterrupted(t *testing.T) {
	jt := newJobTest(t)
	b := jt.builder
	ctx, cancel := context.WithCancel(t.Context())
	stopped := func() (string, error) { jt.tree.dirty = true; cancel(); return "", errors.New("the app-server ended") }
	restart := func() {
		t.Helper()
		j, err := loadJob(jt.dir)
		if err != nil {
			t.Fatal(err)
		}
		jt.job = j
		ctx, cancel = context.WithCancel(t.Context())
	}
	until := func() {
		t.Helper()
		for range 10 {
			if err := jt.step(ctx); err != nil {
				if !errors.Is(err, context.Canceled) {
					t.Fatalf("error = %v, want the stop", err)
				}
				return
			}
		}
		t.Fatal("no stop")
	}
	b.runs = []func() (string, error){b.says("continue"), stopped, b.says("continue"), stopped, stopped}
	until()
	restart()
	until() // step 2 ends, and step 3 is interrupted for the first time
	if jt.job.Steps != 2 || len(jt.finished) != 0 {
		t.Fatalf("steps = %d, comments %q", jt.job.Steps, jt.finished)
	}
	restart()
	until()
	restart()
	j := jt.play(t)
	if j.Ready || !strings.Contains(j.Reason, "interrupted twice") || len(b.briefs) != 5 {
		t.Errorf("reason %q after %d runs", j.Reason, len(b.briefs))
	}
	cancel()
}

func TestJobFolder(t *testing.T) {
	jt := newJobTest(t)
	jt.builder.runs = []func() (string, error){jt.builder.says("done")}
	for jt.job.Stage != stageReview {
		if err := jt.step(t.Context()); err != nil {
			t.Fatal(err)
		}
	}
	got, err := loadJob(jt.dir)
	if err != nil || !reflect.DeepEqual(got, jt.job) {
		t.Errorf("read back %+v, %v; want %+v", got, err, jt.job)
	}
	files, _ := filepath.Glob(filepath.Join(jt.dir, "*"))
	var names []string
	for _, f := range files {
		names = append(names, filepath.Base(f))
		if i, err := os.Stat(f); err != nil || i.Mode().Perm() != 0o600 {
			t.Errorf("%s has mode %v, %v", f, i.Mode(), err)
		}
	}
	for _, want := range []string{"job.json", "1-build-prompt.txt", "1-build-answer.txt"} {
		if !slices.Contains(names, want) {
			t.Errorf("files = %v, want %s", names, want)
		}
	}
}

// A reviewer that is away costs nothing; one that ends without a verdict each
// time would use up its allowance for ever.
func TestJobReviewWithoutAVerdict(t *testing.T) {
	for err, stops := range map[error]bool{ErrNoVerdict: true, ErrOtherModel: true, ErrTimeLimit: true, errTest: false} {
		jt := newJobTest(t)
		jt.job.Stage, jt.job.Dir = stageReview, "/work"
		jt.reviewer.err = fmt.Errorf("a reason: %w", err)
		for range 5 {
			if jt.job.Stage != stageReview {
				break
			}
			_ = jt.step(t.Context())
		}
		if stops && (jt.job.Stage != stageDeliver || len(jt.reviewer.briefs) != maxUnusable || !strings.Contains(jt.job.Reason, "a reason")) || !stops && len(jt.reviewer.briefs) != 5 {
			t.Errorf("%v: stage %s after %d reviews, %q", err, jt.job.Stage, len(jt.reviewer.briefs), jt.job.Reason)
		}
	}
}

// The chats of all runs are put away with the worktree, whatever the end was,
// and not before.
func TestJobArchivesItsChats(t *testing.T) {
	jt := newJobTest(t)
	fails := func() (string, error) { return "", errors.New("it broke") }
	jt.builder.runs = []func() (string, error){jt.builder.says("continue"), fails}
	for jt.job.Stage != stageDeliver {
		if err := jt.step(t.Context()); err != nil {
			t.Fatal(err)
		}
	}
	saved, err := loadJob(jt.dir)
	if want := []string{"chat-1", "chat-2"}; err != nil || !slices.Equal(saved.Chats, want) || len(jt.builder.archived) != 0 {
		t.Fatalf("before the end: chats %q, %v, archived %q", saved.Chats, err, jt.builder.archived)
	}
	jt.builder.stay = func() []string { return []string{"chat-2"} }
	if j := jt.play(t); len(jt.builder.archived) != 2 || !jt.tree.closed || !slices.Equal(j.Chats, []string{"chat-2"}) || strings.Contains(jt.finished[0], "chat") {
		t.Errorf("archived %q, left %q, comment %s", jt.builder.archived, j.Chats, jt.finished[0])
	}
}
