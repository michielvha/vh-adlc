package jobs

import (
	"encoding/json"
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"sync/atomic"
	"testing"
	"testing/synctest"
	"time"
)

func TestJobStatus(t *testing.T) {
	cases := map[string]struct {
		change func(*Job)
		want   JobStatus // of the fields that depend on the state
	}{
		"just taken":   {func(j *Job) { j.Stage, j.Steps = stageTake, 0 }, JobStatus{State: "building", Review: "none"}},
		"second step":  {func(j *Job) { j.Stage, j.Started = stageBuild, true }, JobStatus{State: "building", Step: 2, Review: "none"}},
		"checks":       {func(j *Job) { j.Stage, j.Started = stageCheck, true }, JobStatus{State: "checking", Step: 1, Review: "none"}},
		"in the line":  {func(j *Job) { j.Stage = stageReview }, JobStatus{State: "waiting", Reason: "for the reviewer", Step: 1, Review: "none"}},
		"review":       {func(j *Job) { j.Stage, j.Started = stageReview, true }, JobStatus{State: "reviewing", Step: 1, Review: "none"}},
		"no allowance": {func(j *Job) { j.Stage, j.Waiting = stageBuild, "the allowance is used up\nsecret" }, JobStatus{State: "waiting", Reason: "the allowance is used up", Step: 2, Review: "none"}},
		"found, fixing": {func(j *Job) {
			j.Stage, j.Started, j.Reviewed, j.Findings = stageFix, true, "c1", []Finding{{"x", "secret"}}
		}, JobStatus{State: "building", Step: 2, Review: "findings"}},
		"fixed since": {func(j *Job) {
			j.Stage, j.Rounds, j.Reviewed, j.Findings = stageCheck, 1, "c0", []Finding{{"x", "secret"}}
		}, JobStatus{State: "checking", Step: 2, Review: "none"}},
		"ready":          {func(j *Job) { j.Stage, j.Ready, j.Reviewed = stageDone, true, "c1" }, JobStatus{State: "ready", Step: 1, Review: "clean"}},
		"needs a person": {func(j *Job) { j.Stage, j.Reason = stageDone, "The setup failed.\n\nsecret" }, JobStatus{State: "needs_person", Reason: "The setup failed.", Step: 1, Review: "none"}},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			dir := t.TempDir()
			j := &Job{
				Repo: "o/r", Number: 7, Worker: "a-1", Request: first, Title: "secret", Body: "secret", Instructions: "secret", Reports: []string{"secret"}, Steps: 1,
				Builder: BuilderSettings{Harness: "h"}, BuiltBy: "mb", ReviewedBy: "mr", Delivery: Delivery{Branch: "job/7", Commit: "c1"},
			}
			c.change(j)
			if err := errors.Join(os.Mkdir(filepath.Join(dir, "x"), 0o700), j.save(filepath.Join(dir, "x"))); err != nil {
				t.Fatal(err)
			}
			got, err := ReadStatus(dir)
			if err != nil || len(got.Jobs) != 1 || got.Jobs[0].UpdatedAt.IsZero() {
				t.Fatalf("status = %+v, %v", got, err)
			}
			w := c.want
			w.Repository, w.Issue, w.Worker, w.Request, w.Branch, w.Commit = "o/r", 7, "a-1", first, "job/7", "c1"
			w.Builder, w.BuilderModel, w.ReviewModel, w.UpdatedAt = "h", "mb", "mr", got.Jobs[0].UpdatedAt
			if got.Jobs[0] != w {
				t.Errorf("status = %+v\nwant     %+v", got.Jobs[0], w)
			}
			if b, _ := json.Marshal(got); strings.Contains(string(b), "secret") {
				t.Errorf("the output holds a text it must leave out: %s", b)
			}
		})
	}
}

func snapshot(t *testing.T, dir string) map[string]string {
	t.Helper()
	out := map[string]string{}
	err := filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		i, err := d.Info()
		if err != nil {
			return err
		}
		text := i.ModTime().String() + i.Mode().String()
		if !d.IsDir() {
			b, err := os.ReadFile(p)
			if err != nil {
				return err
			}
			text += string(b)
		}
		out[p] = text
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	return out
}

func TestReadStatus(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "jobs")
	if got, err := ReadStatus(dir); err != nil || got.Jobs == nil || len(got.Jobs) != 0 {
		t.Errorf("without a folder: %+v, %v; want an empty list", got, err)
	}
	for name, text := range map[string]string{
		"b": `{"repo":"o/r","number":10,"stage":"build"}`, "c": `{"repo":"o/r","number":9,"stage":"done"}`,
		"cut": "", "new": "", // new is a folder without its file
	} {
		if err := os.MkdirAll(filepath.Join(dir, name), 0o700); err != nil {
			t.Fatal(err)
		}
		if name == "new" {
			continue
		}
		if err := os.WriteFile(filepath.Join(dir, name, jobFile), []byte(text), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	before := snapshot(t, dir)
	got, err := ReadStatus(dir)
	if err == nil || !strings.Contains(err.Error(), "cut") || strings.Contains(err.Error(), "new") {
		t.Errorf("error = %v, want only the folder that cannot be read", err)
	}
	if len(got.Jobs) != 2 || got.Jobs[0].Issue != 9 || got.Jobs[1].Issue != 10 {
		t.Errorf("jobs = %+v", got.Jobs)
	}
	if !reflect.DeepEqual(snapshot(t, dir), before) {
		t.Error("reading changed the folders")
	}
}

// The folders of a running service say why a job waits, and that ends when it
// goes on.
func TestStatusOfAService(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		q := newQueue(labelled(1, "agent-job"))
		h := newHost(t, q, "a-1")
		var reachable atomic.Bool
		h.Tree = func(string, *Job) Tree {
			if !reachable.Load() {
				return &fakeTree{open: ErrUnreachable}
			}
			return &fakeTree{commits: []string{"c"}}
		}
		state := func() JobStatus {
			t.Helper()
			s, err := ReadStatus(h.Dir)
			if err != nil || len(s.Jobs) != 1 {
				t.Fatalf("status = %+v, %v", s, err)
			}
			return s.Jobs[0]
		}
		h.run(t)
		defer func() { h.stop() }()
		after(30 * time.Second)
		if got := state(); got.State != "waiting" || got.Reason != ErrUnreachable.Error() {
			t.Errorf("status = %+v, want a wait for origin", got)
		}
		reachable.Store(true)
		after(5 * time.Minute)
		if got := state(); got.State != "building" || got.Reason != "" || got.Step != 1 {
			t.Errorf("status = %+v, want a run", got)
		}
		after(time.Hour)
		if got := state(); got.State != "ready" || got.Review != "clean" || got.Commit == "" || got.Branch == "" || got.BuilderModel != "m" {
			t.Errorf("status = %+v, want a reviewed result", got)
		}
	})
}
