package clean

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
)

// Siblings is the directory that holds a repository's main checkout and the
// paths of the repository's worktrees, which clean never removes.
type Siblings struct {
	Dir       string
	Main      string
	Worktrees []string
}

// siblingDirectory reads git worktree list in the repository. The first record
// is the main worktree; its parent is the sibling directory. A bare main
// worktree has none, and neither has a parent that is the scanned /tmp or lies
// inside the temp base, so no path is planned by two rule sets. Each of those
// returns an empty Siblings and the reason.
func siblingDirectory(ctx context.Context, g gitcmd.Git, tmp, tempBase string) (Siblings, string, error) {
	out, err := g.Run(ctx, "worktree", "list", "--porcelain", "-z")
	if err != nil {
		return Siblings{}, "", fmt.Errorf("listing the worktrees: %w", err)
	}
	var s Siblings
	bare := false
	for _, field := range gitcmd.SplitZ(out) {
		switch {
		case strings.HasPrefix(field, "worktree "):
			path := filepath.Clean(strings.TrimPrefix(field, "worktree "))
			if s.Main == "" {
				s.Main = path
			}
			s.Worktrees = append(s.Worktrees, path)
		case field == "bare" && len(s.Worktrees) == 1:
			bare = true // the main worktree's record, which comes first
		}
	}
	switch {
	case s.Main == "":
		return Siblings{}, "git worktree list named no main worktree", nil
	case bare:
		return Siblings{}, "the repository is bare, so no folder holds its checkout", nil
	}
	main, err := mainCheckout(ctx, g, s.Main)
	if err != nil {
		return Siblings{}, "", err
	}
	if main == "" {
		return Siblings{}, "the main checkout cannot be located: its Git directory is kept apart from it", nil
	}
	s.Main = main
	dir := filepath.Dir(s.Main)
	switch {
	case sameDir(dir, tmp):
		return Siblings{}, fmt.Sprintf("the repository sits directly in %s, which the /tmp rules already scan", tmp), nil
	case insideDir(dir, tempBase):
		return Siblings{}, fmt.Sprintf("the repository sits inside the temp base %s", tempBase), nil
	}
	s.Dir = dir
	return s, "", nil
}

// mainCheckout confirms the main checkout. With a separate Git directory, git
// worktree list names the Git directory's parent, so the checkout clean runs
// in counts when its .git file points straight at the common directory, and
// otherwise the listed path counts only when its .git is that common
// directory and it holds something besides it. An empty result means the
// checkout cannot be located.
func mainCheckout(ctx context.Context, g gitcmd.Git, listed string) (string, error) {
	common, err := g.Output(ctx, "rev-parse", "--path-format=absolute", "--git-common-dir")
	if err != nil {
		return "", fmt.Errorf("reading the common Git directory: %w", err)
	}
	if top, err := g.Output(ctx, "rev-parse", "--show-toplevel"); err == nil {
		if b, err := os.ReadFile(filepath.Join(top, ".git")); err == nil {
			if target, ok := strings.CutPrefix(strings.TrimSpace(string(b)), "gitdir: "); ok {
				if !filepath.IsAbs(target) {
					target = filepath.Join(top, target)
				}
				if sameDir(target, common) {
					return filepath.Clean(top), nil
				}
			}
		}
	}
	info, err := os.Lstat(filepath.Join(listed, ".git"))
	if err != nil || !info.IsDir() || !sameDir(filepath.Join(listed, ".git"), common) {
		return "", nil
	}
	entries, err := os.ReadDir(listed)
	if err != nil {
		return "", nil
	}
	for _, e := range entries {
		if e.Name() != ".git" {
			return listed, nil
		}
	}
	return "", nil
}

// sameDir compares two directories after resolving symlinks, falling back to
// the cleaned paths when one cannot be resolved.
func sameDir(a, b string) bool {
	return resolved(a) == resolved(b)
}

// insideDir reports a path at or below dir, after resolving symlinks.
func insideDir(path, dir string) bool {
	return within(resolved(path), resolved(dir))
}

func resolved(p string) string {
	if r, err := filepath.EvalSymlinks(p); err == nil {
		return r
	}
	return filepath.Clean(p)
}
