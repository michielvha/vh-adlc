package fresh

import (
	"bytes"
	"os"
	"path/filepath"
	"slices"
	"strings"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
)

// git merge-tree --write-tree arrived in Git 2.38, above the binary's floor.
const mergeTreeMajor, mergeTreeMinor = 2, 38

// GIT_NO_LAZY_FETCH arrived in Git 2.45.
const noLazyFetchMajor, noLazyFetchMinor = 2, 45

// offCleanMerge returns the paths where HEAD is not the clean merge of the
// reviewed commit and the default-branch commit HEAD contains: paths whose
// mode or content differs from that merge, and paths the merge has a conflict
// in. A path that is gone at HEAD is in the list unless its content is known to
// have ended up as that merge has it. A covered path outside the list changed
// only because the default branch changed it. ok is false when the comparison does not apply, and every change
// since the reviewed commit then counts.
func (c *computer) offCleanMerge(reviewed string) (paths []string, ok bool) {
	// A missing object must fail the comparison instead of being fetched.
	g := withEnv(c.g, "GIT_NO_LAZY_FETCH=1")
	if g.CheckMinVersion(c.ctx, mergeTreeMajor, mergeTreeMinor) != nil || !c.complete(g) {
		return nil, false
	}
	// The default branch may hold the feature's own later commits once it
	// holds the reviewed one, so nothing merged from it is known to be foreign.
	if c.reachable(g, reviewed, c.branch) {
		return nil, false
	}
	merged, err := g.Output(c.ctx, "merge-base", "--all", c.head, c.branch)
	if err != nil || strings.Contains(merged, "\n") {
		return nil, false
	}
	if c.reachable(g, merged, reviewed) {
		return nil, false
	}
	scratch, err := os.MkdirTemp("", "vh-adlc-fresh-")
	if err != nil {
		return nil, false
	}
	defer func() { _ = os.RemoveAll(scratch) }()
	if g, err = c.scratchObjects(g, scratch); err != nil {
		return nil, false
	}
	noDrivers, err := c.withoutMergeDrivers(g)
	if err != nil {
		return nil, false
	}
	g.Env = append(g.Env, failingDriver+"=false")
	options := append([]string{"-c", "merge.renormalize=false"}, noDrivers...)
	merge, ok := c.offMerge(g, options, reviewed, merged)
	if !ok {
		return nil, false
	}
	gone, err := g.Run(c.ctx, "diff", "--name-only", "-z", "--no-renames", allSubmodules, "--diff-filter=D", reviewed, c.head)
	if err != nil {
		return nil, false
	}
	if !merge.conflict && len(gone) == 0 {
		return merge.off, true
	}
	// Without rename detection, a file the feature changed and the default
	// branch renamed conflicts at its old path.
	unrenamed, ok := c.offMerge(g, append(options, "-c", "merge.renames=false"), reviewed, merged)
	if !ok {
		return nil, false
	}
	base, err := g.Output(c.ctx, "merge-base", "--all", reviewed, merged)
	if err != nil {
		return nil, false
	}
	if merge.conflict || strings.Contains(base, "\n") {
		// Git names a conflict in a renamed file at its new path only, so next
		// to any conflict nothing is known about a path that is gone. Several
		// bases leave no single diff that shows what the merge saw as renamed.
		return slices.Concat(merge.off, unrenamed.off, gitcmd.SplitZ(gone)), true
	}
	renames, err := g.Run(c.ctx, "diff", "--name-status", "-z", "-M", "-l0", "--diff-filter=R", base, merged)
	if err != nil {
		return nil, false
	}
	movedTo := map[string]string{}
	for r := range slices.Chunk(gitcmd.SplitZ(renames), 3) { // status, old path, new path
		if len(r) != 3 {
			return nil, false
		}
		movedTo[r[1]] = r[2]
	}
	for _, p := range gitcmd.SplitZ(gone) {
		// The content of a moved file lives on at its new path, covered or not.
		// When Git names no such path, the feature's own content must not have
		// been in the file.
		to, moved := movedTo[p]
		if moved && slices.Contains(merge.off, to) || !moved && slices.Contains(unrenamed.off, p) {
			merge.off = append(merge.off, p)
		}
	}
	return merge.off, true
}

// cleanMerge is a merge Git computed, compared with HEAD.
type cleanMerge struct {
	off      []string // paths that conflict or that HEAD holds differently
	conflict bool
}

// offMerge merges ours and theirs with the given Git options. ok is false when
// Git cannot.
func (c *computer) offMerge(g gitcmd.Git, options []string, ours, theirs string) (m cleanMerge, ok bool) {
	out, err := g.Run(c.ctx, slices.Concat(options,
		[]string{"merge-tree", "--write-tree", "--no-messages", "--name-only", "-z", ours, theirs})...)
	if err != nil && gitcmd.ExitCode(err) != 1 {
		return m, false
	}
	m.conflict = err != nil
	// The conflicted paths follow the tree. They are read as well as compared,
	// because a conflict can leave one side's version unchanged in the tree.
	tree, conflicts, found := bytes.Cut(out, []byte{0})
	if !found {
		return m, false
	}
	diff, err := g.Run(c.ctx, "diff", "--name-only", "-z", "--no-renames", allSubmodules, string(tree), c.head)
	if err != nil {
		return m, false
	}
	m.off = append(gitcmd.SplitZ(conflicts), gitcmd.SplitZ(diff)...)
	return m, true
}

// allSubmodules keeps diff.ignoreSubmodules and .gitmodules from hiding a
// changed submodule pointer.
const allSubmodules = "--ignore-submodules=none"

// withEnv returns g with extra environment entries, leaving g's own alone.
func withEnv(g gitcmd.Git, env ...string) gitcmd.Git {
	g.Env = append(slices.Clone(g.Env), env...)
	return g
}

// ownHistory makes Git read the repository's real history: replacement objects
// and grafts exist only locally and could hide a change.
func ownHistory(g gitcmd.Git) gitcmd.Git {
	return withEnv(g, "GIT_NO_REPLACE_OBJECTS=1", "GIT_GRAFT_FILE="+os.DevNull)
}

// complete reports whether the repository holds its whole history and g can
// read it without fetching.
func (c *computer) complete(g gitcmd.Git) bool {
	if shallow, err := g.Output(c.ctx, "rev-parse", "--is-shallow-repository"); err != nil || shallow != "false" {
		return false
	}
	if g.CheckMinVersion(c.ctx, noLazyFetchMajor, noLazyFetchMinor) == nil {
		return true
	}
	// This Git would fetch what a partial clone lacks. Exit 1: not partial.
	_, err := g.Run(c.ctx, "config", "--get-regexp", `^(extensions\.partialclone|remote\..*\.promisor)$`)
	return gitcmd.ExitCode(err) == 1
}

// reachable reports whether commit is target or one of its ancestors. A check
// Git cannot answer counts as reachable, which keeps every change counting.
func (c *computer) reachable(g gitcmd.Git, commit, target string) bool {
	_, err := g.Run(c.ctx, "merge-base", "--is-ancestor", commit, target)
	return gitcmd.ExitCode(err) != 1
}

// scratchObjects returns g storing new objects under dir and reading the
// repository's own, so computing a merge leaves the repository untouched and
// works where its object directory is write-protected.
func (c *computer) scratchObjects(g gitcmd.Git, dir string) (gitcmd.Git, error) {
	objects, err := g.Output(c.ctx, "rev-parse", "--path-format=absolute", "--git-path", "objects")
	if err != nil {
		return gitcmd.Git{}, err
	}
	if err := os.Mkdir(filepath.Join(dir, "info"), 0o700); err != nil {
		return gitcmd.Git{}, err
	}
	if err := os.WriteFile(filepath.Join(dir, "info", "alternates"), []byte(objects+"\n"), 0o600); err != nil {
		return gitcmd.Git{}, err
	}
	g.Env = append(g.Env, "GIT_OBJECT_DIRECTORY="+dir)
	return g, nil
}

// failingDriver names the environment variable that holds the command every
// configured merge driver is replaced with.
const failingDriver = "VH_ADLC_MERGE_DRIVER"

// withoutMergeDrivers returns the Git options that make every merge driver the
// host configured report a conflict instead of running its command.
func (c *computer) withoutMergeDrivers(g gitcmd.Git) ([]string, error) {
	out, err := g.Run(c.ctx, "config", "--null", "--name-only", "--get-regexp", `^merge\..*\.driver$`)
	if err != nil && gitcmd.ExitCode(err) != 1 { // 1: none is configured
		return nil, err
	}
	var args []string
	for _, key := range gitcmd.SplitZ(out) {
		// --config-env splits at the last "=", so a driver name may hold one.
		args = append(args, "--config-env="+key+"="+failingDriver)
	}
	return args, nil
}
