package jobs

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
	"testing/synctest"
	"time"
)

// updateHost is a host with an installed service at 0.5.0. A binary is a text
// here, and what runs one only notes that it did.
type updateHost struct {
	*Updater
	t      *testing.T
	root   string
	ran    []string // the contents of every binary that was started
	format int
	check  error
}

func newUpdateHost(t *testing.T) *updateHost {
	t.Helper()
	h := &updateHost{t: t, root: t.TempDir(), format: Format}
	h.Updater = &Updater{
		Dir: filepath.Join(h.root, "bin"), Version: "0.5.0", Cache: filepath.Join(h.root, "cache"), Platform: "linux_amd64",
		Locks:  []string{filepath.Join(h.root, "one/*/vh-adlc.lock.json"), filepath.Join(h.root, "two/*/vh-adlc.lock.json")},
		Format: func(_ context.Context, binary string) (int, error) { h.start(binary); return h.format, nil },
		Check:  func(_ context.Context, binary string) error { h.start(binary); return h.check },
	}
	h.write("bin/vh-adlc", "0.5.0")
	return h
}

func (h *updateHost) write(name, content string) {
	h.t.Helper()
	p := filepath.Join(h.root, name)
	if err := errors.Join(os.MkdirAll(filepath.Dir(p), 0o700), os.WriteFile(p, []byte(content), 0o600)); err != nil {
		h.t.Fatal(err)
	}
}

func (h *updateHost) read(name string) string {
	b, _ := os.ReadFile(filepath.Join(h.root, name))
	return string(b)
}

func (h *updateHost) start(binary string) {
	b, err := os.ReadFile(binary)
	if err != nil {
		h.t.Error(err)
	}
	h.ran = append(h.ran, string(b))
}

// install puts a plugin with its lock in place, and its binary in the cache.
func (h *updateHost) install(where, version string) {
	h.t.Helper()
	sum := sha256.Sum256([]byte(version))
	h.write(where+"/"+version+"/vh-adlc.lock.json", fmt.Sprintf(`{"version":%q,"assets":{"linux_amd64":{"binary_sha256":%q}}}`, version, hex.EncodeToString(sum[:])))
	h.write("cache/"+version+"/linux_amd64/vh-adlc", version)
}

// update does what the service does between two jobs.
func (h *updateHost) update() bool {
	h.t.Helper()
	found, err := h.Find(h.t.Context())
	if err != nil {
		h.t.Log(err)
	}
	if !found {
		return false
	}
	switched, err := h.Switch(h.t.Context())
	if err != nil {
		h.t.Fatal(err)
	}
	return switched
}

func TestUpdate(t *testing.T) {
	cases := map[string]struct {
		prepare func(*updateHost)
		want    string // the version that runs afterwards
		reason  string // why a newer one was not taken
	}{
		"nothing installed": {func(*updateHost) {}, "0.5.0", ""},
		"the same":          {func(h *updateHost) { h.install("one", "0.5.0") }, "0.5.0", ""},
		"an older one":      {func(h *updateHost) { h.install("one", "0.4.9") }, "0.5.0", ""},
		"a patch":           {func(h *updateHost) { h.install("one", "0.5.1") }, "0.5.1", ""},
		"a minor":           {func(h *updateHost) { h.install("one", "0.10.0"); h.install("two", "0.9.0") }, "0.10.0", ""},
		"a major":           {func(h *updateHost) { h.install("two", "1.0.0") }, "0.5.0", "major"},
		"another format":    {func(h *updateHost) { h.install("one", "0.6.0"); h.format++ }, "0.5.0", "format"},
		"a failed check":    {func(h *updateHost) { h.install("one", "0.6.0"); h.check = errTest }, "0.5.0", "start check"},
		"not fetched yet": {func(h *updateHost) {
			h.install("one", "0.6.0")
			_ = os.RemoveAll(filepath.Join(h.root, "cache"))
		}, "0.5.0", ""},
		"a development build": {func(h *updateHost) { h.install("one", "0.6.0"); h.Version = "dev" }, "0.5.0", ""},
		"a broken lock beside a good one": {func(h *updateHost) {
			h.install("one", "0.6.0")
			h.write("two/x/vh-adlc.lock.json", "{")
		}, "0.6.0", ""},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			h := newUpdateHost(t)
			c.prepare(h)
			if switched := h.update(); switched != (c.want != "0.5.0") {
				t.Errorf("switched = %v", switched)
			}
			if got := h.read("bin/vh-adlc"); got != c.want {
				t.Errorf("the service runs %q, want %q", got, c.want)
			}
			st, err := h.State()
			if err != nil || !strings.Contains(st.Reason, c.reason) || (st.Reason == "") != (c.reason == "") || (st.Version == "") != (c.reason == "") {
				t.Errorf("state = %+v, %v; want the reason %q", st, err, c.reason)
			}
			if c.want != "0.5.0" && h.read("bin/vh-adlc.previous") != "0.5.0" {
				t.Error("the old version was not kept")
			}
		})
	}
}

func TestUpdateNeverRunsAnotherBinary(t *testing.T) {
	for name, spoil := range map[string]func(*updateHost){
		"replaced in the cache": func(h *updateHost) { h.write("cache/0.6.0/linux_amd64/vh-adlc", "marker") },
		"no digest":             func(h *updateHost) { h.write("one/0.6.0/vh-adlc.lock.json", `{"version":"0.6.0","assets":{}}`) },
	} {
		t.Run(name, func(t *testing.T) {
			h := newUpdateHost(t)
			h.install("one", "0.6.0")
			spoil(h)
			if h.update() || len(h.ran) != 0 {
				t.Errorf("started %q", h.ran)
			}
			if st, err := h.State(); err != nil || st.Version != "0.6.0" || !strings.Contains(st.Reason, "digest") {
				t.Errorf("state = %+v, %v", st, err)
			}
		})
	}
}

func TestUpdateFailedIsNotRepeated(t *testing.T) {
	h := newUpdateHost(t)
	h.install("one", "0.6.0")
	h.check = errTest
	h.update()
	ran := len(h.ran)
	if h.check = nil; h.update() || len(h.ran) != ran {
		t.Error("a version that failed was tried again")
	}
	h.install("one", "0.6.1")
	if !h.update() || h.read("bin/vh-adlc") != "0.6.1" {
		t.Error("the version after a failed one was not taken")
	}
	if st, _ := h.State(); st.Version != "" || st.Reason != "" {
		t.Errorf("state = %+v after an update", st)
	}
}

func TestRestore(t *testing.T) {
	h := newUpdateHost(t)
	h.install("one", "0.6.0")
	if !h.update() {
		t.Fatal("no update")
	}
	// The new version never works, and the old one comes back for good.
	if back, err := h.Restore(); err != nil || !back || h.read("bin/vh-adlc") != "0.5.0" {
		t.Fatalf("restored %v, %v; runs %q", back, err, h.read("bin/vh-adlc"))
	}
	if st, _ := h.State(); st.Version != "0.6.0" || !strings.Contains(st.Reason, "did not start") {
		t.Errorf("state = %+v", st)
	}
	if got := h.read("bin/vh-adlc.previous"); got != "0.5.0" {
		t.Errorf("the next rescue has %q to run", got)
	}
	if h.update() {
		t.Error("the version that did not start was taken again")
	}
	// A version that worked is not taken back because of a later failure.
	h.install("one", "0.6.1")
	if !h.update() {
		t.Fatal("no second update")
	}
	h.Version = "0.6.1"
	if err := h.Confirm(); err != nil {
		t.Fatal(err)
	}
	if back, err := h.Restore(); err != nil || back || h.read("bin/vh-adlc") != "0.6.1" {
		t.Errorf("restored %v, %v after the version had worked", back, err)
	}
}

// What a person installs starts with a clean slate, and is its own fallback.
func TestPut(t *testing.T) {
	h := newUpdateHost(t)
	h.install("one", "0.6.0")
	if !h.update() {
		t.Fatal("no update")
	}
	if _, err := h.Restore(); err != nil {
		t.Fatal(err)
	}
	h.write("built", "0.7.0")
	if err := h.Put(filepath.Join(h.Dir, "..", "built")); err != nil {
		t.Fatal(err)
	}
	if now, before := h.read("bin/vh-adlc"), h.read("bin/vh-adlc.previous"); now != "0.7.0" || before != "0.7.0" {
		t.Errorf("runs %q and falls back on %q", now, before)
	}
	if st, err := h.State(); err != nil || st.Version != "" || len(st.Failed) != 0 {
		t.Errorf("state = %+v, %v", st, err)
	}
}

// The service dies after it found a new version and before that takes over.
// Restore must then leave the binaries alone.
func TestRestoreBeforeTheSwitch(t *testing.T) {
	h := newUpdateHost(t)
	h.write("bin/vh-adlc.previous", "0.4.0")
	h.install("one", "0.6.0")
	if found, err := h.Find(t.Context()); err != nil || !found {
		t.Fatalf("found %v, %v", found, err)
	}
	if back, err := h.Restore(); err != nil || back || h.read("bin/vh-adlc") != "0.5.0" {
		t.Errorf("restored %v, %v; runs %q", back, err, h.read("bin/vh-adlc"))
	}
}

// The new version waits for the running job, and no other job starts.
func TestServeDrains(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"), labelled(2, "agent-job"), labelled(3, "agent-job"))
		h := newHost(t, q, "a-1")
		var ready atomic.Bool
		h.Update = func(context.Context) bool { return ready.Load() }
		ctx, cancel := context.WithCancel(t.Context())
		defer cancel()
		ended := make(chan error, 1)
		go func() { ended <- h.Run(ctx) }()
		after(5 * time.Minute)
		ready.Store(true)
		if after(4 * time.Minute); len(ended) != 0 {
			t.Fatal("the service ended during a job")
		}
		after(time.Hour)
		select {
		case err := <-ended:
			if !errors.Is(err, ErrUpdate) {
				t.Errorf("error = %v", err)
			}
		default:
			t.Fatal("the service did not end")
		}
		// The look every ten minutes can come after the second job has begun.
		if n := len(q.taken); n == 0 || n > 2 || len(q.results) != n {
			t.Errorf("taken %v, results %v; want every job that was begun to end", q.taken, q.results)
		}
		// The next version goes on with the list.
		ready.Store(false)
		h.run(t)
		after(time.Hour)
		h.stop()
		if len(q.results) != 3 {
			t.Errorf("results = %v", q.results)
		}
	})
}

// A job that waits for its builder does not hold a new version up.
func TestServeDrainsPastAWaitingJob(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"))
		h := newHost(t, q, "a-1")
		h.Tree = func(string, *Job) Tree { return &fakeTree{open: ErrUnreachable} }
		start := time.Now()
		h.Update = func(context.Context) bool { return time.Since(start) > time.Hour }
		if err := h.Run(t.Context()); !errors.Is(err, ErrUpdate) || time.Since(start) > 80*time.Minute || len(q.results) != 0 {
			t.Errorf("ended with %v after %v, results %v", err, time.Since(start), q.results)
		}
	})
}
