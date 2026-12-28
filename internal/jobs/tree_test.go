package jobs

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/testrepo"
)

type treeTest struct {
	checkout *testrepo.Repo
	remote   string
	repo     *Repo
	root     string
	proposed []string
	refusal  error
}

func newTreeTest(t *testing.T) *treeTest {
	t.Helper()
	checkout, remote := repoFixture(t)
	repo, _ := openJobRepo(t, checkout)
	return &treeTest{checkout: checkout, remote: remote, repo: repo, root: resolvedDir(t)}
}

// tree is what a start of the service makes for a job folder.
func (tt *treeTest) tree(j *Job) *jobTree {
	return &jobTree{
		repo: tt.repo, job: j, dir: tt.root,
		place: Place{Dir: filepath.Join(tt.root, "work"), Copy: tt.repo.dir, Cache: filepath.Join(tt.root, "cache"), Temp: filepath.Join(tt.root, "cache", "tmp-7")},
		propose: func(_ context.Context, _ *Job, branch string) (string, error) {
			tt.proposed = append(tt.proposed, branch)
			return "https://example.test/pull/1", tt.refusal
		},
	}
}

// again loads the job as a restart does.
func (tt *treeTest) again(t *testing.T) *jobTree {
	t.Helper()
	j, err := loadJob(tt.root)
	if err != nil {
		t.Fatal(err)
	}
	return tt.tree(j)
}

func treeJob(deliver string) *Job {
	return &Job{Repo: "o/r", Number: 7, Title: "a title", Settings: Settings{BranchPrefix: "job/", Deliver: deliver}}
}

func open(t *testing.T, tree *jobTree, fresh bool) {
	t.Helper()
	p, got, err := tree.Open(t.Context())
	if err != nil || got != fresh || p.Dir != tree.place.Dir {
		t.Fatalf("open = %+v, fresh %v, %v; want fresh %v", p, got, err, fresh)
	}
}

func commit(t *testing.T, tree *jobTree, name, content string) string {
	t.Helper()
	writeRepoFile(t, tree.job.Dir, name, content, 0o644)
	c, err := tree.Commit(t.Context(), "Work")
	if err != nil {
		t.Fatal(err)
	}
	return c
}

func TestTree(t *testing.T) {
	tt := newTreeTest(t)
	tree := tt.tree(treeJob(DeliverPullRequest))
	open(t, tree, true)
	if changed, err := tree.Changed(t.Context()); err != nil || changed {
		t.Errorf("a new branch has changed: %v, %v", changed, err)
	}
	there(t, tree.job.Temp, true)
	first := commit(t, tree, "one", "1\n")
	if err := tree.job.save(tt.root); err != nil {
		t.Fatal(err)
	}

	// Every later part also works after a restart.
	tree = tt.again(t)
	if changed, err := tree.Changed(t.Context()); err != nil || !changed {
		t.Errorf("changed = %v, %v", changed, err)
	}
	for range 2 { // the second round replaces the first
		dir, err := tt.again(t).Export(t.Context())
		if err != nil {
			t.Fatal(err)
		}
		assertRepoFile(t, filepath.Join(dir, "result"), "one", "1\n")
		if diff, err := os.ReadFile(filepath.Join(dir, "change.diff")); err != nil || !strings.Contains(string(diff), "+1") {
			t.Errorf("change = %q, %v", diff, err)
		}
	}
	tree.job.Ready = true
	d, err := tree.Deliver(t.Context())
	if want := (Delivery{Branch: "job/7", Commit: first, PullRequest: "https://example.test/pull/1"}); err != nil || d != want {
		t.Errorf("delivery = %+v, %v; want %+v", d, err, want)
	}
	if left, err := tree.Close(t.Context()); left != "" || err != nil {
		t.Errorf("close = %q, %v", left, err)
	}
	there(t, tree.job.Cache, true)
	for _, path := range []string{tree.job.Dir, tree.export(), tree.job.Temp} {
		if _, err := os.Stat(path); !os.IsNotExist(err) {
			t.Errorf("%s is still there: %v", path, err)
		}
	}
	// Cut off after the removal, the same steps run again.
	tree = tt.again(t)
	if d, err := tree.Deliver(t.Context()); err != nil || d.Commit != first {
		t.Errorf("delivery after a restart = %+v, %v", d, err)
	}
	if left, err := tree.Close(t.Context()); left != "" || err != nil {
		t.Errorf("close after a restart = %q, %v", left, err)
	}

	// The next attempt goes on with the branch.
	tree = tt.tree(treeJob(DeliverPush))
	open(t, tree, false)
	second := commit(t, tree, "two", "2\n")
	if d, err := tree.Deliver(t.Context()); err != nil || d.Commit != second || d.PullRequest != "" {
		t.Errorf("second delivery = %+v, %v", d, err)
	}
	if got := tt.checkout.Git("--git-dir="+tt.remote, "rev-parse", "refs/heads/job/7"); got != second {
		t.Errorf("origin has %s, want %s", got, second)
	}
	if len(tt.proposed) != 1 {
		t.Errorf("pull requests = %q", tt.proposed)
	}
}

func TestTreeUnfinishedOpensNoPullRequest(t *testing.T) {
	tt := newTreeTest(t)
	tree := tt.tree(treeJob(DeliverPullRequest))
	open(t, tree, true)
	c := commit(t, tree, "one", "1\n")
	if d, err := tree.Deliver(t.Context()); err != nil || d.Commit != c || d.PullRequest != "" || len(tt.proposed) != 0 {
		t.Errorf("delivery = %+v, %v; pull requests %q", d, err, tt.proposed)
	}
}

func TestTreePullRequestFails(t *testing.T) {
	for problem, later := range map[string]bool{
		"connection refused": true, "gh: Server Error (HTTP 502)": true, "gh: API rate limit exceeded (HTTP 403)": true,
		"gh: Validation Failed (HTTP 422)": false, "gh: Resource not accessible (HTTP 403)": false,
	} {
		tt := newTreeTest(t)
		tt.refusal = errors.New(problem)
		tree := tt.tree(treeJob(DeliverPullRequest))
		open(t, tree, true)
		c := commit(t, tree, "one", "1\n")
		tree.job.Ready = true
		if d, err := tree.Deliver(t.Context()); err == nil || errors.Is(err, ErrUnreachable) != later || d.Commit != c {
			t.Errorf("%s: %+v, %v; want another try %v", problem, d, err, later)
		}
	}
}

func TestTreeWithoutAChange(t *testing.T) {
	tt := newTreeTest(t)
	tree := tt.tree(treeJob(DeliverPush))
	open(t, tree, true)
	if d, err := tree.Deliver(t.Context()); err != nil || d != (Delivery{}) {
		t.Errorf("delivery = %+v, %v", d, err)
	}
	if got := tt.checkout.Git("for-each-ref", "refs/heads/job/"); got != "" {
		t.Errorf("the checkout got %s", got)
	}
	if _, err := tree.Close(t.Context()); err != nil {
		t.Fatal(err)
	}
	// Nothing was left, so the next attempt is a new start from what is there now.
	tt.checkout.Write("later", "x\n")
	tt.checkout.Commit("Later")
	tt.checkout.Git("push", "origin", "HEAD:main")
	tree = tt.tree(treeJob(DeliverPush))
	open(t, tree, true)
	assertRepoFile(t, tree.job.Dir, "later", "x\n")
}

func TestTreeRestartsItsOwnSetup(t *testing.T) {
	tt := newTreeTest(t)
	tree := tt.tree(treeJob(DeliverBranch))
	open(t, tree, true)
	writeRepoFile(t, tree.job.Dir, "half", "x", 0o644)
	base := tree.job.Base
	tt.checkout.Write("later", "x\n")
	tt.checkout.Commit("Later")
	tt.checkout.Git("push", "origin", "HEAD:main")
	tree = tt.again(t)
	open(t, tree, true)
	if _, err := os.Stat(filepath.Join(tree.job.Dir, "half")); !os.IsNotExist(err) || tree.job.Base != base {
		t.Errorf("the half setup is still there (%v), or the start moved from %s to %s", err, base, tree.job.Base)
	}
}

// Files that Git would not remove belong to whoever left them.
func TestTreeKeepsLeftFiles(t *testing.T) {
	tt := newTreeTest(t)
	tree := tt.tree(treeJob(DeliverBranch))
	open(t, tree, true)
	writeRepoFile(t, tree.job.Dir, "left", "x", 0o644)
	if left, err := tree.Close(t.Context()); left != tree.job.Dir || err != nil {
		t.Fatalf("close = %q, %v", left, err)
	}
	tree = tt.tree(treeJob(DeliverBranch))
	open(t, tree, false)
	open(t, tt.again(t), false)
	assertRepoFile(t, tree.job.Dir, "left", "x")
}

func TestTreeWithoutOrigin(t *testing.T) {
	tt := newTreeTest(t)
	away := tt.remote + ".away"
	move := func(from, to string) {
		t.Helper()
		if err := os.Rename(from, to); err != nil {
			t.Fatal(err)
		}
	}
	move(tt.remote, away)
	tree := tt.tree(treeJob(DeliverPush))
	if _, _, err := tree.Open(t.Context()); !errors.Is(err, ErrUnreachable) {
		t.Errorf("open: %v", err)
	}
	move(away, tt.remote)
	open(t, tree, true)
	c := commit(t, tree, "one", "1\n")
	move(tt.remote, away)
	if d, err := tree.Deliver(t.Context()); !errors.Is(err, ErrUnreachable) || d.Commit != c {
		t.Errorf("deliver = %+v, %v", d, err)
	}
	move(away, tt.remote)
	if _, err := tree.Deliver(t.Context()); err != nil {
		t.Errorf("deliver later: %v", err)
	}
}
