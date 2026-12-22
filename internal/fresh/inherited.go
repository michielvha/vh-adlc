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

// offCleanMerge returns the paths where HEAD is not the clean merge of the
// reviewed commit and the default-branch commit HEAD contains: paths whose
// mode or content differs from that merge, and paths the merge has a conflict
// in. A covered path outside the list changed only because the default branch
// changed it. ok is false when the comparison does not apply, and every change
// since the reviewed commit then counts.
func (c *computer) offCleanMerge(reviewed string) (paths []string, ok bool) {
	// The default branch may hold the feature's own later commits once it
	// holds the reviewed one, so nothing merged from it is known to be foreign.
	if c.reachable(reviewed, c.branch) {
		return nil, false
	}
	merged, err := c.g.Output(c.ctx, "merge-base", "--all", c.head, c.branch)
	if err != nil || strings.Contains(merged, "\n") {
		return nil, false
	}
	if c.reachable(merged, reviewed) {
		return nil, false
	}
	if c.g.CheckMinVersion(c.ctx, mergeTreeMajor, mergeTreeMinor) != nil {
		return nil, false
	}
	scratch, err := os.MkdirTemp("", "vh-adlc-fresh-")
	if err != nil {
		return nil, false
	}
	defer func() { _ = os.RemoveAll(scratch) }()
	g, err := c.scratchObjects(scratch)
	if err != nil {
		return nil, false
	}
	noDrivers, err := c.withoutMergeDrivers()
	if err != nil {
		return nil, false
	}
	args := slices.Concat([]string{"-c", "merge.renormalize=false"}, noDrivers,
		[]string{"merge-tree", "--write-tree", "--no-messages", "--name-only", "-z", reviewed, merged})
	g.Env = append(g.Env, failingDriver+"=false")
	out, err := g.Run(c.ctx, args...)
	if err != nil && gitcmd.ExitCode(err) != 1 {
		return nil, false
	}
	// The conflicted paths follow the tree. They are read as well as compared,
	// because a conflict can leave one side's version unchanged in the tree.
	tree, conflicts, found := bytes.Cut(out, []byte{0})
	if !found {
		return nil, false
	}
	diff, err := g.Run(c.ctx, "diff", "--name-only", "-z", "--no-renames", string(tree), c.head)
	if err != nil {
		return nil, false
	}
	return append(gitcmd.SplitZ(conflicts), gitcmd.SplitZ(diff)...), true
}

// reachable reports whether commit is target or one of its ancestors. A check
// Git cannot answer counts as reachable, which keeps every change counting.
func (c *computer) reachable(commit, target string) bool {
	_, err := c.g.Run(c.ctx, "merge-base", "--is-ancestor", commit, target)
	return gitcmd.ExitCode(err) != 1
}

// scratchObjects returns a Git that stores new objects under dir and reads the
// repository's own, so computing a merge leaves the repository untouched and
// works where its object directory is write-protected.
func (c *computer) scratchObjects(dir string) (gitcmd.Git, error) {
	objects, err := c.g.Output(c.ctx, "rev-parse", "--path-format=absolute", "--git-path", "objects")
	if err != nil {
		return gitcmd.Git{}, err
	}
	if err := os.Mkdir(filepath.Join(dir, "info"), 0o700); err != nil {
		return gitcmd.Git{}, err
	}
	if err := os.WriteFile(filepath.Join(dir, "info", "alternates"), []byte(objects+"\n"), 0o600); err != nil {
		return gitcmd.Git{}, err
	}
	return gitcmd.Git{Dir: c.g.Dir, Env: append(slices.Clone(c.g.Env), "GIT_OBJECT_DIRECTORY="+dir)}, nil
}

// failingDriver names the environment variable that holds the command every
// configured merge driver is replaced with.
const failingDriver = "VH_ADLC_MERGE_DRIVER"

// withoutMergeDrivers returns the Git options that make every merge driver the
// host configured report a conflict instead of running its command.
func (c *computer) withoutMergeDrivers() ([]string, error) {
	out, err := c.g.Run(c.ctx, "config", "--null", "--name-only", "--get-regexp", `^merge\..*\.driver$`)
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
