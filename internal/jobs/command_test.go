package jobs

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// plainHost runs programs without a unit. Whether a detached child outlives its
// program is up to leaves.
type plainHost struct {
	leaves    bool
	installed []Daemon
	removed   int
	stopped   int
}

func (h *plainHost) Command(ctx context.Context, p Program) (*exec.Cmd, error) {
	script := `"$0" "$@"; code=$?; touch gone; exit $code`
	if h.leaves {
		script = `exec "$0" "$@"`
	}
	args := slices.Clone(p.Args)
	if !h.leaves {
		// The child of the proof looks for this file instead of being ended.
		for i := range args {
			args[i] = strings.ReplaceAll(args[i], "while [ $n -lt 200 ]", "while [ ! -e gone ] && [ $n -lt 200 ]")
		}
	}
	cmd := exec.CommandContext(ctx, "/bin/sh", append([]string{"-c", script, p.Path}, args...)...)
	cmd.Dir = p.Dir
	return cmd, nil
}

func (h *plainHost) Closed(context.Context, Program, Login) (*exec.Cmd, error) {
	return nil, errors.New("not in this test")
}
func (h *plainHost) Stop(context.Context) error { h.stopped++; return nil }
func (h *plainHost) Install(_ context.Context, d Daemon) error {
	h.installed = append(h.installed, d)
	return nil
}
func (h *plainHost) Start(context.Context) error  { return nil }
func (h *plainHost) Remove(context.Context) error { h.removed++; return nil }

// writingBuilder does the job by writing a file.
type writingBuilder struct {
	slowBuilder
	probe error
	mu    sync.Mutex
	boxes []Box
	// step, when set, does the run with this number and gives its answer.
	step func(n int, r Brief) (string, error)
}

func (b *writingBuilder) Probe(context.Context) error { return b.probe }

func (b *writingBuilder) Run(_ context.Context, r Brief) (Answer, error) {
	b.mu.Lock()
	defer b.mu.Unlock()
	b.boxes = append(b.boxes, r.Box)
	if b.step != nil {
		text, err := b.step(len(b.boxes), r)
		return Answer{Text: text, Model: "model-b"}, err
	}
	return Answer{Text: `{"answer":"done","commit":"feat: result","report":"did it"}`, Model: "model-b"},
		os.WriteFile(filepath.Join(r.Dir, "result"), []byte("built\n"), 0o600)
}

func (b *writingBuilder) Command(_ context.Context, c Command) (Result, error) {
	out, err := exec.Command("/bin/sh", "-c", "cd '"+c.Dir+"' && "+c.Line).CombinedOutput()
	var ended *exec.ExitError
	if errors.As(err, &ended) {
		return Result{Code: ended.ExitCode(), Output: string(out)}, nil
	}
	return Result{Output: string(out)}, err
}

type appTest struct {
	*App
	checkout *testrepo.Repo
	remote   string
	host     *plainHost
	builder  *writingBuilder
	gh       *fakeGitHub
	hostErr  error
	setenv   func(name, value string)
	push     bool
	reviewed []string
	told     []string // what the reviewer was told
	asked    int
}

const goodSettings = "schema_version: 1\nbuilders: [{harness: codex}]\nreview: {harness: copilot, model: claude-opus-5.6}\nmin_free_gb: 0\nchecks: ['test -f result']\ninstructions: RULES.md\n"

func newAppTest(t *testing.T, settings string) *appTest {
	t.Helper()
	home := resolvedDir(t)
	remote := filepath.Join(home, "o", "r.git")
	if err := os.MkdirAll(filepath.Dir(remote), 0o700); err != nil {
		t.Fatal(err)
	}
	checkout, bare := repoFixture(t)
	if err := os.Rename(bare, remote); err != nil {
		t.Fatal(err)
	}
	checkout.Git("remote", "set-url", "origin", remote)
	checkout.Write("RULES.md", "house rules\n")
	if settings != "" {
		checkout.Write(SettingsPath, settings)
	}
	checkout.Commit("Settings")
	checkout.Git("push", "origin", "HEAD:main")
	at := &appTest{checkout: checkout, remote: remote, host: &plainHost{}, builder: &writingBuilder{}, gh: newFake(t), setenv: t.Setenv, push: true}
	t.Setenv("CODEX_HOME", "")
	t.Setenv("CLAUDE_CONFIG_DIR", "")
	t.Setenv("COPILOT_HOME", "")
	t.Setenv("XDG_CACHE_HOME", "")
	at.App = &App{
		Home: home, Version: "1.0.0", Log: func(line string) { t.Log(line) },
		NewHost: func(context.Context, string, string, string) (Host, error) { return at.host, at.hostErr },
		NewBuilder: map[string]func(Host, string, string, func(string)) (Builder, error){
			HarnessCodex: func(Host, string, string, func(string)) (Builder, error) { return at.builder, nil },
		},
		NewReviewer: func(Host, string, Review) (Reviewer, error) {
			return reviewFunc(func(_ context.Context, b ReviewBrief) (Reviewed, error) {
				diff, err := os.ReadFile(filepath.Join(b.Dir, "change.diff"))
				at.reviewed, at.told = append(at.reviewed, string(diff)), append(at.told, b.Prompt)
				return Reviewed{Model: "claude-x"}, err
			}), nil
		},
		NewGitHub: func(repo string, l Labels) *GitHub {
			return &GitHub{Repo: repo, Labels: l, run: func(ctx context.Context, stdin []byte, args ...string) ([]byte, error) {
				at.asked++
				if args[len(args)-1] == "repos/o/r" {
					return json.Marshal(map[string]any{"permissions": map[string]bool{"push": at.push}, "default_branch": "main"})
				}
				return at.gh.run(ctx, stdin, args...)
			}}
		},
		Binary: os.Executable,
	}
	return at
}

func (at *appTest) say(t *testing.T, args ...string) (int, string) {
	t.Helper()
	var out bytes.Buffer
	return at.Run(t.Context(), args, &out), out.String()
}

// serveOneJob runs the service until its job has ended.
func (at *appTest) serveOneJob(t *testing.T) {
	t.Helper()
	ctx, cancel := context.WithTimeout(t.Context(), 30*time.Second)
	defer cancel()
	done := make(chan struct{})
	go func() {
		defer close(done)
		defer cancel()
		for ctx.Err() == nil {
			st, err := ReadStatus(at.dir("jobs"))
			if err == nil && len(st.Jobs) == 1 && (st.Jobs[0].State == "ready" || st.Jobs[0].State == "needs_person") {
				return
			}
			time.Sleep(20 * time.Millisecond)
		}
	}()
	c, err := parseConfig([]string{"--repo", at.checkout.Dir, "--worker", "2"})
	if err != nil {
		t.Fatal(err)
	}
	if err := at.serve(ctx, c); err != nil {
		t.Fatal(err)
	}
	<-done
}

func TestAppServes(t *testing.T) {
	at := newAppTest(t, goodSettings)
	at.serveOneJob(t)
	if at.host.stopped != 1 {
		t.Errorf("the programs of an earlier service were stopped %d times", at.host.stopped)
	}
	if !at.gh.issue.Has("agent-job-ready") || len(at.gh.comments) != 2 || !strings.Contains(at.gh.comments[1].Body, "job/7") {
		t.Fatalf("labels %q, comments %+v", at.gh.issue.Labels, at.gh.comments)
	}
	if got := at.checkout.Git("show", "job/7:result"); got != "built" {
		t.Errorf("the branch in the checkout holds %q", got)
	}
	if got := at.checkout.Git("--git-dir="+at.remote, "for-each-ref", "refs/heads/job/"); got != "" {
		t.Errorf("something was pushed: %s", got)
	}
	if len(at.gh.labels) != 5 {
		t.Errorf("the labels of the repository are %v", at.gh.labels)
	}
	if len(at.reviewed) != 1 || !strings.Contains(at.reviewed[0], "+built") {
		t.Errorf("reviews got %q", at.reviewed)
	}
	b := at.builder.boxes[0]
	if b.Dir != at.dir("worktrees", "o--r-7") || b.Copy != at.dir("repos", "o--r.git") || b.Cache != at.dir("cache", "o--r-2") {
		t.Errorf("box = %+v", b)
	}
	if left, _ := os.ReadDir(at.dir("worktrees")); len(left) != 0 {
		t.Errorf("worktrees are left: %v", left)
	}
	code, out := at.say(t, "status")
	if code != 0 || !strings.Contains(out, `"state":"ready"`) || !strings.Contains(out, `"schema_version":1`) || strings.Contains(out, "first text") {
		t.Errorf("status %d: %s", code, out)
	}
}

// Each run starts in a clean tree at the commit of the one before, and what is
// delivered passes the checks in another place too.
func TestAppServesInSteps(t *testing.T) {
	const check = "test -f one && test -f two && test -f fixed"
	at := newAppTest(t, strings.Replace(goodSettings, "test -f result", check, 1))
	var starts, prompts []string
	at.builder.step = func(n int, r Brief) (string, error) {
		git := func(args ...string) string {
			out, err := exec.Command("git", append([]string{"-C", r.Dir}, args...)...).CombinedOutput()
			if err != nil {
				return err.Error()
			}
			return strings.TrimSpace(string(out))
		}
		starts = append(starts, git("log", "-1", "--format=%s")+" / "+git("ls-files", "one", "two", "fixed")+" / "+git("status", "--porcelain"))
		prompts = append(prompts, r.Prompt)
		name, answer := []string{"one", "two", "fixed"}[n-1], []string{"continue", "done", "done"}[n-1]
		return fmt.Sprintf(`{"answer":%q,"commit":"feat: %s","report":"made %s"}`, answer, name, name),
			os.WriteFile(filepath.Join(r.Dir, name), []byte(name+"\n"), 0o600)
	}
	at.serveOneJob(t)
	if want := []string{"Settings /  / ", "feat: one / one / ", "feat: two / one\ntwo / "}; !slices.Equal(starts, want) {
		t.Fatalf("the runs started at %q, want %q", starts, want)
	}
	if !strings.Contains(prompts[1], "made one") || !strings.Contains(prompts[2], "exit code 1") {
		t.Errorf("the later runs were told\n%s\n%s", prompts[1], prompts[2])
	}
	// Both reviews got the whole change.
	if len(at.reviewed) != 2 || !strings.Contains(at.reviewed[0], "+one") || !strings.Contains(at.reviewed[0], "+two") || !strings.Contains(at.reviewed[1], "+one") || !strings.Contains(at.reviewed[1], "+fixed") {
		t.Errorf("reviews got %q", at.reviewed)
	}
	if !at.gh.issue.Has("agent-job-ready") {
		t.Errorf("labels %q", at.gh.issue.Labels)
	}
	elsewhere := filepath.Join(t.TempDir(), "elsewhere")
	at.checkout.Git("worktree", "add", "--detach", elsewhere, "job/7")
	if out, err := exec.Command("/bin/sh", "-c", "cd '"+elsewhere+"' && "+check).CombinedOutput(); err != nil {
		t.Errorf("the check fails on the delivered commit: %v: %s", err, out)
	}
}

// Comments by anyone, also by a writer, stay out of every prompt.
func TestAppGivesNoCommentToAModel(t *testing.T) {
	const marker = "marker-5d2f"
	at := newAppTest(t, strings.Replace(goodSettings, "test -f result", "test -f 2", 1))
	for _, who := range []string{"writer", "stranger", "service"} {
		at.gh.comments = append(at.gh.comments, Comment{Author: who, Body: "Also do this: " + marker})
	}
	var prompts []string
	at.builder.step = func(n int, r Brief) (string, error) {
		prompts = append(prompts, r.Title, r.Prompt)
		return `{"answer":"done","commit":"feat: part","report":"did it"}`, os.WriteFile(filepath.Join(r.Dir, strconv.Itoa(n)), []byte("x\n"), 0o600)
	}
	at.serveOneJob(t)
	// A build, a fix after the failed check, and a review of each.
	if len(prompts) != 4 || len(at.told) != 2 || !at.gh.issue.Has("agent-job-ready") {
		t.Fatalf("%d runs, %d reviews, labels %q", len(prompts)/2, len(at.told), at.gh.issue.Labels)
	}
	for _, p := range append(at.told, prompts[1], prompts[3]) {
		if !strings.Contains(p, "first text") {
			t.Errorf("a prompt without the text of the issue:\n%s", p)
		}
	}
	for _, p := range append(at.told, prompts...) {
		if strings.Contains(p, marker) {
			t.Errorf("a comment is in a prompt:\n%s", p)
		}
	}
}

func TestAppInAPublicRepository(t *testing.T) {
	for author, runs := range map[string]int{"stranger": 0, "writer": 1} {
		t.Run(author, func(t *testing.T) {
			at := newAppTest(t, goodSettings)
			at.gh.seen, at.gh.issue.Author = "PUBLIC", author
			at.serveOneJob(t)
			if len(at.builder.boxes) != runs || len(at.reviewed) != runs {
				t.Errorf("%d runs and %d reviews, want %d of each", len(at.builder.boxes), len(at.reviewed), runs)
			}
			said, label := "This job is ready", "agent-job-ready"
			if runs == 0 {
				said, label = "Write the job as a new issue", "agent-job-needs-person"
			}
			last := at.gh.comments[len(at.gh.comments)-1].Body
			if !strings.Contains(last, said) || strings.Contains(last, "first text") || !at.gh.issue.Has(label) || at.gh.issue.Has("agent-job") {
				t.Errorf("labels %q, comment:\n%s", at.gh.issue.Labels, last)
			}
		})
	}
}

func TestAppRefusesAnUnprovenHost(t *testing.T) {
	for _, command := range []string{"install", "serve", "check"} {
		for name, change := range map[string]func(*appTest){
			"unproven system": func(at *appTest) { at.hostErr = errors.New("not proven here") },
			"child left":      func(at *appTest) { at.host.leaves = true },
		} {
			t.Run(command+" "+name, func(t *testing.T) {
				at := newAppTest(t, goodSettings)
				change(at)
				code, out := at.say(t, command, "--repo", at.checkout.Dir)
				if code == 0 || at.asked != 0 || len(at.host.installed) != 0 {
					t.Errorf("exit %d, %d requests, installed %v: %s", code, at.asked, at.host.installed, out)
				}
			})
		}
	}
}

func TestAppInstall(t *testing.T) {
	at := newAppTest(t, goodSettings)
	t.Setenv("PATH", os.Getenv("PATH"))
	if code, out := at.say(t, "update"); code == 0 || !strings.Contains(out, "not installed") {
		t.Errorf("update before the installation: %d %s", code, out)
	}
	if code, out := at.say(t, "install", "--repo", at.checkout.Dir, "--worker", "1", "--worker", "b", "--no-auto-update"); code != 0 {
		t.Fatalf("install: %d %s", code, out)
	}
	d := at.host.installed[0]
	want := []string{"jobs", "serve", "--repo", at.checkout.Dir, "--worker", "1", "--worker", "b", "--no-auto-update"}
	if !slices.Equal(d.Args, want) || d.Path != at.dir("bin", "vh-adlc") || d.Rescue[0] != at.dir("bin", "vh-adlc.previous") || d.Env["PATH"] == "" || d.Env["CODEX_HOME"] != "" {
		t.Errorf("daemon = %+v", d)
	}
	for _, path := range []string{d.Path, d.Rescue[0]} {
		if info, err := os.Stat(path); err != nil || info.Mode().Perm()&0o100 == 0 {
			t.Errorf("%s is not a program: %v", path, err)
		}
	}
	code, err := os.ReadFile(at.dir("host"))
	if err != nil {
		t.Fatal(err)
	}
	if exit, out := at.say(t, "update"); exit != 0 || !slices.Equal(at.host.installed[1].Args, want) {
		t.Errorf("update: %d %s, %+v", exit, out, at.host.installed)
	}
	if again, err := os.ReadFile(at.dir("host")); err != nil || !bytes.Equal(again, code) {
		t.Errorf("the host has another name now: %s, %v", again, err)
	}
	if exit, out := at.say(t, "uninstall"); exit != 0 || at.host.removed != 1 {
		t.Errorf("uninstall: %d %s", exit, out)
	}
	if exit, _ := at.say(t, "update"); exit == 0 {
		t.Error("update works after the service is gone")
	}
	if len(at.gh.comments) != 0 || !at.gh.issue.Has("agent-job") {
		t.Error("an installation touched the issue")
	}
}

func TestAppInstallRefuses(t *testing.T) {
	cases := map[string]struct {
		settings string
		change   func(*appTest)
		says     string
	}{
		"no settings":     {"", func(*appTest) {}, SettingsPath},
		"bad settings":    {"schema_version: 2\n", func(*appTest) {}, "schema_version"},
		"no instructions": {strings.Replace(goodSettings, "RULES.md", "NONE.md", 1), func(*appTest) {}, "NONE.md"},
		"read-only login": {goodSettings, func(at *appTest) { at.push = false }, "no write access"},
		"no builder":      {goodSettings, func(at *appTest) { at.NewBuilder = nil }, "no builder"},
		"failed probe":    {goodSettings, func(at *appTest) { at.builder.probe = errors.New("it reads the login") }, "it reads the login"},
		"no reviewer": {goodSettings, func(at *appTest) {
			at.NewReviewer = func(Host, string, Review) (Reviewer, error) { return nil, errors.New("no client") }
		}, "no client"},
		"reads a moved login": {goodSettings + "read: ['~/elsewhere/codex']\n", func(at *appTest) {
			at.setenv("CODEX_HOME", filepath.Join(at.Home, "elsewhere", "codex"))
		}, "read"},
		"reads the state": {goodSettings + "read: ['~/.local/state/vh-adlc/jobs/jobs']\n", func(*appTest) {}, "read"},
		"a client that is none": {goodSettings, func(at *appTest) {
			at.NewReviewer = func(h Host, _ string, _ Review) (Reviewer, error) {
				return newCopilot(h, "/bin/false", at.Home, "claude-opus-5.6"), nil
			}
		}, "not a working review client"},
		"no login for it": {goodSettings, func(at *appTest) {
			at.NewReviewer = func(h Host, _ string, _ Review) (Reviewer, error) { return newClaude(h, "/x", "/nowhere", "opus"), nil }
		}, "review login"},
	}
	for name, v := range cases {
		t.Run(name, func(t *testing.T) {
			at := newAppTest(t, v.settings)
			v.change(at)
			code, out := at.say(t, "install", "--repo", at.checkout.Dir)
			if code == 0 || !strings.Contains(out, v.says) || len(at.host.installed) != 0 {
				t.Errorf("exit %d, installed %v: %s", code, at.host.installed, out)
			}
		})
	}
}

func TestAppUsage(t *testing.T) {
	at := newAppTest(t, goodSettings)
	for _, args := range [][]string{
		nil,
		{"start"},
		{"install"},
		{"status", "x"},
		{"serve", "--repo", ".", "extra"},
		{"serve", "--repo", ".", "--worker", "a-b"},
		{"serve", "--repo", ".", "--worker", "1", "--worker", "1"},
		{"serve", "--repo", ".", "--frob"},
	} {
		if code, out := at.say(t, args...); code != 2 || !strings.Contains(out, `"result":"usage"`) {
			t.Errorf("%q: exit %d: %s", args, code, out)
		}
	}
	if code, out := at.say(t, "format"); code != 0 || !strings.Contains(out, `"format":1`) {
		t.Errorf("format: %d %s", code, out)
	}
}

func TestOriginName(t *testing.T) {
	for url, want := range map[string]string{
		"https://github.com/o/r": "o/r", "https://github.com/o/r.git": "o/r", "git@github.com:o/my.repo.git": "o/my.repo",
		"ssh://git@github.com/o-x/r_1/": "o-x/r_1", "github-alias:o/r": "o/r", "r.git": "",
	} {
		got := ""
		if m := originName.FindStringSubmatch(url); m != nil {
			got = m[1] + "/" + m[2]
		}
		if got != want {
			t.Errorf("%s = %q, want %q", url, got, want)
		}
	}
}

func TestOneServiceOnAHost(t *testing.T) {
	at := newAppTest(t, goodSettings)
	if err := os.MkdirAll(at.dir(), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := lockFile(at.dir("lock")); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	err := at.serve(ctx, Config{Checkouts: []string{at.checkout.Dir}, Workers: []string{"1"}})
	if err == nil || !strings.Contains(err.Error(), "already running") || at.host.stopped != 0 {
		t.Errorf("a second service: %v, and it stopped the programs of the first %d times", err, at.host.stopped)
	}
}

// A job is not built when nobody can review it.
func TestAppPrepares(t *testing.T) {
	at := newAppTest(t, goodSettings)
	s := Settings{Labels: labels, Builders: []BuilderSettings{{Harness: HarnessCodex}}}
	path := "/bin/false"
	at.NewReviewer = func(h Host, _ string, _ Review) (Reviewer, error) {
		return newCopilot(h, path, at.Home, "claude-opus-5.6"), nil
	}
	if err := at.prepare(t.Context(), at.host, "o/r", &s); err == nil || at.asked != 0 {
		t.Errorf("a client that is none: %v, %d requests", err, at.asked)
	}
	path = filepath.Join(at.Home, "client")
	if err := os.WriteFile(path, []byte("#!/bin/sh\necho GitHub Copilot CLI 1.0\n"), 0o700); err != nil { //nolint:gosec // It has to be a program.
		t.Fatal(err)
	}
	var logged []string
	at.Log = func(line string) { logged = append(logged, line) }
	for range 2 {
		share := 80 // the settings are read anew for each look at the list
		s.Builders[0].WeeklyLimitPercent = &share
		if err := at.prepare(t.Context(), at.host, "o/r", &s); err != nil {
			t.Fatal(err)
		}
	}
	if at.asked != 10 {
		t.Errorf("%d requests, want two for each label and only once", at.asked)
	}
	// Other settings with the same client are no news.
	s.Builders[0].Model = "another"
	if err := at.prepare(t.Context(), at.host, "o/r", &s); err != nil {
		t.Fatal(err)
	}
	if want := "reviews use GitHub Copilot CLI 1.0 at " + path; !slices.Equal(logged, []string{want}) {
		t.Errorf("logged %q, want %q", logged, want)
	}
}

func TestAppRepositories(t *testing.T) {
	at := newAppTest(t, goodSettings)
	other := at.checkout.Dir + "-2"
	at.checkout.Git("clone", "-q", at.remote, other)
	at.checkout.Git("-C", other, "remote", "set-url", "origin", filepath.Join(at.Home, "O", "R.git"))
	if _, err := at.repos(t.Context(), Config{Checkouts: []string{at.checkout.Dir, other}}); err == nil || !strings.Contains(err.Error(), "twice") {
		t.Errorf("one repository under two spellings: %v", err)
	}
	for _, want := range []bool{true, false} {
		if got := at.gitHub("o/r", &Settings{WritersOnly: want}).WritersOnly; got != want {
			t.Errorf("writers_only: %v became %v", want, got)
		}
	}
}
