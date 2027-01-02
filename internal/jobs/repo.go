package jobs

import (
	"archive/tar"
	"bytes"
	"context"
	"crypto/sha256"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
)

const defaultRef = "refs/vh-adlc/default"

// Repo is a service-owned bare repository and the user's checkout for delivery.
type Repo struct {
	dir        string
	checkout   string
	origin     string
	pushURL    string
	refreshing chan struct{}
}

// OpenRepo opens or creates the private copy of the checkout's origin.
// Fetch and push use the service account's transport configuration. Set SSH
// commands and credential helpers in its user or system Git configuration.
func OpenRepo(ctx context.Context, dir, checkout string) (*Repo, error) {
	dir, checkout = filepath.Clean(dir), filepath.Clean(checkout)
	if !filepath.IsAbs(dir) || !filepath.IsAbs(checkout) {
		return nil, errors.New("the private copy and checkout need separate absolute paths")
	}
	var err error
	dir, err = resolveRepoPath(dir)
	if err != nil {
		return nil, fmt.Errorf("resolving the private copy path: %w", err)
	}
	checkout, err = filepath.EvalSymlinks(checkout)
	if err != nil {
		return nil, fmt.Errorf("resolving the checkout path: %w", err)
	}
	if within(dir, checkout) || within(checkout, dir) {
		return nil, errors.New("the private copy and checkout need separate absolute paths")
	}
	origin, err := repoOutput(ctx, checkout, false, "remote", "get-url", "origin")
	if err != nil {
		return nil, fmt.Errorf("reading checkout origin: %w", err)
	}
	pushURL, err := repoOutput(ctx, checkout, false, "remote", "get-url", "--push", "origin")
	if err != nil {
		return nil, fmt.Errorf("reading checkout push URL: %w", err)
	}
	origin, pushURL = originURL(checkout, origin), originURL(checkout, pushURL)
	// A job can read the bare repository. Bind it to the origin without
	// storing a URL that may contain credentials.
	originID := fmt.Sprintf("%x", sha256.Sum256([]byte(origin)))
	if _, err := os.Lstat(dir); errors.Is(err, os.ErrNotExist) {
		if err := initRepo(ctx, dir, originID); err != nil {
			return nil, err
		}
	} else if err != nil {
		return nil, err
	}
	bare, err := repoOutput(ctx, dir, false, "rev-parse", "--is-bare-repository", "--absolute-git-dir")
	if err != nil {
		return nil, err
	}
	if bare != "true\n"+dir {
		return nil, errors.New("the private copy must be a bare repository")
	}
	saved, err := repoOutput(ctx, dir, false, "config", "--local", "--get", "vh-adlc.origin")
	if err != nil {
		return nil, err
	}
	if saved != originID {
		return nil, fmt.Errorf("the checkout's origin has changed since %q was created. Keep this copy because it may contain undelivered branches", dir)
	}
	return &Repo{dir: dir, checkout: checkout, origin: origin, pushURL: pushURL, refreshing: make(chan struct{}, 1)}, nil
}

func originURL(checkout, url string) string {
	if !strings.Contains(url, ":") && !filepath.IsAbs(url) {
		return filepath.Join(checkout, url)
	}
	return url
}

// resolveRepoPath resolves existing ancestors even when Git has yet to create
// the repository or worktree directory.
func resolveRepoPath(path string) (string, error) {
	if _, err := os.Lstat(path); !errors.Is(err, os.ErrNotExist) {
		if err != nil {
			return "", err
		}
		return filepath.EvalSymlinks(path)
	}
	parent := filepath.Dir(path)
	if parent == path {
		return "", fmt.Errorf("no existing parent for %q", path)
	}
	resolved, err := resolveRepoPath(parent)
	if err != nil {
		return "", err
	}
	return filepath.Join(resolved, filepath.Base(path)), nil
}

func initRepo(ctx context.Context, dir, originID string) error {
	parent := filepath.Dir(dir)
	if err := os.MkdirAll(parent, 0o700); err != nil {
		return err
	}
	tmp, err := os.MkdirTemp(parent, ".repo-")
	if err != nil {
		return err
	}
	defer func() { _ = os.RemoveAll(tmp) }()
	if _, err := repoGit(ctx, tmp, false, "init", "--bare", "--template="); err != nil {
		return err
	}
	if _, err := repoGit(ctx, tmp, false, "config", "--local", "vh-adlc.origin", originID); err != nil {
		return err
	}
	// Jobs and reviewers see stored bytes, even when repository attributes
	// would convert them or omit them from a distribution archive.
	info := filepath.Join(tmp, "info")
	if err := os.MkdirAll(info, 0o755); err != nil {
		return err
	}
	attrs := "* -export-ignore -export-subst -ident -text -crlf -eol -working-tree-encoding\n"
	if err := os.WriteFile(filepath.Join(info, "attributes"), []byte(attrs), 0o644); err != nil {
		return err
	}
	if err := os.Rename(tmp, dir); err != nil && !errors.Is(err, os.ErrExist) {
		return err
	}
	return nil
}

// Refresh fetches the commit that origin advertises as its default branch.
func (r *Repo) Refresh(ctx context.Context) (string, error) {
	select {
	case r.refreshing <- struct{}{}:
		defer func() { <-r.refreshing }()
	case <-ctx.Done():
		return "", ctx.Err()
	}
	if _, err := repoGit(ctx, r.dir, true, "fetch", "--no-tags", "--no-recurse-submodules",
		"--no-prune", "--no-prune-tags", "--no-auto-maintenance", "--no-write-fetch-head", "--refmap=",
		"--", r.origin, "+HEAD:"+defaultRef); err != nil {
		return "", fmt.Errorf("fetching origin HEAD: %w", err)
	}
	return repoOutput(ctx, r.dir, false, "rev-parse", "--verify", defaultRef+"^{commit}")
}

// ReadFile reads a committed repository file, such as the job settings.
func (r *Repo) ReadFile(ctx context.Context, commit, path string) ([]byte, error) {
	if !filepath.IsLocal(path) {
		return nil, errors.New("the file path must be inside the repository")
	}
	return repoGit(ctx, r.dir, false, "show", "--no-ext-diff", "--no-textconv", "--end-of-options", commit+":"+path)
}

// Worktree is an issue branch in the private copy. Fresh means setup may run
// outside the sandbox on a clean checkout of the supplied starting commit.
type Worktree struct {
	Path   string
	Branch string
	Fresh  bool

	repo *Repo
	base string
}

// Worktree creates a job worktree or reopens one left by this host. The caller
// owns the path and branch exclusively and must stop any earlier Git writers
// before reopening, so an interrupted index write can be discarded safely.
func (r *Repo) Worktree(ctx context.Context, prefix string, issue int, base, path string) (*Worktree, error) {
	return r.worktree(ctx, prefix, issue, base, path, false)
}

// RestartWorktree discards an interrupted creation or trusted setup. The caller
// must own the path and branch exclusively, supply the original starting commit
// from the job record, and stop the old setup and its Git writers before calling.
// The branch must still point at the starting commit.
func (r *Repo) RestartWorktree(ctx context.Context, prefix string, issue int, base, path string) (*Worktree, error) {
	return r.worktree(ctx, prefix, issue, base, path, true)
}

func (r *Repo) worktree(ctx context.Context, prefix string, issue int, base, path string, restart bool) (*Worktree, error) {
	path = filepath.Clean(path)
	if issue < 1 || !branchPrefix.MatchString(prefix) {
		return nil, errors.New("a worktree needs a branch prefix and a positive issue number")
	}
	if !filepath.IsAbs(path) {
		return nil, errors.New("a worktree needs an absolute path separate from both repositories")
	}
	path, err := resolveRepoPath(path)
	if err != nil {
		return nil, fmt.Errorf("resolving the worktree path: %w", err)
	}
	if within(path, r.dir) || within(r.dir, path) ||
		within(path, r.checkout) || within(r.checkout, path) {
		return nil, errors.New("a worktree needs an absolute path separate from both repositories")
	}
	w := &Worktree{Path: path, Branch: prefix + strconv.Itoa(issue), repo: r}
	w.base, err = repoOutput(ctx, r.dir, false, "rev-parse", "--verify", "--end-of-options", base+"^{commit}")
	if err != nil {
		return nil, err
	}
	ref := w.ref()
	if _, err := repoGit(ctx, r.dir, false, "check-ref-format", ref); err != nil {
		return nil, err
	}
	_, err = os.Lstat(path)
	exists := err == nil
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return nil, err
	}
	registration, err := w.worktreeRegistration(ctx)
	if err != nil {
		return nil, err
	}
	initializing := slices.Contains(registration, "locked initializing")
	if exists && !restart && !initializing {
		if registration == nil {
			return nil, errors.New("the worktree is not registered in the private copy")
		}
		if err := w.verify(ctx); err != nil {
			return nil, err
		}
		if err := w.clearIndexLock(ctx); err != nil {
			return nil, err
		}
		return w, nil
	}

	head, err := repoOutput(ctx, r.dir, false, "rev-parse", "--verify", "--quiet", ref)
	if err != nil && gitcmd.ExitCode(err) != 1 {
		return nil, err
	}
	if restart && (exists || head != "") && head != w.base {
		return nil, errors.New("the job branch no longer points at the setup's starting commit")
	}
	if registration != nil {
		if err := w.clearWorktreeRegistration(ctx, registration, restart || initializing); err != nil {
			return nil, err
		}
	}
	switch gitcmd.ExitCode(err) {
	case 1:
		_, err = repoGit(ctx, r.dir, false, "worktree", "add", "-b", w.Branch, "--", path, w.base)
		w.Fresh = true
	default:
		_, err = repoGit(ctx, r.dir, false, "worktree", "add", "--no-guess-remote", "--", path, w.Branch)
		w.Fresh = restart
	}
	if err != nil {
		return nil, err
	}
	return w, nil
}

func (w *Worktree) worktreeRegistration(ctx context.Context) ([]string, error) {
	out, err := repoGit(ctx, w.repo.dir, false, "worktree", "list", "--porcelain", "-z")
	if err != nil {
		return nil, err
	}
	for record := range strings.SplitSeq(string(out), "\x00\x00") {
		path, fields, _ := strings.Cut(record, "\x00")
		if path != "worktree "+w.Path {
			continue
		}
		info := strings.Split(fields, "\x00")
		if !slices.Contains(info, "branch "+w.ref()) {
			return nil, errors.New("the registered worktree belongs to another branch")
		}
		return info, nil
	}
	return nil, nil
}

func (w *Worktree) clearWorktreeRegistration(ctx context.Context, registration []string, discard bool) error {
	args := []string{"worktree", "remove"}
	if discard {
		args = append(args, "--force")
		for _, field := range registration {
			switch {
			case field == "locked initializing":
				args = append(args, "--force")
			case field == "locked" || strings.HasPrefix(field, "locked "):
				return errors.New("the registered worktree is locked")
			}
		}
		// Keep the registration until the files are gone, so a failed deletion
		// can be retried even when the worktree no longer has a .git file.
		if err := discardWorktreeFiles(w.Path); err != nil {
			return err
		}
	}
	_, err := repoGit(ctx, w.repo.dir, false, append(args, "--", w.Path)...)
	return err
}

func discardWorktreeFiles(path string) error {
	err := filepath.WalkDir(path, func(path string, entry os.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if !entry.IsDir() {
			return nil
		}
		info, err := entry.Info()
		if err != nil {
			return err
		}
		mode := info.Mode().Perm()
		if mode&0o700 == 0o700 {
			return nil
		}
		return os.Chmod(path, mode|0o700)
	})
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	return os.RemoveAll(path)
}

func (w *Worktree) clearIndexLock(ctx context.Context) error {
	index, err := repoOutput(ctx, w.Path, false, "rev-parse", "--path-format=absolute", "--git-path", "index")
	if err != nil {
		return err
	}
	if !within(index, filepath.Join(w.repo.dir, "worktrees")) {
		return errors.New("the job index is outside the private worktree metadata")
	}
	if err := os.Remove(index + ".lock"); err != nil && !errors.Is(err, os.ErrNotExist) {
		return fmt.Errorf("removing the interrupted job's index lock: %w", err)
	}
	return nil
}

func (w *Worktree) ref() string {
	return "refs/heads/" + w.Branch
}

func (w *Worktree) verify(ctx context.Context) error {
	location, err := repoOutput(ctx, w.Path, false, "rev-parse", "--show-toplevel", "--path-format=absolute", "--git-common-dir")
	if err != nil {
		return err
	}
	ref, err := repoOutput(ctx, w.Path, false, "symbolic-ref", "HEAD")
	if err != nil {
		return err
	}
	if location != w.Path+"\n"+w.repo.dir || ref != w.ref() {
		return errors.New("the worktree belongs to another repository or branch")
	}
	return nil
}

// Head returns the current commit of the service's job branch.
func (w *Worktree) Head(ctx context.Context) (string, error) {
	return repoOutput(ctx, w.repo.dir, false, "rev-parse", "--verify", w.ref())
}

// Commit stages the job's changes and returns the resulting commit. An empty
// step keeps the existing commit.
func (w *Worktree) Commit(ctx context.Context, message string) (string, error) {
	if err := w.verify(ctx); err != nil {
		return "", err
	}
	if err := w.checkPopulatedGitlinks(ctx); err != nil {
		return "", err
	}
	if _, err := repoGit(ctx, w.Path, false, "add", "--all", "--", "."); err != nil {
		return "", err
	}
	changes, err := repoGit(ctx, w.Path, false, "diff", "--cached", "--raw", "-z", "--no-renames",
		"--no-ext-diff", "--no-textconv", "--ignore-submodules=dirty")
	if err != nil {
		return "", err
	}
	if len(changes) == 0 {
		return w.Head(ctx)
	}
	var gitlinks []string
	for len(changes) > 0 {
		var header, path []byte
		header, changes, _ = bytes.Cut(changes, []byte{0})
		path, changes, _ = bytes.Cut(changes, []byte{0})
		_, rest, _ := bytes.Cut(header, []byte{' '})
		newMode, _, _ := bytes.Cut(rest, []byte{' '})
		if string(newMode) == "160000" {
			gitlinks = append(gitlinks, string(path))
		}
	}
	if len(gitlinks) > 0 {
		reset := []string{"--literal-pathspecs", "reset", "--quiet", "--no-refresh", "HEAD", "--"}
		_, err := repoGit(ctx, w.Path, false, append(reset, gitlinks...)...)
		return "", errors.Join(fmt.Errorf("the job changed a gitlink at %q", gitlinks[0]), err)
	}
	_, err = repoGit(ctx, w.Path, false, "-c", "user.name=vh-adlc", "-c", "user.email=vh-adlc@localhost",
		"commit", "--no-gpg-sign", "-m", message)
	if err != nil {
		return "", err
	}
	return w.Head(ctx)
}

// Git can run a nested status from add or status when an indexed gitlink has
// its own checkout. That status can read the nested repository's local config.
func (w *Worktree) checkPopulatedGitlinks(ctx context.Context) error {
	out, err := repoGit(ctx, w.Path, false, "ls-files", "--stage", "-z")
	if err != nil {
		return err
	}
	for entry := range bytes.SplitSeq(out, []byte{0}) {
		if !bytes.HasPrefix(entry, []byte("160000 ")) {
			continue
		}
		_, path, _ := bytes.Cut(entry, []byte{'\t'})
		_, err := os.Lstat(filepath.Join(w.Path, string(path), ".git"))
		switch {
		case err == nil:
			return fmt.Errorf("the worktree contains a populated gitlink at %q", path)
		case !errors.Is(err, os.ErrNotExist) && !errors.Is(err, syscall.ENOTDIR):
			return err
		}
	}
	return nil
}

// Dirty reports changes to tracked files or new files Git would add.
func (w *Worktree) Dirty(ctx context.Context) (bool, error) {
	if err := w.verify(ctx); err != nil {
		return false, err
	}
	if err := w.checkPopulatedGitlinks(ctx); err != nil {
		return false, err
	}
	out, err := repoGit(ctx, w.Path, false, "--no-optional-locks", "status", "--porcelain", "--untracked-files=all", "--ignore-submodules=dirty")
	return len(out) > 0, err
}

// Remove removes a clean worktree and leaves its branch in the private copy.
func (w *Worktree) Remove(ctx context.Context) error {
	_, err := repoGit(ctx, w.repo.dir, false, "worktree", "remove", "--", w.Path)
	return err
}

// Export writes the committed files to a new directory and returns the diff
// from the trusted base. The caller makes the directory read-only for review.
func (w *Worktree) Export(ctx context.Context, commit, dest string) ([]byte, error) {
	head, err := w.Head(ctx)
	if err != nil {
		return nil, err
	}
	if head != commit {
		return nil, errors.New("the job branch has moved since the requested commit")
	}
	diff, err := repoGit(ctx, w.repo.dir, false, "diff", "--merge-base", "--binary", "--no-ext-diff", "--no-textconv", "--no-color",
		"--ignore-submodules=none", w.base, commit, "--")
	if err != nil {
		return nil, err
	}
	if err := exportTree(ctx, w.repo.dir, commit, dest); err != nil {
		return nil, err
	}
	return diff, nil
}

func exportTree(ctx context.Context, dir, commit, dest string) error {
	if !filepath.IsAbs(dest) {
		return errors.New("the export directory needs an absolute path")
	}
	if _, err := os.Lstat(dest); !errors.Is(err, os.ErrNotExist) {
		if err != nil {
			return err
		}
		return fmt.Errorf("the export directory already exists: %w", os.ErrExist)
	}
	tmp, err := os.MkdirTemp(filepath.Dir(dest), ".export-")
	if err != nil {
		return err
	}
	defer func() { _ = os.RemoveAll(tmp) }()
	tree := filepath.Join(tmp, "tree")
	if err := os.Mkdir(tree, 0o700); err != nil {
		return err
	}
	archive := filepath.Join(tmp, "tree.tar")
	if _, err := repoGit(ctx, dir, false, "archive", "--format=tar", "--output="+archive, commit); err != nil {
		return err
	}
	f, err := os.Open(archive)
	if err != nil {
		return err
	}
	root, err := os.OpenRoot(tree)
	if err != nil {
		return errors.Join(err, f.Close())
	}
	err = unpackTree(tar.NewReader(f), root)
	if err := errors.Join(err, root.Close(), f.Close()); err != nil {
		return err
	}
	return os.Rename(tree, dest)
}

func unpackTree(archive *tar.Reader, root *os.Root) error {
	links := map[string]string{}
	for {
		h, err := archive.Next()
		if errors.Is(err, io.EOF) {
			return plainLinks(root, links)
		}
		if err != nil {
			return err
		}
		switch h.Typeflag {
		case tar.TypeXGlobalHeader:
			continue
		case tar.TypeDir:
			err = root.Mkdir(h.Name, 0o755)
		case tar.TypeSymlink:
			links[h.Name] = h.Linkname
			err = root.Symlink(h.Linkname, h.Name)
		case tar.TypeReg:
			f, err := root.OpenFile(h.Name, os.O_WRONLY|os.O_CREATE|os.O_EXCL, h.FileInfo().Mode().Perm())
			if err != nil {
				return err
			}
			_, err = io.Copy(f, archive)
			if err := errors.Join(err, f.Close()); err != nil {
				return err
			}
		default:
			return fmt.Errorf("unexpected Git archive entry type %d", h.Typeflag)
		}
		if err != nil {
			return err
		}
	}
}

// plainLinks makes a file with the target as its text of every link that leads
// to nothing inside the tree. The reviewer reads the export where its own login
// is also in reach, and a job must not be able to point it there.
func plainLinks(root *os.Root, links map[string]string) error {
	for name, target := range links {
		if _, err := root.Stat(name); err == nil {
			continue
		}
		if err := errors.Join(root.Remove(name), root.WriteFile(name, []byte(target), 0o600)); err != nil {
			return err
		}
	}
	return nil
}

// Deliver puts a commit of the job branch into the checkout and, unless mode is
// DeliverBranch, also on origin. It leaves a branch alone that the service did
// not put there or that somebody has moved since. ErrUnreachable means that
// origin did not answer.
func (w *Worktree) Deliver(ctx context.Context, commit, mode string) error {
	head, err := w.Head(ctx)
	if err != nil {
		return err
	}
	if head != commit {
		return errors.New("the job branch has moved since the requested commit")
	}
	refspec := commit + ":" + w.ref()
	err = w.place(ctx, commit, target{
		name: "checkout",
		read: func() (string, error) {
			at, err := repoOutput(ctx, w.repo.checkout, false, "rev-parse", "--verify", "--quiet", w.ref())
			if gitcmd.ExitCode(err) == 1 {
				return "", nil
			}
			return at, err
		},
		move: func() error {
			// It refuses a branch that is checked out or not behind the commit.
			_, err := repoGit(ctx, w.repo.checkout, false, "fetch", "--no-tags", "--no-recurse-submodules",
				"--no-prune", "--no-prune-tags", "--no-auto-maintenance", "--no-write-fetch-head", "--refmap=",
				"--", w.repo.dir, refspec)
			return err
		},
	})
	if err != nil {
		return fmt.Errorf("copying the job branch into the checkout: %w", err)
	}
	if mode == DeliverBranch {
		return nil
	}
	err = w.place(ctx, commit, target{
		name: "origin",
		read: func() (string, error) {
			out, err := repoOutput(ctx, w.repo.dir, true, "ls-remote", "--", w.repo.pushURL, w.ref())
			if err != nil {
				return "", fmt.Errorf("%w: %w", ErrUnreachable, err)
			}
			for line := range strings.Lines(out) {
				if at, name, _ := strings.Cut(strings.TrimSpace(line), "\t"); name == w.ref() {
					return at, nil
				}
			}
			return "", nil
		},
		move: func() error {
			// Without force, so origin refuses when somebody was faster.
			_, err := repoGit(ctx, w.repo.dir, true, "push", "--no-follow-tags", "--recurse-submodules=no",
				"--", w.repo.pushURL, refspec)
			return err
		},
	})
	if err != nil {
		return fmt.Errorf("pushing the job branch: %w", err)
	}
	return nil
}

// target is a repository that gets the job branch.
type target struct {
	name string
	read func() (string, error) // the branch's commit, empty when there is none
	move func() error
}

// place moves the branch of a target to the commit. The service's own copy
// records what it put there, and before that what it is about to, so that a
// crash in between does not make its own branch look like somebody else's.
func (w *Worktree) place(ctx context.Context, commit string, t target) error {
	delivered, trying := w.record("delivered", t.name), w.record("delivering", t.name)
	at, err := t.read()
	if err != nil {
		return err
	}
	if at != "" {
		ours := false
		for _, ref := range []string{delivered, trying} {
			put, err := repoOutput(ctx, w.repo.dir, false, "rev-parse", "--verify", "--quiet", ref)
			if err != nil && gitcmd.ExitCode(err) != 1 {
				return err
			}
			ours = ours || put == at
		}
		if ours && at != commit {
			_, err := repoGit(ctx, w.repo.dir, false, "merge-base", "--is-ancestor", at, commit)
			if err != nil && gitcmd.ExitCode(err) != 1 {
				return err
			}
			ours = err == nil
		}
		if !ours {
			return fmt.Errorf("%s already has a branch %s at %s that is not from this service or has changed since; the result is in %s", t.name, w.Branch, at, w.repo.dir)
		}
	}
	if at != commit {
		if _, err := repoGit(ctx, w.repo.dir, false, "update-ref", trying, commit); err != nil {
			return err
		}
		if err := t.move(); err != nil {
			// The answer may have been lost, so only the branch itself tells.
			now, unread := t.read()
			if unread != nil {
				return unread
			}
			if now != commit {
				_, undone := repoGit(ctx, w.repo.dir, false, "update-ref", "-d", trying)
				return errors.Join(err, undone)
			}
		}
	}
	_, err = repoGit(ctx, w.repo.dir, false, "update-ref", delivered, commit)
	return err
}

func (w *Worktree) record(what, target string) string {
	return "refs/vh-adlc/" + what + "/" + target + "/" + w.Branch
}

// Changed reports whether the branch holds a change of its own since it left
// the default branch.
func (w *Worktree) Changed(ctx context.Context) (bool, error) {
	_, err := repoGit(ctx, w.repo.dir, false, "diff", "--merge-base", "--quiet", "--no-ext-diff", "--no-textconv", "--ignore-submodules=none", w.base, w.ref(), "--")
	if gitcmd.ExitCode(err) == 1 {
		return true, nil
	}
	return false, err
}

// Renew reports whether a job starts on a new branch. An earlier attempt that
// left nothing of its own behind does not count, so its branch is dropped.
func (r *Repo) Renew(ctx context.Context, prefix string, issue int, base, path string) (bool, error) {
	w := &Worktree{Branch: prefix + strconv.Itoa(issue), repo: r}
	head, err := repoOutput(ctx, r.dir, false, "rev-parse", "--verify", "--quiet", w.ref())
	if gitcmd.ExitCode(err) == 1 {
		return true, nil
	}
	if err != nil {
		return false, err
	}
	// Files of that attempt may still be there.
	if _, err := os.Lstat(path); !errors.Is(err, os.ErrNotExist) {
		return false, err
	}
	_, err = repoGit(ctx, r.dir, false, "merge-base", "--is-ancestor", head, base)
	if gitcmd.ExitCode(err) == 1 {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	_, err = repoGit(ctx, r.dir, false, "update-ref", "-d", w.ref(), head)
	return err == nil, err
}

func repoOutput(ctx context.Context, dir string, transport bool, args ...string) (string, error) {
	out, err := repoGit(ctx, dir, transport, args...)
	return strings.TrimSuffix(string(out), "\n"), err
}

// transportLimit ends a fetch or a push on a connection that is dead. It leaves
// time for the first fetch of a large repository.
var transportLimit = 30 * time.Minute

func repoGit(ctx context.Context, dir string, transport bool, args ...string) ([]byte, error) {
	if transport {
		var cancel context.CancelFunc
		ctx, cancel = context.WithTimeout(ctx, transportLimit)
		defer cancel()
	}
	options := []string{
		"--no-pager", "--no-replace-objects", "-c", "core.hooksPath=" + os.DevNull,
		"-c", "core.fsmonitor=false", "-c", "maintenance.auto=false",
	}
	env := []string{"PATH=" + os.Getenv("PATH"), "LC_ALL=C", "GIT_TERMINAL_PROMPT=0"}
	if transport {
		options = append(options, "-c", "push.pushOption=", "-c", "push.gpgSign=false",
			"-c", "http.lowSpeedLimit=1", "-c", "http.lowSpeedTime=60")
		for _, entry := range os.Environ() {
			key, _, _ := strings.Cut(entry, "=")
			switch key {
			case "PATH", "LC_ALL", "GIT_TERMINAL_PROMPT":
				continue
			case "GIT_SSH", "GIT_SSH_COMMAND", "GIT_SSH_VARIANT", "GIT_ASKPASS", "GIT_CONFIG_GLOBAL", "GIT_CONFIG_SYSTEM", "GIT_CONFIG_NOSYSTEM":
				env = append(env, entry)
			default:
				if !strings.HasPrefix(key, "GIT_") {
					env = append(env, entry)
				}
			}
		}
	} else {
		env = append(env, "GIT_CONFIG_GLOBAL="+os.DevNull, "GIT_CONFIG_NOSYSTEM=1", "GIT_ATTR_NOSYSTEM=1")
		options = append(options, "-c", "core.attributesFile="+os.DevNull, "-c", "protocol.allow=never", "-c", "protocol.file.allow=always")
	}

	cmd := exec.CommandContext(ctx, "git", append(options, args...)...)
	cmd.Dir = dir
	cmd.Env = env
	endWithGroup(cmd)
	cmd.WaitDelay = 2 * time.Second
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	out, err := cmd.Output()
	if err != nil {
		if ctx.Err() != nil {
			return nil, ctx.Err()
		}
		if transport && errors.Is(err, exec.ErrWaitDelay) {
			// Fetch and push use the exit status. A transport helper can
			// hold a pipe open after Git exits successfully.
			return out, nil
		}
		var exit *exec.ExitError
		if errors.As(err, &exit) {
			return nil, &gitcmd.ExitError{Args: args[:1], Code: exit.ExitCode(), Stderr: stderr.String()}
		}
		return nil, fmt.Errorf("running Git: %w", err)
	}
	return out, nil
}
