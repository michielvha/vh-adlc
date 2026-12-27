package jobs

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/michielvha/vh-adlc/internal/testrepo"
)

func TestRepoCommitsAndExportsTheJobTree(t *testing.T) {
	checkout, remote := repoFixture(t)
	base := checkout.Commit("upstream")
	checkout.Git("push", "origin", "HEAD:refs/heads/stable")
	checkout.Git("--git-dir="+remote, "symbolic-ref", "HEAD", "refs/heads/stable")
	checkout.Write("local-only", "unpublished")
	local := checkout.Commit("unpublished")
	checkout.Git("branch", "job/7", local)

	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("GIT_CONFIG_GLOBAL", filepath.Join(home, ".gitconfig"))
	hooks := filepath.Join(home, "hooks")
	writeRepoFile(t, hooks, "post-checkout", "#!/bin/sh\nexit 1\n", 0o755)
	writeRepoFile(t, hooks, "pre-commit", "#!/bin/sh\nexit 1\n", 0o755)
	writeRepoFile(t, home, ".gitconfig", "[core]\n\thooksPath = "+hooks+
		"\n[filter \"sample\"]\n\tclean = sed s/changed/filtered/g\n\trequired = true\n"+
		"[diff \"sample\"]\n\tcommand = false\n\ttextconv = false\n", 0o644)
	t.Setenv("GIT_CONFIG_COUNT", "1")
	t.Setenv("GIT_CONFIG_KEY_0", "commit.gpgSign")
	t.Setenv("GIT_CONFIG_VALUE_0", "true")

	repo, gotBase := openJobRepo(t, checkout)
	if gotBase != base {
		t.Fatalf("origin HEAD = %s, want %s", gotBase, base)
	}
	ctx := t.Context()
	path := filepath.Join(t.TempDir(), "work")
	job, err := repo.Worktree(ctx, "job/", 7, base, path)
	if err != nil {
		t.Fatal(err)
	}
	if !job.Fresh || job.Branch != "job/7" {
		t.Fatalf("fresh worktree = %+v", job)
	}
	if _, err := os.Stat(filepath.Join(path, "local-only")); !os.IsNotExist(err) {
		t.Fatalf("unpublished file visible in job worktree: %v", err)
	}

	writeRepoFile(t, path, ".gitattributes", "result.txt filter=sample diff=sample export-ignore export-subst ident text eol=crlf\n", 0o644)
	writeRepoFile(t, path, "result.txt", "changed $Format:%H$ $Id$\n", 0o755)
	writeRepoFile(t, filepath.Join(path, "docs", "examples"), "sample.txt", "nested\n", 0o644)
	if err := os.Symlink("docs/examples/sample.txt", filepath.Join(path, "sample-link")); err != nil {
		t.Fatal(err)
	}
	outside := filepath.Join(t.TempDir(), "login")
	writeRepoFile(t, filepath.Dir(outside), "login", "planted", 0o600)
	away := map[string]string{
		"absolute": outside, "chain": "absolute", "missing": "nowhere", "own": filepath.Join(path, "result.txt"),
		"docs/up": "../../change.diff",
	}
	for name, target := range away {
		if err := os.Symlink(target, filepath.Join(path, name)); err != nil {
			t.Fatal(err)
		}
	}
	commit, err := job.Commit(ctx, "Build result")
	if err != nil {
		t.Fatal(err)
	}
	if commit == base {
		t.Fatal("commit did not advance the job branch")
	}
	if again, err := job.Commit(ctx, "No changes"); err != nil || again != commit {
		t.Fatalf("unchanged commit = %s, %v", again, err)
	}

	writeRepoFile(t, path, "result.txt", "check changed the file\n", 0o755)
	if dirty, err := job.Dirty(ctx); err != nil || !dirty {
		t.Fatalf("check dirtied the worktree = %v, %v", dirty, err)
	}
	if err := job.Remove(ctx); err == nil {
		t.Fatal("removed a dirty worktree")
	}
	resumed, err := repo.Worktree(ctx, "job/", 7, base, path)
	if err != nil || resumed.Fresh {
		t.Fatalf("resumed worktree = %+v, %v", resumed, err)
	}
	assertRepoFile(t, path, "result.txt", "check changed the file\n")

	export := filepath.Join(t.TempDir(), "tree")
	change, err := job.Export(ctx, commit, export)
	if err != nil {
		t.Fatal(err)
	}
	assertRepoFile(t, export, "result.txt", "changed $Format:%H$ $Id$\n")
	assertRepoFile(t, export, "docs/examples/sample.txt", "nested\n")
	if target, err := os.Readlink(filepath.Join(export, "sample-link")); err != nil || target != "docs/examples/sample.txt" {
		t.Fatalf("exported symlink target = %q, %v", target, err)
	}
	for name, target := range away {
		// A link to such a link may stay, because it now ends at the text.
		b, err := os.ReadFile(filepath.Join(export, name))
		if err != nil || string(b) != target && (name != "chain" || string(b) != outside) {
			t.Errorf("a link that leads away: %s holds %q, %v; want its target %q", name, b, err, target)
		}
	}
	info, err := os.Stat(filepath.Join(export, "result.txt"))
	if err != nil || info.Mode().Perm()&0o111 == 0 {
		t.Fatalf("export did not preserve executable mode: %v, %v", info, err)
	}
	if !strings.Contains(string(change), "+changed $Format:%H$") || strings.Contains(string(change), "check changed") {
		t.Fatalf("change did not describe the committed result:\n%s", change)
	}
	if _, err := os.Stat(filepath.Join(export, ".git")); !os.IsNotExist(err) {
		t.Fatalf("export contains Git metadata: %v", err)
	}
	if err := job.Deliver(ctx, commit, DeliverBranch); err == nil {
		t.Fatal("delivered over an unrelated checkout branch")
	}
	if got := checkout.Git("rev-parse", "refs/heads/job/7"); got != local {
		t.Fatalf("unrelated checkout branch moved to %s", got)
	}
}

func TestRepoRefusesAnEmbeddedRepository(t *testing.T) {
	checkout, _ := repoFixture(t)
	repo, base := openJobRepo(t, checkout)
	path := filepath.Join(t.TempDir(), "work")
	job, err := repo.Worktree(t.Context(), "job/", 1, base, path)
	if err != nil {
		t.Fatal(err)
	}
	nested := testrepo.New(t)
	nested.Write("sample.txt", "nested\n")
	nested.Commit("Sample")
	if err := os.Rename(nested.Dir, filepath.Join(path, "nested")); err != nil {
		t.Fatal(err)
	}
	if commit, err := job.Commit(t.Context(), "Job result"); err == nil || !strings.Contains(err.Error(), "gitlink") {
		t.Errorf("committing an embedded repository = %s, %v", commit, err)
	}
	if head, err := job.Head(t.Context()); err != nil || head != base {
		t.Fatalf("branch after refused commit = %s, %v, want %s", head, err, base)
	}
	if err := os.RemoveAll(filepath.Join(path, "nested", ".git")); err != nil {
		t.Fatal(err)
	}
	commit, err := job.Commit(t.Context(), "Keep the nested files")
	if err != nil || commit == base {
		t.Fatalf("commit after removing nested Git metadata = %s, %v", commit, err)
	}
	got, err := repo.ReadFile(t.Context(), commit, "nested/sample.txt")
	if err != nil || string(got) != "nested\n" {
		t.Fatalf("committed nested file = %q, %v", got, err)
	}
}

func TestRepoRefusesPopulatedGitlinks(t *testing.T) {
	checkout, _ := repoFixture(t)
	nested := testrepo.New(t)
	nested.Write("sample.txt", "nested\n")
	nestedHead := nested.Commit("Sample")
	checkout.Git("update-index", "--add", "--cacheinfo", "160000,"+nestedHead+",nested")
	checkout.Git("commit", "-m", "Add gitlink")
	checkout.Git("push", "origin", "main")
	repo, base := openJobRepo(t, checkout)
	ctx := t.Context()
	path := filepath.Join(t.TempDir(), "work")
	job, err := repo.Worktree(ctx, "job/", 1, base, path)
	if err != nil {
		t.Fatal(err)
	}
	writeRepoFile(t, path, "result", "ready\n", 0o644)
	commit, err := job.Commit(ctx, "Result with unpopulated gitlink")
	if err != nil || commit == base {
		t.Fatalf("commit with unpopulated gitlink = %s, %v", commit, err)
	}
	if err := os.Remove(filepath.Join(path, "nested")); err != nil {
		t.Fatal(err)
	}
	if err := os.Rename(nested.Dir, filepath.Join(path, "nested")); err != nil {
		t.Fatal(err)
	}
	writeRepoFile(t, filepath.Join(path, "nested"), "sample.txt", "edited\n", 0o644)
	if dirty, err := job.Dirty(ctx); err == nil || !strings.Contains(err.Error(), "populated gitlink") {
		t.Errorf("dirty check with populated gitlink = %v, %v", dirty, err)
	}
	writeRepoFile(t, path, "result", "updated\n", 0o644)
	if head, err := job.Commit(ctx, "Result with populated gitlink"); err == nil || !strings.Contains(err.Error(), "populated gitlink") {
		t.Errorf("commit with populated gitlink = %s, %v", head, err)
	}
	if head, err := job.Head(ctx); err != nil || head != commit {
		t.Fatalf("branch after refused commit = %s, %v, want %s", head, err, commit)
	}
	if err := os.Rename(filepath.Join(path, "nested"), nested.Dir); err != nil {
		t.Fatal(err)
	}
	if head, err := job.Commit(ctx, "Remove gitlink"); err != nil || head == commit {
		t.Fatalf("commit removing gitlink = %s, %v", head, err)
	}
}

func TestRepoRestartsInterruptedSetup(t *testing.T) {
	for _, stage := range []string{"creating worktree", "running setup", "missing .git", "read-only setup directory"} {
		t.Run(stage, func(t *testing.T) {
			ctx := t.Context()
			checkout, _ := repoFixture(t)
			repo, base := openJobRepo(t, checkout)
			path := filepath.Join(t.TempDir(), "work")
			if stage == "creating worktree" {
				// Git has linked the branch but has yet to finish writing the index.
				checkout.Git("--git-dir="+repo.dir, "worktree", "add", "--no-checkout", "--lock", "--reason", "initializing", "-b", "job/1", path, base)
				index := checkout.Git("-C", path, "rev-parse", "--path-format=absolute", "--git-path", "index")
				writeRepoFile(t, filepath.Dir(index), "index.lock", "partial index", 0o644)
			} else {
				if _, err := repo.Worktree(ctx, "job/", 1, base, path); err != nil {
					t.Fatal(err)
				}
				writeRepoFile(t, path, "README.md", "setup changed this\n", 0o644)
			}
			writeRepoFile(t, path, "partial", "interrupted\n", 0o644)
			switch stage {
			case "missing .git":
				if err := os.Remove(filepath.Join(path, ".git")); err != nil {
					t.Fatal(err)
				}
			case "read-only setup directory":
				cache := filepath.Join(path, "cache")
				writeRepoFile(t, cache, "partial", "interrupted\n", 0o444)
				if err := os.Chmod(cache, 0o500); err != nil {
					t.Fatal(err)
				}
				t.Cleanup(func() {
					if err := os.Chmod(cache, 0o700); err != nil && !errors.Is(err, os.ErrNotExist) {
						t.Error(err)
					}
				})
			}
			job, err := repo.RestartWorktree(ctx, "job/", 1, base, path)
			if err != nil || !job.Fresh {
				t.Fatalf("restart after interruption = %+v, %v, want a fresh worktree", job, err)
			}
			assertRepoFile(t, path, "README.md", "Base\n")
			if _, err := os.Lstat(filepath.Join(path, "partial")); !errors.Is(err, os.ErrNotExist) {
				t.Fatalf("interrupted step's file remains: %v", err)
			}
			writeRepoFile(t, path, "result", "ready\n", 0o644)
			head, err := job.Commit(ctx, "Result")
			if err != nil || head == base {
				t.Fatalf("commit after restart = %s, %v", head, err)
			}
			if _, err := repo.RestartWorktree(ctx, "job/", 1, base, path); err == nil {
				t.Fatal("restarted setup after the job branch advanced")
			}
			if got, err := job.Head(ctx); err != nil || got != head {
				t.Fatalf("advanced branch head = %s, %v, want %s", got, err, head)
			}
			assertRepoFile(t, path, "result", "ready\n")
		})
	}
}

func TestRepoRecreatesAMissingWorktree(t *testing.T) {
	ctx := t.Context()
	checkout, _ := repoFixture(t)
	repo, base := openJobRepo(t, checkout)
	path := filepath.Join(t.TempDir(), "work")
	job, err := repo.Worktree(ctx, "job/", 1, base, path)
	if err != nil {
		t.Fatal(err)
	}
	writeRepoFile(t, path, "result", "kept\n", 0o644)
	commit, err := job.Commit(ctx, "Keep result")
	if err != nil {
		t.Fatal(err)
	}
	if err := os.RemoveAll(path); err != nil {
		t.Fatal(err)
	}
	job, err = repo.Worktree(ctx, "job/", 1, base, path)
	if err != nil || job.Fresh {
		t.Fatalf("recreating a missing worktree = %+v, %v", job, err)
	}
	if head, err := job.Head(ctx); err != nil || head != commit {
		t.Fatalf("recreated branch head = %s, %v, want %s", head, err, commit)
	}
	assertRepoFile(t, path, "result", "kept\n")

	if err := job.Remove(ctx); err != nil {
		t.Fatal(err)
	}
	for i, state := range []string{"partial checkout", "missing directory"} {
		t.Run(state, func(t *testing.T) {
			path := filepath.Join(t.TempDir(), "retry")
			// Git has linked the branch but has yet to check out its files.
			branch := "job/" + strconv.Itoa(i+2)
			checkout.Git("--git-dir="+repo.dir, "worktree", "add", "--no-checkout", "--lock", "--reason", "initializing", "-b", branch, path, commit)
			if state == "missing directory" {
				if err := os.RemoveAll(path); err != nil {
					t.Fatal(err)
				}
			}
			retry, err := repo.Worktree(ctx, "job/", i+2, base, path)
			if err != nil || retry.Fresh {
				t.Fatalf("recreating interrupted checkout = %+v, %v", retry, err)
			}
			if head, err := retry.Head(ctx); err != nil || head != commit {
				t.Fatalf("recreated branch head = %s, %v, want %s", head, err, commit)
			}
			assertRepoFile(t, path, "result", "kept\n")
			if err := retry.Remove(ctx); err != nil {
				t.Fatal(err)
			}
		})
	}
}

func TestRepoResumesWithAnInterruptedIndexWrite(t *testing.T) {
	ctx := t.Context()
	checkout, _ := repoFixture(t)
	repo, base := openJobRepo(t, checkout)
	path := filepath.Join(t.TempDir(), "work")
	if _, err := repo.Worktree(ctx, "job/", 1, base, path); err != nil {
		t.Fatal(err)
	}
	writeRepoFile(t, path, "result", "kept\n", 0o644)
	index := checkout.Git("-C", path, "rev-parse", "--path-format=absolute", "--git-path", "index")
	writeRepoFile(t, filepath.Dir(index), "index.lock", "interrupted write", 0o644)

	job, err := repo.Worktree(ctx, "job/", 1, base, path)
	if err != nil || job.Fresh {
		t.Fatalf("reopening the worktree = %+v, %v", job, err)
	}
	head, err := job.Commit(ctx, "Keep the existing files")
	if err != nil || head == base {
		t.Fatalf("commit after interruption = %s, %v", head, err)
	}
	got, err := repo.ReadFile(ctx, head, "result")
	if err != nil || string(got) != "kept\n" {
		t.Fatalf("committed result = %q, %v", got, err)
	}
}

func TestRepoCommitCancellationReleasesTheIndexLock(t *testing.T) {
	ctx := t.Context()
	checkout, _ := repoFixture(t)
	repo, base := openJobRepo(t, checkout)
	path := filepath.Join(t.TempDir(), "work")
	job, err := repo.Worktree(ctx, "job/", 1, base, path)
	if err != nil {
		t.Fatal(err)
	}
	checkout.Git("--git-dir="+repo.dir, "config", "filter.wait.clean", `: > ready && exec sleep 5`)
	writeRepoFile(t, path, ".gitattributes", "result filter=wait\n", 0o644)
	writeRepoFile(t, path, "result", "kept\n", 0o644)
	index := checkout.Git("-C", path, "rev-parse", "--path-format=absolute", "--git-path", "index")

	cancelCtx, cancel := context.WithCancel(ctx)
	defer cancel()
	done := make(chan error, 1)
	go func() {
		_, err := job.Commit(cancelCtx, "Interrupted")
		done <- err
	}()
	deadline := time.NewTimer(5 * time.Second)
	defer deadline.Stop()
	poll := time.NewTicker(5 * time.Millisecond)
	defer poll.Stop()
	for {
		if _, err := os.Stat(filepath.Join(path, "ready")); err == nil {
			break
		}
		select {
		case err := <-done:
			t.Fatalf("commit exited before starting the filter: %v", err)
		case <-deadline.C:
			cancel()
			t.Fatalf("filter did not start: %v", <-done)
		case <-poll.C:
		}
	}
	_, lockErr := os.Stat(index + ".lock")
	cancel()
	if err := <-done; !errors.Is(err, context.Canceled) {
		t.Fatalf("canceled commit = %v", err)
	}
	if lockErr != nil {
		t.Fatalf("Git did not hold the index lock at cancellation: %v", lockErr)
	}
	checkout.Git("--git-dir="+repo.dir, "config", "--unset", "filter.wait.clean")
	if err := os.Remove(filepath.Join(path, "ready")); err != nil {
		t.Fatal(err)
	}
	head, err := job.Commit(ctx, "Keep the result")
	if err != nil || head == base {
		t.Fatalf("commit after cancellation = %s, %v", head, err)
	}
}

func TestRepoUsesSymlinkedStateDirectory(t *testing.T) {
	checkout, _ := repoFixture(t)
	ctx := t.Context()
	actual := t.TempDir()
	state := filepath.Join(t.TempDir(), "state")
	if err := os.Symlink(actual, state); err != nil {
		t.Fatal(err)
	}
	copyPath := filepath.Join(state, "copies", "repo.git")
	repo, err := OpenRepo(ctx, copyPath, checkout.Dir)
	if err != nil {
		t.Fatal(err)
	}
	base, err := repo.Refresh(ctx)
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(state, "worktrees", "job-1")
	if _, err := repo.Worktree(ctx, "job/", 1, base, path); err != nil {
		t.Fatal(err)
	}
	repo, err = OpenRepo(ctx, copyPath, checkout.Dir)
	if err != nil {
		t.Fatal(err)
	}
	job, err := repo.Worktree(ctx, "job/", 1, base, path)
	if err != nil || job.Fresh {
		t.Fatalf("reopened worktree = %+v, %v", job, err)
	}
	if dirty, err := job.Dirty(ctx); err != nil || dirty {
		t.Fatalf("reopened worktree dirty = %v, %v", dirty, err)
	}
}

func TestRepoRefusesChangedOriginWithRecoveryContext(t *testing.T) {
	checkout, _ := repoFixture(t)
	repo, _ := openJobRepo(t, checkout)
	checkout.Git("remote", "set-url", "origin", filepath.Join(t.TempDir(), "different-origin"))
	_, err := OpenRepo(t.Context(), repo.dir, checkout.Dir)
	if err == nil || !strings.Contains(err.Error(), repo.dir) || !strings.Contains(err.Error(), "undelivered branches") {
		t.Fatalf("changed origin error = %v", err)
	}
}

func TestRepoRefreshCancelsWaitingTransport(t *testing.T) {
	t.Run("cancel transport", func(t *testing.T) { testRepoRefreshCancellation(t, false) })
	t.Run("cancel queued refresh", func(t *testing.T) { testRepoRefreshCancellation(t, true) })
}

func TestRepoRefreshSucceedsWhenTransportLeavesStderrOpen(t *testing.T) {
	checkout, remote := repoFixture(t)
	want := checkout.Git("rev-parse", "HEAD")
	checkout.Git("remote", "set-url", "origin", "ssh://example.invalid/repo")
	dir := t.TempDir()
	writeRepoFile(t, dir, "ssh", `#!/bin/sh
set -eu
(sleep 3 && : > "$JOB_TEST_FINISHED") </dev/null >/dev/null &
exec git upload-pack "$JOB_TEST_REMOTE"
`, 0o755)
	t.Setenv("JOB_TEST_REMOTE", remote)
	finished := filepath.Join(dir, "finished")
	t.Setenv("JOB_TEST_FINISHED", finished)
	t.Setenv("JOB_TEST_SSH", filepath.Join(dir, "ssh"))
	t.Setenv("GIT_SSH_COMMAND", `exec "$JOB_TEST_SSH"`)
	t.Setenv("GIT_SSH_VARIANT", "ssh")
	repo, err := OpenRepo(t.Context(), filepath.Join(dir, "repo.git"), checkout.Dir)
	if err != nil {
		t.Fatal(err)
	}
	got, err := repo.Refresh(t.Context())
	for deadline := time.Now().Add(4 * time.Second); ; {
		if _, err := os.Stat(finished); err == nil {
			break
		}
		if time.Now().After(deadline) {
			t.Fatal("transport child did not finish")
		}
		time.Sleep(5 * time.Millisecond)
	}
	if err != nil || got != want {
		t.Fatalf("refresh with inherited stderr = %s, %v, want %s", got, err, want)
	}
}

func testRepoRefreshCancellation(t *testing.T, queue bool) {
	t.Helper()
	checkout, _ := repoFixture(t)
	checkout.Git("remote", "set-url", "origin", "ssh://example.invalid/repo")
	dir := t.TempDir()
	ready := filepath.Join(dir, "ready")
	writeRepoFile(t, dir, "ssh", "#!/bin/sh\nset -eu\ntrap '' TERM\nprintf '%s\\n' started >> \"$JOB_TEST_READY\"\nexec sleep 4\n", 0o755)
	t.Setenv("JOB_TEST_READY", ready)
	t.Setenv("JOB_TEST_SSH", filepath.Join(dir, "ssh"))
	t.Setenv("GIT_SSH_COMMAND", `exec "$JOB_TEST_SSH"`)
	t.Setenv("GIT_SSH_VARIANT", "ssh")
	repo, err := OpenRepo(t.Context(), filepath.Join(dir, "repo.git"), checkout.Dir)
	if err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()
	done := make(chan error, 1)
	go func() {
		_, err := repo.Refresh(ctx)
		done <- err
	}()
	deadline := time.NewTimer(5 * time.Second)
	defer deadline.Stop()
	readyPoll := time.NewTicker(5 * time.Millisecond)
	defer readyPoll.Stop()
	for {
		if _, err := os.Stat(ready); !errors.Is(err, os.ErrNotExist) {
			if err != nil {
				t.Error(err)
			}
			break
		}
		select {
		case err := <-done:
			t.Fatalf("fetch exited before starting SSH: %v", err)
		case <-deadline.C:
			cancel()
			t.Fatalf("SSH did not start: %v", <-done)
		case <-readyPoll.C:
		}
	}
	if queue {
		queued, cancelQueued := context.WithTimeout(t.Context(), 500*time.Millisecond)
		defer cancelQueued()
		if _, err := repo.Refresh(queued); !errors.Is(err, context.DeadlineExceeded) {
			t.Errorf("queued refresh error = %v, want deadline exceeded", err)
		}
		if body, err := os.ReadFile(ready); err != nil || string(body) != "started\n" {
			t.Errorf("concurrent fetches started SSH: %q, %v", body, err)
		}
	}
	start := time.Now()
	cancel()
	err = <-done
	if elapsed := time.Since(start); elapsed >= 2*time.Second || !errors.Is(err, context.Canceled) {
		t.Fatalf("canceled fetch returned after %v with %v", elapsed, err)
	}
}

func TestRepoReadsOriginThroughHostConfiguration(t *testing.T) {
	checkout, remote := repoFixture(t)
	want := checkout.Git("rev-parse", "HEAD")
	alias := filepath.Join(t.TempDir(), "alias")
	checkout.Git("remote", "set-url", "origin", alias)
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("GIT_CONFIG_GLOBAL", filepath.Join(home, ".gitconfig"))
	writeRepoFile(t, home, ".gitconfig", "[url \""+remote+"\"]\n\tinsteadOf = "+alias+
		"\n[push]\n\tpushOption = inherited-option\n", 0o644)

	repo, base := openJobRepo(t, checkout)
	if base != want {
		t.Fatalf("origin HEAD = %s, want %s", base, want)
	}
	config, err := os.ReadFile(filepath.Join(repo.dir, "config"))
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(config), alias) || strings.Contains(string(config), remote) {
		t.Fatal("the service copy contains the transport URL")
	}
	body, err := repo.ReadFile(t.Context(), base, "README.md")
	if err != nil || string(body) != "Base\n" {
		t.Fatalf("file at origin HEAD = %q, %v", body, err)
	}

	ctx := t.Context()
	path := filepath.Join(t.TempDir(), "work")
	job, err := repo.Worktree(ctx, "job/", 1, base, path)
	if err != nil {
		t.Fatal(err)
	}
	for _, content := range []string{"first\n", "second\n"} {
		writeRepoFile(t, path, "result.txt", content, 0o644)
		commit, err := job.Commit(ctx, "Result")
		if err != nil {
			t.Fatal(err)
		}
		if err := job.Deliver(ctx, commit, DeliverPush); err != nil {
			t.Fatal(err)
		}
		if got := checkout.Git("--git-dir="+remote, "show", "refs/heads/job/1:result.txt"); got != strings.TrimSpace(content) {
			t.Fatalf("pushed content = %q, want %q", got, content)
		}
	}
}

func TestRepoDeliversToSeparatePushURL(t *testing.T) {
	checkout, fetchRemote := repoFixture(t)
	_, pushRemote := repoFixture(t)
	checkout.Git("remote", "set-url", "--push", "origin", pushRemote)
	ctx := t.Context()
	repo, base := openJobRepo(t, checkout)
	path := filepath.Join(t.TempDir(), "work")
	job, err := repo.Worktree(ctx, "job/", 1, base, path)
	if err != nil {
		t.Fatal(err)
	}
	writeRepoFile(t, path, "result", "ready\n", 0o644)
	commit, err := job.Commit(ctx, "Result")
	if err != nil {
		t.Fatal(err)
	}
	if err := job.Deliver(ctx, commit, DeliverPush); err != nil {
		t.Fatal(err)
	}
	for remote, want := range map[string]string{fetchRemote: "", pushRemote: commit} {
		if got := checkout.Git("--git-dir="+remote, "for-each-ref", "--format=%(objectname)", "refs/heads/job/1"); got != want {
			t.Errorf("branch at %s = %s, want %s", remote, got, want)
		}
	}
}

func TestRepoDelivery(t *testing.T) {
	for _, tc := range []struct {
		name      string
		mode      string
		conflict  string
		wantPush  bool
		wantError bool
	}{
		{name: "branch", mode: DeliverBranch},
		{name: "push", mode: DeliverPush, wantPush: true},
		{name: "pull request", mode: DeliverPullRequest, wantPush: true},
		{name: "checkout conflict", mode: DeliverPullRequest, conflict: "checkout", wantError: true},
		{name: "remote conflict", mode: DeliverPullRequest, conflict: "remote", wantError: true},
		{name: "wrong commit", mode: DeliverPush, conflict: "commit", wantError: true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			checkout, remote := repoFixture(t)
			ctx := t.Context()
			repo, base := openJobRepo(t, checkout)
			path := filepath.Join(t.TempDir(), "work")
			job, err := repo.Worktree(ctx, "job/", 1, base, path)
			if err != nil {
				t.Fatal(err)
			}
			writeRepoFile(t, path, "result.txt", "ready\n", 0o644)
			commit, err := job.Commit(ctx, "Result")
			if err != nil {
				t.Fatal(err)
			}
			result := commit
			ref := "refs/heads/job/1"
			wantLocal, wantRemote := commit, ""
			switch tc.conflict {
			case "checkout", "remote":
				checkout.Write("collision", "different work\n")
				unrelated := checkout.Commit("Unrelated")
				if tc.conflict == "checkout" {
					checkout.Git("branch", "job/1", unrelated)
					wantLocal = unrelated
				} else {
					checkout.Git("push", "origin", "HEAD:"+ref)
					wantRemote = unrelated
				}
			case "commit":
				result = base
				wantLocal = ""
			}
			if tc.wantPush {
				wantRemote = commit
			}

			err = job.Deliver(ctx, result, tc.mode)
			if (err != nil) != tc.wantError || errors.Is(err, ErrUnreachable) {
				t.Fatalf("deliver error = %v, want error %v", err, tc.wantError)
			}
			if local := checkout.Git("for-each-ref", "--format=%(objectname)", ref); local != wantLocal {
				t.Fatalf("checkout head = %s, want %s", local, wantLocal)
			}
			if head := checkout.Git("--git-dir="+remote, "for-each-ref", "--format=%(objectname)", ref); head != wantRemote {
				t.Fatalf("remote head = %s, want %s", head, wantRemote)
			}
			if main := checkout.Git("--git-dir="+remote, "rev-parse", "refs/heads/main"); main != base {
				t.Fatalf("remote main moved to %s", main)
			}
			if err := job.Remove(ctx); err != nil {
				t.Fatal(err)
			}
			if _, err := os.Stat(path); !os.IsNotExist(err) {
				t.Fatalf("clean worktree still exists: %v", err)
			}
			retry, err := repo.Worktree(ctx, "job/", 1, base, path)
			if err != nil || retry.Fresh {
				t.Fatalf("replacement worktree = %+v, %v", retry, err)
			}
			assertRepoFile(t, path, "result.txt", "ready\n")
		})
	}
}

func repoFixture(t *testing.T) (*testrepo.Repo, string) {
	t.Helper()
	checkout := testrepo.New(t)
	checkout.Write("README.md", "Base\n")
	checkout.Commit("Base")
	return checkout, checkout.AddRemote()
}

func openJobRepo(t *testing.T, checkout *testrepo.Repo) (*Repo, string) {
	t.Helper()
	copyPath := filepath.Join(t.TempDir(), "repo.git")
	repo, err := OpenRepo(t.Context(), copyPath, checkout.Dir)
	if err != nil {
		t.Fatal(err)
	}
	base, err := repo.Refresh(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	return repo, base
}

func writeRepoFile(t *testing.T, dir, name, content string, mode os.FileMode) {
	t.Helper()
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, name), []byte(content), mode); err != nil {
		t.Fatal(err)
	}
}

func assertRepoFile(t *testing.T, dir, name, want string) {
	t.Helper()
	got, err := os.ReadFile(filepath.Join(dir, name))
	if err != nil || string(got) != want {
		t.Fatalf("%s = %q, %v, want %q", name, got, err, want)
	}
}

// A branch that the service did not make, or that somebody moved, stays as it
// is in both places.
func TestRepoLeavesOtherBranchesAlone(t *testing.T) {
	const ref = "refs/heads/job/1"
	for _, where := range []string{"checkout", "origin"} {
		for _, at := range []string{"start", "result", "after a delivery", "deleted"} {
			t.Run(where+" "+at, func(t *testing.T) {
				checkout, remote := repoFixture(t)
				ctx := t.Context()
				repo, base := openJobRepo(t, checkout)
				path := filepath.Join(t.TempDir(), "work")
				job, err := repo.Worktree(ctx, "job/", 1, base, path)
				if err != nil {
					t.Fatal(err)
				}
				work := func(content string) string {
					t.Helper()
					writeRepoFile(t, path, "result", content, 0o644)
					c, err := job.Commit(ctx, "Result")
					if err != nil {
						t.Fatal(err)
					}
					return c
				}
				set := func(commit string) {
					t.Helper()
					if where == "checkout" {
						checkout.Git("update-ref", ref, commit)
					} else {
						checkout.Git("fetch", repo.dir, "+refs/heads/*:refs/scratch/*")
						checkout.Git("push", "--force", "origin", commit+":"+ref)
					}
				}
				commit := work("one\n")
				want, refused := commit, true
				switch at {
				case "start":
					set(base)
					want = base
				case "result":
					checkout.Git("fetch", repo.dir, commit)
					set(commit)
				default:
					if err := job.Deliver(ctx, commit, DeliverPush); err != nil {
						t.Fatal(err)
					}
					if at == "deleted" {
						if where == "checkout" {
							checkout.Git("update-ref", "-d", ref)
						} else {
							checkout.Git("push", "origin", ":"+ref)
						}
						refused = false
					} else {
						want = checkout.Git("commit-tree", "-p", commit, "-m", "By a person", commit+"^{tree}")
						set(want)
					}
					commit = work("two\n")
					if at == "deleted" {
						want = commit
					}
				}
				err = job.Deliver(ctx, commit, DeliverPush)
				if (err != nil) != refused || errors.Is(err, ErrUnreachable) {
					t.Errorf("deliver = %v, want refused %v", err, refused)
				}
				got := checkout.Git("for-each-ref", "--format=%(objectname)", ref)
				if where == "origin" {
					got = checkout.Git("--git-dir="+remote, "for-each-ref", "--format=%(objectname)", ref)
				}
				if got != want {
					t.Errorf("the branch is at %s, want %s", got, want)
				}
			})
		}
	}
}

// A crash between moving a branch and recording it leaves the service's own
// branch, which it knows again.
func TestRepoDeliversAfterACrash(t *testing.T) {
	checkout, _ := repoFixture(t)
	ctx := t.Context()
	repo, base := openJobRepo(t, checkout)
	path := filepath.Join(t.TempDir(), "work")
	job, err := repo.Worktree(ctx, "job/", 1, base, path)
	if err != nil {
		t.Fatal(err)
	}
	writeRepoFile(t, path, "result", "one\n", 0o644)
	commit, err := job.Commit(ctx, "Result")
	if err != nil {
		t.Fatal(err)
	}
	if err := job.Deliver(ctx, commit, DeliverPush); err != nil {
		t.Fatal(err)
	}
	for _, where := range []string{"checkout", "origin"} {
		if _, err := repoGit(ctx, repo.dir, false, "update-ref", "-d", job.record("delivered", where)); err != nil {
			t.Fatal(err)
		}
	}
	if err := job.Deliver(ctx, commit, DeliverPush); err != nil {
		t.Errorf("the service does not know its own branch: %v", err)
	}
}

func TestTransportLimit(t *testing.T) {
	checkout, _ := repoFixture(t)
	checkout.Git("remote", "set-url", "origin", "ssh://git@example.test/o/r.git")
	dir := t.TempDir()
	writeRepoFile(t, dir, "ssh", "#!/bin/sh\nexec sleep 30\n", 0o755)
	t.Setenv("GIT_SSH", filepath.Join(dir, "ssh"))
	t.Setenv("GIT_SSH_VARIANT", "ssh")
	repo, err := OpenRepo(t.Context(), filepath.Join(dir, "repo.git"), checkout.Dir)
	if err != nil {
		t.Fatal(err)
	}
	old := transportLimit
	transportLimit = 200 * time.Millisecond
	defer func() { transportLimit = old }()
	begin := time.Now()
	if _, err := repo.Refresh(t.Context()); !errors.Is(err, context.DeadlineExceeded) || time.Since(begin) > 15*time.Second {
		t.Errorf("after %v: %v", time.Since(begin), err)
	}
}
