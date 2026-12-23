package main

import (
	"encoding/json"
	"slices"
	"testing"

	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// The built binary keeps a finished feature's implementation review current
// after a merge that only brings in main's work, and fresh and gate agree
// (docs/specs/merge-aware-freshness.md, AC-01).
func TestFreshInherited(t *testing.T) {
	src, a, _ := docs(t)
	f := testrepo.Complete(t)
	f.Git("switch", "-q", "main")
	f.Write("src/main.go", "package a\n")
	f.Commit("other work on main")
	f.Git("push", "-q", "origin", "main")
	f.Git("switch", "-q", "feat")
	f.Git("merge", "-q", "--no-ff", "-m", "merge main", "main")

	answer := func(data any, command ...string) {
		t.Helper()
		out := runBinary(t, t.TempDir(), append(command, testrepo.FeaturePath, "--repo", f.Dir, "--plugin-pin", a, "--docs-source", src)...)
		if err := json.Unmarshal(out.stdout, &struct {
			Data any `json:"data"`
		}{data}); err != nil {
			t.Fatalf("%v: %v: %s", command, err, out.stdout)
		}
	}
	var fresh struct {
		Implementation struct {
			Stale     bool     `json:"stale"`
			Inherited []string `json:"inherited"`
		} `json:"implementation_review"`
	}
	answer(&fresh, "fresh")
	if fresh.Implementation.Stale || !slices.Equal(fresh.Implementation.Inherited, []string{"src/main.go"}) {
		t.Errorf("implementation review = %+v, want current with src/main.go inherited", fresh.Implementation)
	}
	// The fixture standard still gates on spec drift, so complete fails on
	// spec_review_fresh and must name nothing else.
	var gate struct {
		Failing []string `json:"failing"`
	}
	answer(&gate, "gate", "complete")
	if !slices.Equal(gate.Failing, []string{"spec_review_fresh"}) {
		t.Errorf("gate complete fails on %q, want spec_review_fresh alone", gate.Failing)
	}
}
