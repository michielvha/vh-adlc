package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// TestConventionsSourceCommands runs the built binary, so it proves that every
// document command takes its rules from the declared repository. The two cached
// sources share one SHA and differ in the conditions of the planned gate.
func TestConventionsSourceCommands(t *testing.T) {
	const sha = "2222222222222222222222222222222222222222"
	standard := testrepo.Standard()
	stricter := strings.Replace(standard, "accepted, on_feature_branch_if_set]", "accepted, all_met, on_feature_branch_if_set]", 1)
	if stricter == standard {
		t.Fatal("the stricter source did not change the planned gate")
	}
	home := t.TempDir()
	cache := filepath.Join(home, "cache")
	if runtime.GOOS == "darwin" {
		cache = filepath.Join(home, "Library", "Caches")
	}
	returned := filepath.Join(t.TempDir(), "returned.txt")
	if err := os.WriteFile(returned, []byte("NO FINDINGS\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	doc := testrepo.FeaturePath
	commands := [][]string{
		{"knowledge"},
		{"find", "--slug", "f"},
		{"lint", doc},
		{"fresh", doc},
		{"gate", "planned", doc},
		{"next", doc},
		{"review", "check", doc, "--review", "R-1", "--returned", returned},
	}
	for _, source := range []struct {
		repository, standard string
		planned              report.Result
		failing              []string
	}{
		{"example-org/conventions", standard, report.Pass, []string{}},
		{"other-org/conventions", stricter, report.Fail, []string{"all_met"}},
	} {
		t.Run(source.repository, func(t *testing.T) {
			page := filepath.Join(cache, "vh-adlc", "sources", filepath.FromSlash(source.repository), sha, "conventions", "feature-documents.md")
			if err := os.MkdirAll(filepath.Dir(page), 0o755); err != nil {
				t.Fatal(err)
			}
			if err := os.WriteFile(page, []byte(source.standard), 0o644); err != nil {
				t.Fatal(err)
			}
			repo := testrepo.Planned(t, testrepo.File("docs/conforming.md"))
			repo.Write("AGENTS.md", "# Agents\n\nConventions source: https://github.com/"+source.repository+"/blob/"+sha+"/AGENTS.md\n\nFeature documents: docs/\n")
			repo.Commit("declare the conventions source")
			for _, command := range commands {
				// The plugin pin is another SHA with no cached page, so an ignored declaration cannot answer.
				out := runBinary(t, home, cmdline([]string{"--repo", repo.Dir, "--plugin-pin", strings.Repeat("1", 40), "--offline"}, command...)...)
				var rep struct {
					Result    report.Result     `json:"result"`
					Knowledge *report.Knowledge `json:"knowledge"`
					Data      struct {
						Failing []string `json:"failing"`
					} `json:"data"`
				}
				if err := json.Unmarshal(out.stdout, &rep); err != nil {
					t.Fatalf("%v: %v: %s", command, err, out.stdout)
				}
				if rep.Knowledge == nil || rep.Knowledge.ConventionsRepository != source.repository || rep.Knowledge.Revision != sha || rep.Knowledge.Source != "repository" {
					t.Fatalf("%v did not answer from the declared source: %s", command, out.stdout)
				}
				want := []report.Result{report.Answered, report.Pass}
				if command[0] == "gate" {
					want = []report.Result{source.planned}
					if !slices.Equal(rep.Data.Failing, source.failing) {
						t.Errorf("%v fails on %v, want %v", command, rep.Data.Failing, source.failing)
					}
				}
				if !slices.Contains(want, rep.Result) {
					t.Errorf("%v: result %q, want one of %q: %s", command, rep.Result, want, out.stdout)
				}
			}
		})
	}
}
