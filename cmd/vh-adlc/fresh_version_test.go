package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// The built binary leaves a real lock commit out of an implementation
// review's freshness under vh-adlc's own declaration
// (docs/specs/version-only-freshness.md, AC-06). testdata/fresh-version holds
// the three files at 16d5ff4b^ (before) and 16d5ff4b (after), the release
// bot's "lock the binary" commit, named with / replaced by _.
func TestFreshVersionOnly(t *testing.T) {
	src, a, _ := docs(t)
	paths := []string{"plugins/vh-adlc/plugin.json", "plugins/vh-adlc/.claude-plugin/plugin.json", "plugins/vh-adlc/vh-adlc.lock.json"}
	declaration, err := os.ReadFile(filepath.Join("..", "..", ".vh-adlc", "fresh.yaml"))
	if err != nil {
		t.Fatal(err)
	}
	write := func(f *testrepo.Feature, side string) {
		for _, p := range paths {
			b, err := os.ReadFile(filepath.Join("testdata", "fresh-version", side, strings.ReplaceAll(p, "/", "_")))
			if err != nil {
				t.Fatal(err)
			}
			f.Write(p, string(b))
		}
	}

	text := strings.Replace(testrepo.File("docs/conforming.md"), "  - config.yml\n", "  - config.yml\n  - plugins/\n", 1)
	f := testrepo.Planned(t, text)
	f.Git("switch", "-q", "-c", "feat")
	f.Edit("status: draft", "status: in-progress\nbranch: feat")
	f.Write(".vh-adlc/fresh.yaml", string(declaration))
	write(f, "before")
	built := f.Commit("build")[:7]
	f.Row("R-2", "implementation", built, "fable", "procedural", "Review.", testrepo.AllMet)
	f.Commit("record")
	write(f, "after")
	f.Commit("chore(vh-adlc): lock the binary")

	out := runBinary(t, t.TempDir(), "fresh", testrepo.FeaturePath, "--repo", f.Dir, "--plugin-pin", a, "--docs-source", src)
	if out.exit != 0 {
		t.Fatalf("exit %d: %s", out.exit, out.stdout)
	}
	var rep struct {
		Data struct {
			Implementation struct {
				Stale       bool     `json:"stale"`
				VersionOnly []string `json:"version_only"`
			} `json:"implementation_review"`
		} `json:"data"`
	}
	if err := json.Unmarshal(out.stdout, &rep); err != nil {
		t.Fatalf("%v: %s", err, out.stdout)
	}
	want := slices.Sorted(slices.Values(paths))
	if rep.Data.Implementation.Stale || !slices.Equal(rep.Data.Implementation.VersionOnly, want) {
		t.Fatalf("implementation review = %+v, want fresh with %q: %s", rep.Data.Implementation, want, out.stdout)
	}
}
