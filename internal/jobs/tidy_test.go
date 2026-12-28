package jobs

import (
	"errors"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"testing/synctest"
	"time"
)

func age(t *testing.T, path string, old time.Duration) {
	t.Helper()
	if err := os.Chtimes(path, time.Time{}, time.Now().Add(-old)); err != nil {
		t.Fatal(err)
	}
}

func there(t *testing.T, path string, want bool) {
	t.Helper()
	if _, err := os.Lstat(path); err == nil != want {
		t.Errorf("%s: there %v, want %v", path, err == nil, want)
	}
}

// The folder of a finished job stays for as long as somebody may still want to
// know about it, which is until the issue is closed.
func TestTidyFinishedJobs(t *testing.T) {
	q := newQueue()
	h := newHost(t, q, "a-1")
	h.busy = map[string]bool{}
	left := t.TempDir()
	put := func(repo string, n int, j Job) string {
		t.Helper()
		j.Repo, j.Number, j.Builder.Harness = repo, n, "one"
		dir := h.folder(repo, n)
		if err := errors.Join(os.Mkdir(dir, 0o700), j.save(dir)); err != nil {
			t.Fatal(err)
		}
		return dir
	}
	const long = 31 * 24 * time.Hour
	done := put("o/r", 1, Job{Stage: stageDone, Chats: []string{"late"}})
	running := put("o/r", 2, Job{Stage: stageBuild})
	leaves := put("o/r", 3, Job{Stage: stageDone, Place: Place{Dir: left}})
	open := put("o/r", 4, Job{Stage: stageDone})
	gone, recent := put("o/gone", 1, Job{Stage: stageDone}), put("o/gone", 2, Job{Stage: stageDone})
	goneChat := put("o/gone", 3, Job{Stage: stageDone, Chats: []string{"later"}})
	busy := put("o/r", 5, Job{Stage: stageDone})
	picks, empty, making := h.folder("o/r", 0)+pickSuffix, filepath.Join(h.Dir, "cut-off"), filepath.Join(h.Dir, "making")
	for _, dir := range []string{picks, empty, making} {
		if err := os.Mkdir(dir, 0o700); err != nil {
			t.Fatal(err)
		}
	}
	for _, path := range []string{filepath.Join(open, jobFile), filepath.Join(gone, jobFile), filepath.Join(goneChat, jobFile), picks, empty} {
		age(t, path, long)
	}
	all := []string{done, running, leaves, open, gone, recent, goneChat, busy, picks, empty, making}
	check := func(away ...string) {
		t.Helper()
		for _, dir := range all {
			there(t, dir, !slices.Contains(away, dir))
		}
	}
	h.lock(busy)
	h.builder.stay = true
	h.tidy(t.Context())
	check(gone, empty)
	q.closed = []int{1, 2, 3, 5}
	q.down = errors.New("no connection")
	h.tidy(t.Context())
	h.tidy(t.Context())
	check(gone, empty)
	if n := strings.Count(strings.Join(h.logged, "\n"), "no connection"); n != 1 {
		t.Errorf("one reason was logged %d times: %q", n, h.logged)
	}
	q.down = nil
	h.tidy(t.Context())
	check(gone, empty) // two chats are still there
	h.builder.stay = false
	h.tidy(t.Context())
	check(gone, empty, done, goneChat)
	if got := h.builder.put(); !slices.Equal(got, []string{"later", "late"}) {
		t.Errorf("archived %q", got)
	}
	if err := os.Remove(left); err != nil {
		t.Fatal(err)
	}
	h.unlock(busy)
	h.tidy(t.Context())
	check(gone, empty, done, goneChat, leaves, busy)
}

func TestServeTidies(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"))
		h := newHost(t, q, "a-1")
		h.run(t)
		defer func() { h.stop() }()
		after(3 * time.Hour)
		there(t, h.folder("o/r", 1), true)
		q.mu.Lock()
		q.closed = []int{1}
		q.mu.Unlock()
		after(2 * time.Hour)
		there(t, h.folder("o/r", 1), false)
	})
}

func TestClosed(t *testing.T) {
	for body, want := range map[string]bool{`{"state":"open"}`: false, `{"state":"closed"}`: true} {
		f := newFake(t)
		f.state = body
		if got, err := f.client().Closed(t.Context(), 7); err != nil || got != want {
			t.Errorf("%s: closed = %v, %v", body, got, err)
		}
	}
	for problem, want := range map[string]bool{"gh: This issue was deleted (HTTP 410)": true, "gh: Not Found (HTTP 404)": false, "no connection": false} {
		f := newFake(t)
		f.before = func(int) error { return errors.New(problem) }
		if got, err := f.client().Closed(t.Context(), 7); got != want || (err == nil) != want {
			t.Errorf("%s: closed = %v, %v", problem, got, err)
		}
	}
}

// At its start the service clears away what nobody uses, and never the copies
// of the repositories, which may hold the only copy of a result.
func TestAppClearsLeftovers(t *testing.T) {
	at := newAppTest(t, goodSettings)
	mine, other := served{name: "o/r"}, makeState(t, at, "repos", "o--gone.git")
	kept := []string{makeState(t, at, "cache", "o--r-1"), other, makeState(t, at, "repos", "probe-x--r.git"), makeState(t, at, "prove-new"), makeState(t, at, "cache", "o--gone-9")}
	away := []string{makeState(t, at, "cache", "o--r-2"), makeState(t, at, "cache", "o--gone-1"), makeState(t, at, "prove-old"), makeState(t, at, "repos", ".repo-old"), makeState(t, at, HarnessCodex, "probe-old"), makeState(t, at, "bin", ".new-old")}
	// As the Go module cache is.
	deep := filepath.Join(away[0], "mod", "m")
	if err := errors.Join(os.MkdirAll(deep, 0o700), os.Chmod(deep, 0o500), os.Chmod(filepath.Dir(deep), 0o500)); err != nil { //nolint:gosec // Read-only on purpose.
		t.Fatal(err)
	}
	job := makeState(t, at, "jobs", "o--gone-3")
	if err := (&Job{Repo: "o/gone", Number: 3, Stage: stageBuild, Place: Place{Cache: kept[4]}}).save(job); err != nil {
		t.Fatal(err)
	}
	for _, path := range slices.Concat(kept[1:3], away[2:]) {
		age(t, path, 2*time.Hour)
	}
	if err := errors.Join(at.clearCaches([]served{mine}, []string{"1"}), at.clearCutOff()); err != nil {
		t.Fatal(err)
	}
	for _, path := range kept {
		there(t, path, true)
	}
	for _, path := range away {
		there(t, path, false)
	}
	if err := at.clearCaches(nil, nil); err != nil {
		t.Fatal(err)
	}
	there(t, kept[0], false)
	there(t, kept[4], true) // for the job that goes on after another installation
}

func makeState(t *testing.T, at *appTest, parts ...string) string {
	t.Helper()
	path := at.dir(parts...)
	if err := os.MkdirAll(path, 0o700); err != nil {
		t.Fatal(err)
	}
	return path
}
