package clean

import (
	"context"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/report"
)

// Siblings is the directory that holds a repository's main checkout and the
// paths of the repository's worktrees, which clean never removes.
type Siblings struct {
	Dir       string
	Main      string
	Worktrees []string
	// TempBase is never a sibling, and neither is anything holding it.
	TempBase string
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
// directory and it holds one of the top-level names its HEAD tracks, or HEAD
// tracks none. An empty result means the checkout cannot be located.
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
	if _, err := g.Output(ctx, "--git-dir="+common, "rev-parse", "--verify", "-q", "HEAD^{tree}"); err != nil {
		return listed, nil // an unborn HEAD tracks nothing to check
	}
	out, err := g.Run(ctx, "--git-dir="+common, "ls-tree", "--name-only", "-z", "HEAD")
	if err != nil {
		return "", nil
	}
	names := gitcmd.SplitZ(out)
	if len(names) == 0 {
		return listed, nil
	}
	for _, name := range names {
		if _, err := os.Lstat(filepath.Join(listed, name)); err == nil {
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

// beforeSiblingRemoval, when set by a test, runs between the plan and each
// sibling removal.
var beforeSiblingRemoval func(Item)

// planSiblings decides every name in the sibling directory a rule matches,
// the first matching rule winning, or with Entries every entry inside the
// matched directory. It changes nothing.
func planSiblings(h FileHost, use usage, sib Siblings, rules []SiblingRule, olderThan time.Duration) filePlan {
	var plan filePlan
	if sib.Dir == "" || len(rules) == 0 {
		return plan
	}
	names, err := os.ReadDir(sib.Dir)
	if err != nil {
		return plan
	}
	for _, e := range names {
		rule, ok := matchSibling(rules, e.Name())
		if !ok {
			continue
		}
		full := filepath.Join(sib.Dir, e.Name())
		if sib.holdsTempBase(full) {
			continue // as the /tmp scan skips it
		}
		age := max(rule.MaxAge, olderThan)
		it := Item{Kind: KindSibling, Name: full, Rule: rule.Glob}
		if !rule.Entries {
			plan.decideSibling(h, use, sib, it, age)
			continue
		}
		info, err := os.Lstat(full)
		if err != nil {
			continue
		}
		reason := ""
		switch {
		case info.Mode()&fs.ModeSymlink != 0:
			reason = ReasonSymlink
		case !info.IsDir():
			reason = ReasonNotADirectory
		case h.Owner(full, info) != h.UID:
			reason = ReasonOtherOwner
		}
		if reason == "" {
			reason = sib.protects(full)
		}
		if reason != "" {
			it.Reason = reason
			plan.Keep = append(plan.Keep, it)
			continue
		}
		inner, err := os.ReadDir(full)
		if err != nil {
			it.Reason = ReasonUnreadable
			plan.Keep = append(plan.Keep, it)
			continue
		}
		// The matched directory itself mounted, or held by a process or a
		// container, protects everything in it.
		held := ""
		switch {
		case use.mountedAt(full):
			held = ReasonMountPoint
		case use.holdsExactly(full):
			held = ReasonInUse
		}
		for _, entry := range inner {
			child := Item{Kind: KindSiblingEntry, Name: filepath.Join(full, entry.Name()), Rule: rule.Glob}
			if held != "" {
				child.Reason = held
				plan.Keep = append(plan.Keep, child)
				continue
			}
			plan.decideSibling(h, use, sib, child, age)
		}
	}
	return plan
}

func matchSibling(rules []SiblingRule, name string) (SiblingRule, bool) {
	for _, r := range rules {
		if ok, err := path.Match(r.Glob, name); err == nil && ok {
			return r, true
		}
	}
	return SiblingRule{}, false
}

// decideSibling keeps the repository, its worktrees and any Git repository,
// then applies the checks every file entry gets.
func (p *filePlan) decideSibling(h FileHost, use usage, sib Siblings, it Item, age time.Duration) {
	info, err := os.Lstat(it.Name)
	if err != nil {
		return // gone since the listing
	}
	keep := func(reason string) {
		it.Reason = reason
		p.Keep = append(p.Keep, it)
	}
	if sib.holdsTempBase(it.Name) {
		return
	}
	if info.Mode()&fs.ModeSymlink == 0 {
		if reason := sib.protects(it.Name); reason != "" {
			keep(reason)
			return
		}
		// Unreadable content counts only after the other user, mount and
		// in-use checks, which decide reports first.
		if h.Owner(it.Name, info) == h.UID && !use.mountedIn(it.Name) && !use.holds(it.Name) && !readableTree(it.Name) {
			keep(ReasonUnreadable)
			return
		}
	}
	p.decide(h, use, it, info, age)
}

// readableTree reports whether the user can read every file and folder under
// path, without following symlinks. A sibling holding anything the user
// cannot read is kept whole, as Design says; the /tmp rules keep only an
// unreadable folder.
func readableTree(path string) bool {
	err := filepath.WalkDir(path, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.Type()&fs.ModeSymlink != 0 {
			return nil
		}
		return syscall.Access(p, unixRead)
	})
	return err == nil
}

// unixRead is access(2)'s R_OK.
const unixRead = 0x4

// protects names why a directory that is not a symlink is never removed: it
// is or holds the main checkout, holds a worktree, or is a Git repository.
func (sib Siblings) protects(dir string) string {
	switch {
	case sib.Main != "" && within(sib.Main, dir):
		return ReasonRepository
	case holdsWorktree(sib.Worktrees, dir):
		return ReasonWorktree
	case gitRepository(dir):
		return ReasonGitRepository
	}
	return ""
}

// holdsTempBase reports an entry that is the temp base, sits in it, or holds
// it, after resolving symlinks in the base and in the entry's parent, since
// the base may be named through a symlinked folder.
func (sib Siblings) holdsTempBase(entry string) bool {
	if sib.TempBase == "" {
		return false
	}
	// The entry's own name stays unresolved, so a symlink is judged as a
	// symlink rather than as what it points at.
	base := resolvedBase(sib.TempBase)
	e := filepath.Join(resolved(filepath.Dir(entry)), filepath.Base(entry))
	return within(e, base) || within(base, e)
}

// resolvedBase resolves the deepest existing folder of a path that may not
// exist yet, and keeps the rest of it.
func resolvedBase(p string) string {
	p = filepath.Clean(p)
	rest := ""
	for {
		if r, err := filepath.EvalSymlinks(p); err == nil {
			return filepath.Join(r, rest)
		}
		parent := filepath.Dir(p)
		if parent == p {
			return filepath.Join(p, rest)
		}
		rest = filepath.Join(filepath.Base(p), rest)
		p = parent
	}
}

func holdsWorktree(worktrees []string, entry string) bool {
	for _, w := range worktrees {
		if within(w, entry) {
			return true
		}
	}
	return false
}

// gitRepository reports a directory holding a .git entry, or one that is
// itself a Git directory, as a bare repository is.
func gitRepository(dir string) bool {
	if _, err := os.Lstat(filepath.Join(dir, ".git")); err == nil {
		return true
	}
	for _, name := range []string{"HEAD", "objects", "refs"} {
		if _, err := os.Lstat(filepath.Join(dir, name)); err != nil {
			return false
		}
	}
	return true
}

// applySiblings removes the planned siblings through os.Root on each parent,
// after checking that the entry is still the one the plan saw.
func applySiblings(items []Item) (removed, kept []Item, failures []report.Finding) {
	for _, it := range items {
		if beforeSiblingRemoval != nil {
			beforeSiblingRemoval(it)
		}
		root, err := os.OpenRoot(filepath.Dir(it.Name))
		if err == nil {
			var info fs.FileInfo
			info, err = root.Lstat(filepath.Base(it.Name))
			if err == nil && identOf(info, ownerOf(info)) != it.ident {
				_ = root.Close()
				it.Reason = ReasonChanged
				kept = append(kept, it)
				continue
			}
			if err == nil {
				err = root.RemoveAll(filepath.Base(it.Name))
			}
			_ = root.Close()
		}
		if err != nil {
			it.Reason = ReasonRemovalFailed
			kept = append(kept, it)
			failures = append(failures, report.Finding{Code: report.CodeRemovalFailed, Message: fmt.Sprintf("removing %s: %v", it.Name, err)})
			continue
		}
		removed = append(removed, it)
	}
	return removed, kept, failures
}
