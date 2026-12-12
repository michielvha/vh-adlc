package clean

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// gitIn runs git in dir with a fixture HOME and fails the test on an error.
func gitIn(t *testing.T, home, dir string, args ...string) {
	t.Helper()
	cmd := exec.Command("git", args...)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), testrepo.Env(home)...)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git %s: %v\n%s", strings.Join(args, " "), err, out)
	}
}

// initRepo makes a repository with one committed file at dir, with any extra
// init arguments, and returns dir.
func initRepo(t *testing.T, home, dir string, initArgs ...string) string {
	t.Helper()
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	gitIn(t, home, dir, append([]string{"init", "-q", "-b", "main"}, initArgs...)...)
	if err := os.WriteFile(filepath.Join(dir, "README.md"), []byte("fixture\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	gitIn(t, home, dir, "add", "README.md")
	gitIn(t, home, dir, "-c", "user.name=f", "-c", "user.email=f@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "fixture")
	return dir
}

// TestSiblingDirectory covers where siblings are (AC-06): the main checkout's
// parent, from the main checkout, a linked worktree or a separate Git
// directory, and no sibling directory for a bare repository, a repository
// directly in the scanned /tmp or one inside the temp base.
func TestSiblingDirectory(t *testing.T) {
	home := t.TempDir()
	outer := t.TempDir()
	tmp := filepath.Join(outer, "tmp")
	base := filepath.Join(tmp, "vh-adlc-1000")
	parent := filepath.Join(outer, "code")

	main := initRepo(t, home, filepath.Join(parent, "example"))
	linked := filepath.Join(outer, "elsewhere", "example-wt")
	gitIn(t, home, main, "worktree", "add", "-q", linked)
	if err := os.MkdirAll(filepath.Join(outer, "git-data"), 0o755); err != nil {
		t.Fatal(err)
	}
	separate := initRepo(t, home, filepath.Join(parent, "separate"), "--separate-git-dir", filepath.Join(outer, "git-data", ".git"))
	separateLinked := filepath.Join(outer, "elsewhere", "separate-wt")
	gitIn(t, home, separate, "worktree", "add", "-q", separateLinked)
	bare := filepath.Join(parent, "bare.git")
	if err := os.MkdirAll(bare, 0o755); err != nil {
		t.Fatal(err)
	}
	gitIn(t, home, bare, "init", "-q", "--bare")
	inTmp := initRepo(t, home, filepath.Join(tmp, "example"))
	inBase := initRepo(t, home, filepath.Join(base, "example", "checkout"))

	cases := []struct {
		name, repo, dir string
		unavailable     string
	}{
		{"main checkout", main, parent, ""},
		{"linked worktree", linked, parent, ""},
		{"separate Git directory", separate, parent, ""},
		{"bare repository", bare, "", "bare"},
		{"linked worktree of a separate Git directory", separateLinked, "", "cannot be located"},
		{"repository directly in /tmp", inTmp, "", "/tmp"},
		{"repository inside the temp base", inBase, "", "temp base"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			g := gitcmd.Git{Dir: tc.repo, Env: testrepo.Env(home)}
			got, reason, err := siblingDirectory(t.Context(), g, tmp, base)
			if err != nil {
				t.Fatal(err)
			}
			if tc.unavailable != "" {
				if got.Dir != "" || !strings.Contains(reason, tc.unavailable) {
					t.Fatalf("got %+v, reason %q; want no sibling directory, the reason naming %q", got, reason, tc.unavailable)
				}
				return
			}
			if reason != "" || !samePath(got.Dir, tc.dir) {
				t.Fatalf("got %+v, reason %q; want %s", got, reason, tc.dir)
			}
			if tc.name == "linked worktree" && !containsPath(got.Worktrees, linked) {
				t.Fatalf("worktrees %q do not name %s", got.Worktrees, linked)
			}
		})
	}
}

func samePath(a, b string) bool {
	ra, errA := filepath.EvalSymlinks(a)
	rb, errB := filepath.EvalSymlinks(b)
	return errA == nil && errB == nil && ra == rb
}

func containsPath(paths []string, p string) bool {
	for _, q := range paths {
		if samePath(q, p) {
			return true
		}
	}
	return false
}
