package jobs

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
)

// jobTree is the Tree of a job in the service's own copy of the repository.
type jobTree struct {
	repo  *Repo
	job   *Job
	dir   string // the job folder
	place Place
	// propose opens a pull request for the branch and returns its address. It
	// may be called again for the same branch.
	propose func(ctx context.Context, j *Job, branch string) (string, error)
	work    *Worktree
}

// Open implements Tree. What it finds is saved before anything is made, so an
// interrupted setup starts again from the same commit.
func (t *jobTree) Open(ctx context.Context) (Place, bool, error) {
	j := t.job
	if j.Base == "" {
		base, err := t.repo.Refresh(ctx)
		if err != nil {
			return Place{}, false, fmt.Errorf("%w: %w", ErrUnreachable, err)
		}
		fresh, err := t.repo.Renew(ctx, j.Settings.BranchPrefix, j.Number, base, t.place.Dir)
		if err != nil {
			return Place{}, false, err
		}
		j.Place, j.Base, j.Fresh = t.place, base, fresh
		if err := j.save(t.dir); err != nil {
			return Place{}, false, err
		}
	}
	if err := os.MkdirAll(j.Cache, 0o700); err != nil {
		return Place{}, false, err
	}
	if j.Temp != "" {
		if err := errors.Join(discardWorktreeFiles(j.Temp), os.MkdirAll(j.Temp, 0o700)); err != nil {
			return Place{}, false, err
		}
	}
	open := t.repo.Worktree
	if j.Fresh {
		open = t.repo.RestartWorktree
	}
	var err error
	t.work, err = open(ctx, j.Settings.BranchPrefix, j.Number, j.Base, j.Dir)
	return j.Place, j.Fresh, err
}

// worktree finds the worktree again after a restart of the service.
func (t *jobTree) worktree(ctx context.Context) (*Worktree, error) {
	if t.work == nil {
		w, err := t.repo.Worktree(ctx, t.job.Settings.BranchPrefix, t.job.Number, t.job.Base, t.job.Dir)
		if err != nil {
			return nil, err
		}
		t.work = w
	}
	return t.work, nil
}

// Commit implements Tree.
func (t *jobTree) Commit(ctx context.Context, message string) (string, error) {
	w, err := t.worktree(ctx)
	if err != nil {
		return "", err
	}
	return w.Commit(ctx, message)
}

// Dirty implements Tree.
func (t *jobTree) Dirty(ctx context.Context) (bool, error) {
	w, err := t.worktree(ctx)
	if err != nil {
		return false, err
	}
	return w.Dirty(ctx)
}

// Changed implements Tree.
func (t *jobTree) Changed(ctx context.Context) (bool, error) {
	w, err := t.worktree(ctx)
	if err != nil {
		return false, err
	}
	return w.Changed(ctx)
}

func (t *jobTree) export() string { return filepath.Join(t.dir, "export") }

// Export implements Tree. It replaces the export of an earlier round.
func (t *jobTree) Export(ctx context.Context) (string, error) {
	w, err := t.worktree(ctx)
	if err != nil {
		return "", err
	}
	commit, err := w.Head(ctx)
	if err != nil {
		return "", err
	}
	if err := discardWorktreeFiles(t.export()); err != nil {
		return "", err
	}
	if err := os.Mkdir(t.export(), 0o700); err != nil {
		return "", err
	}
	diff, err := w.Export(ctx, commit, filepath.Join(t.export(), "result"))
	if err != nil {
		return "", err
	}
	return t.export(), os.WriteFile(filepath.Join(t.export(), "change.diff"), diff, 0o600)
}

// Deliver implements Tree. A branch without a change is not worth a place.
func (t *jobTree) Deliver(ctx context.Context) (Delivery, error) {
	w, err := t.worktree(ctx)
	if err != nil {
		return Delivery{}, err
	}
	if changed, err := w.Changed(ctx); err != nil || !changed {
		return Delivery{}, err
	}
	commit, err := w.Head(ctx)
	if err != nil {
		return Delivery{}, err
	}
	d := Delivery{Branch: w.Branch, Commit: commit}
	mode := t.job.Settings.Deliver
	if err := w.Deliver(ctx, commit, mode); err != nil {
		return d, err
	}
	// Unfinished work stays a branch until a person has looked at it.
	if mode == DeliverPullRequest && t.job.Ready {
		if d.PullRequest, err = t.propose(ctx, t.job, w.Branch); err != nil && !refused(err) {
			err = fmt.Errorf("%w: %w", ErrUnreachable, err)
		}
	}
	return d, err
}

// Close implements Tree.
func (t *jobTree) Close(ctx context.Context) (string, error) {
	// Also when the worktree makes trouble.
	cleared := discardWorktreeFiles(t.export())
	if t.job.Temp != "" {
		cleared = errors.Join(cleared, discardWorktreeFiles(t.job.Temp))
	}
	w, err := t.worktree(ctx)
	if err = errors.Join(cleared, err); err != nil {
		return "", err
	}
	err = w.Remove(ctx)
	if refused := new(gitcmd.ExitError); errors.As(err, &refused) {
		return w.Path, nil
	}
	return "", err
}
