package fresh

import (
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/rules"
	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// lines returns ten numbered lines with the given ones replaced, so two edits
// to one file can merge cleanly or conflict by choice.
func lines(changes map[int]string) string {
	var b strings.Builder
	for i := 1; i <= 10; i++ {
		if c, ok := changes[i]; ok {
			b.WriteString(c + "\n")
			continue
		}
		b.WriteString("line " + string(rune('a'+i-1)) + "\n")
	}
	return b.String()
}

// diverged returns a repository on branch feat, reviewed after the feature
// changed line 1 of src/both.go and the binary src/data.bin, while the pushed main then changed line 9 of
// src/both.go and line 9 of src/main.go. The feature has not merged main.
func diverged(t *testing.T) *fixture {
	t.Helper()
	f := newFixture(t, false)
	f.repo.Write("src/both.go", lines(nil))
	f.repo.Write("src/main.go", lines(nil))
	f.repo.Write("src/data.bin", "base\x00")
	f.repo.Commit("base")
	f.repo.AddRemote()
	f.repo.Git("switch", "-q", "-c", "feat")
	f.repo.Write("src/both.go", lines(map[int]string{1: "feature"}))
	f.repo.Write("src/data.bin", "feature\x00")
	f.repo.Commit("feature work")
	f.reviewed()
	f.onMain(func() {
		f.repo.Write("src/both.go", lines(map[int]string{9: "main"}))
		f.repo.Write("src/main.go", lines(map[int]string{9: "main"}))
	})
	return f
}

// onMain commits and pushes an edit on main, then returns to feat.
func (f *fixture) onMain(edit func()) {
	f.t.Helper()
	f.repo.Git("switch", "-q", "main")
	edit()
	f.repo.Commit("other work on main")
	f.repo.Git("push", "-q", "origin", "main")
	f.repo.Git("switch", "-q", "feat")
}

// mergeEdited merges ref and applies edit before committing the merge, which
// also resolves any conflict edit writes over.
func (f *fixture) mergeEdited(ref string, edit func()) {
	f.t.Helper()
	// The strategy option keeps a conflicting merge from failing the helper;
	// edit then writes the resolution under test.
	f.repo.Git("merge", "-q", "--no-ff", "--no-commit", "-X", "ours", ref)
	edit()
	f.repo.Commit("merge " + ref)
}

func (f *fixture) merge(ref string) { f.t.Helper(); f.mergeEdited(ref, func() {}) }

// counted returns the paths reported as covered-changed.
func counted(findings []report.Finding) []string {
	var out []string
	for _, x := range findings {
		if x.Code == report.CodeCoveredChanged {
			out = append(out, x.Path)
		}
	}
	return out
}

// wantPaths checks which paths count against the implementation review and
// which are inherited.
func wantPaths(t *testing.T, f *fixture, stale, inherited []string) {
	t.Helper()
	res, findings := f.compute()
	s := res.ImplementationReview
	if got := counted(findings); !slices.Equal(got, stale) || s.Stale != (len(stale) > 0) || !slices.Equal(s.Inherited, inherited) {
		t.Fatalf("counted %q, state %+v, want counted %q and inherited %q", got, s, stale, inherited)
	}
	if len(res.SpecReview.Inherited) != 0 {
		t.Fatalf("spec review inherited %q, want none", res.SpecReview.Inherited)
	}
}

const (
	bothPath = "src/both.go"
	mainPath = "src/main.go"
)

// A merge of the default branch and nothing else leaves the review current,
// including for a path both sides changed (docs/specs/merge-aware-freshness.md).
func TestInheritedChanges(t *testing.T) {
	t.Run("one clean merge", func(t *testing.T) {
		f := diverged(t)
		f.merge("main")
		wantPaths(t, f, nil, []string{bothPath, mainPath})
	})
	t.Run("two clean merges", func(t *testing.T) {
		f := diverged(t)
		f.merge("main")
		f.onMain(func() { f.repo.Write("src/later.go", "package a\n") })
		f.merge("main")
		wantPaths(t, f, nil, []string{bothPath, "src/later.go", mainPath})
	})
	t.Run("a path main deleted", func(t *testing.T) {
		f := diverged(t)
		f.onMain(func() { f.repo.Remove("src/a.go") })
		f.merge("main")
		wantPaths(t, f, nil, []string{"src/a.go", bothPath, mainPath})
	})
}

// Whatever the feature's side adds, drops or decides still counts.
func TestFeatureSideChanges(t *testing.T) {
	for name, c := range map[string]struct {
		change           func(f *fixture)
		stale, inherited []string
	}{
		"feature commit between the review and the merge": {
			change: func(f *fixture) {
				f.repo.Write("src/a.go", "package a // later\n")
				f.repo.Commit("feature work after the review")
				f.merge("main")
			},
			stale: []string{"src/a.go"}, inherited: []string{bothPath, mainPath},
		},
		"feature commit after the merge": {
			change: func(f *fixture) {
				f.merge("main")
				f.repo.Write(bothPath, lines(map[int]string{1: "feature", 5: "later", 9: "main"}))
				f.repo.Commit("feature work after the merge")
			},
			stale: []string{bothPath}, inherited: []string{mainPath},
		},
		"edit inside the merge commit": {
			change: func(f *fixture) {
				f.mergeEdited("main", func() {
					f.repo.Write(bothPath, lines(map[int]string{1: "feature", 5: "hidden", 9: "main"}))
				})
			},
			stale: []string{bothPath}, inherited: []string{mainPath},
		},
		"merge commit that drops main's change": {
			change: func(f *fixture) {
				f.mergeEdited("main", func() { f.repo.Write(mainPath, lines(nil)) })
			},
			stale: []string{mainPath}, inherited: []string{bothPath},
		},
		"conflict resolved to new text": {
			change:    conflict(lines(map[int]string{1: "resolved", 9: "main"})),
			stale:     []string{bothPath},
			inherited: []string{mainPath},
		},
		"conflict resolved to the feature's side": {
			change:    conflict(lines(map[int]string{1: "feature"})),
			stale:     []string{bothPath},
			inherited: []string{mainPath},
		},
		"conflict resolved to main's side": {
			change:    conflict(lines(map[int]string{1: "main", 9: "main"})),
			stale:     []string{bothPath},
			inherited: []string{mainPath},
		},
		// Git leaves the feature's version of a binary file in the merged tree,
		// so only its conflict list shows that somebody chose it.
		"binary conflict resolved to the feature's side": {
			change: func(f *fixture) {
				f.onMain(func() { f.repo.Write("src/data.bin", "main\x00") })
				f.merge("main")
			},
			stale: []string{"src/data.bin"}, inherited: []string{bothPath, mainPath},
		},
		"sibling branch that is not on main": {
			change: func(f *fixture) {
				f.merge("main")
				f.repo.Git("switch", "-q", "-c", "sibling", "main")
				f.repo.Write("src/sibling.go", "package a\n")
				f.repo.Commit("sibling work")
				f.repo.Git("switch", "-q", "feat")
				f.merge("sibling")
			},
			stale: []string{"src/sibling.go"}, inherited: []string{bothPath, mainPath},
		},
		"file mode changed inside the merge commit": {
			change: func(f *fixture) {
				f.mergeEdited("main", func() {
					f.repo.Git("update-index", "--chmod=+x", mainPath)
					f.repo.Git("config", "core.fileMode", "false")
				})
			},
			stale: []string{mainPath}, inherited: []string{bothPath},
		},
	} {
		t.Run(name, func(t *testing.T) {
			f := diverged(t)
			c.change(f)
			wantPaths(t, f, c.stale, c.inherited)
		})
	}
}

// conflict makes main change the line of src/both.go the feature changed, and
// resolves the merge to the given content.
func conflict(resolution string) func(f *fixture) {
	return func(f *fixture) {
		f.onMain(func() { f.repo.Write(bothPath, lines(map[int]string{1: "main", 9: "main"})) })
		f.mergeEdited("main", func() { f.repo.Write(bothPath, resolution) })
	}
}

// With the reviewed commit on the default branch, that branch may hold the
// feature's own later commits, so nothing is inherited.
func TestReviewedCommitOnDefaultBranch(t *testing.T) {
	f := diverged(t)
	f.repo.Git("switch", "-q", "main")
	f.repo.Git("merge", "-q", "--no-ff", "-m", "merge feat", "feat")
	f.repo.Write(bothPath, lines(map[int]string{1: "feature", 5: "later", 9: "main"}))
	f.repo.Commit("edit on main")
	f.repo.Git("push", "-q", "origin", "main")
	wantPaths(t, f, []string{bothPath, mainPath}, []string{})
}

// Without a usable merge every change counts and the answer still comes.
func TestMergeUnavailable(t *testing.T) {
	git, err := exec.LookPath("git")
	if err != nil {
		t.Fatal(err)
	}
	for name, script := range map[string]string{
		"git older than 2.38": "for a; do [ \"$a\" = --version ] && echo 'git version 2.37.9' && exit 0; done\n",
		"merge-tree fails":    "for a; do [ \"$a\" = merge-tree ] && exit 128; done\n",
	} {
		t.Run(name, func(t *testing.T) {
			f := diverged(t)
			f.merge("main")
			bin := t.TempDir()
			if err := os.WriteFile(filepath.Join(bin, "git"), []byte("#!/bin/sh\n"+script+"exec '"+git+"' \"$@\"\n"), 0o755); err != nil {
				t.Fatal(err)
			}
			t.Setenv("PATH", bin+string(os.PathListSeparator)+os.Getenv("PATH"))
			wantPaths(t, f, []string{bothPath, mainPath}, []string{})
		})
	}
	t.Run("no temporary directory", func(t *testing.T) {
		f := diverged(t)
		f.merge("main")
		t.Setenv("TMPDIR", filepath.Join(t.TempDir(), "missing"))
		wantPaths(t, f, []string{bothPath, mainPath}, []string{})
	})
	t.Run("several merge bases", func(t *testing.T) {
		f := diverged(t)
		shared, oldMain := f.repo.Git("rev-parse", "HEAD"), f.repo.Git("rev-parse", "main")
		f.repo.Write("notes.txt", "uncovered\n")
		reviewed := f.repo.Commit("later feature work")
		f.review("R-3", rules.KindImplementation, reviewed[:7])
		f.repo.Commit("record the later review")
		f.repo.Git("switch", "-q", "main")
		f.repo.Git("merge", "-q", "--no-ff", "-m", "merge part of feat", shared)
		f.repo.Git("push", "-q", "origin", "main")
		f.repo.Git("switch", "-q", "feat")
		f.merge(oldMain)
		if bases := f.repo.Git("merge-base", "--all", "HEAD", "main"); !strings.Contains(bases, "\n") {
			t.Fatalf("merge bases = %q, want two", bases)
		}
		wantPaths(t, f, []string{bothPath, mainPath}, []string{})
	})
}

// The comparison writes nothing to the repository, removes its scratch and
// runs no command the host configured.
func TestMergeLeavesNoTrace(t *testing.T) {
	t.Run("read-only objects", func(t *testing.T) {
		f := diverged(t)
		f.merge("main")
		// HEAD also holds the review records and this commit, so the clean merge
		// is a tree the repository does not have yet.
		f.repo.Write("src/a.go", "package a // later\n")
		f.repo.Commit("feature work after the merge")
		objects := filepath.Join(f.repo.Dir, ".git", "objects")
		before := tree(t, objects)
		chmodDirs(t, objects, 0o555)
		t.Cleanup(func() { chmodDirs(t, objects, 0o755) })
		scratch := t.TempDir()
		t.Setenv("TMPDIR", scratch)
		wantPaths(t, f, []string{"src/a.go"}, []string{bothPath, mainPath})
		if after := tree(t, objects); !slices.Equal(before, after) {
			t.Fatalf("objects changed from %q to %q", before, after)
		}
		if left := tree(t, scratch); len(left) != 0 {
			t.Fatalf("scratch left behind: %q", left)
		}
	})
	// Both cases name the path both sides changed, the only one whose content
	// Git has to merge. The driver's name holds "=", which would split a plain
	// -c override.
	for name, c := range map[string]struct {
		attribute, key string
		counts         bool
	}{
		"host merge driver": {attribute: "merge=a=b", key: "merge.a=b.driver", counts: true},
		"host clean filter": {attribute: "filter=mark", key: "filter.mark.clean"},
	} {
		t.Run(name, func(t *testing.T) {
			f := diverged(t)
			f.merge("main")
			// Configured after the merge, so only the comparison could run it.
			marker := filepath.Join(t.TempDir(), "ran")
			f.repo.Git("config", c.key, "touch '"+marker+"'; cat")
			f.repo.Git("config", "merge.renormalize", "true")
			f.repo.Write(".git/info/attributes", bothPath+" "+c.attribute+"\n")
			// Called directly: git status, which Compute also runs, may use a
			// clean filter on its own.
			cmp := &computer{
				ctx: t.Context(), g: gitcmd.Git{Dir: f.repo.Dir, Env: testrepo.Env(f.repo.Home)},
				head: f.repo.Git("rev-parse", "HEAD"), branch: f.repo.Git("rev-parse", "main"),
			}
			paths, ok := cmp.offCleanMerge(f.repo.Git("rev-parse", "HEAD^1^1"))
			if !ok || slices.Contains(paths, bothPath) != c.counts {
				t.Errorf("paths = %q, %v, want %s among them: %v", paths, ok, bothPath, c.counts)
			}
			if _, err := os.Stat(marker); err == nil {
				t.Error("a command configured on the host ran")
			}
		})
	}
}

// tree lists every file under dir.
func tree(t *testing.T, dir string) []string {
	t.Helper()
	var out []string
	err := filepath.WalkDir(dir, func(p string, _ fs.DirEntry, err error) error {
		if p != dir {
			out = append(out, p)
		}
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	return out
}

func chmodDirs(t *testing.T, dir string, mode fs.FileMode) {
	t.Helper()
	err := filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || !d.IsDir() {
			return err
		}
		return os.Chmod(p, mode)
	})
	if err != nil {
		t.Fatal(err)
	}
}
