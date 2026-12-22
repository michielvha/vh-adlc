package fresh

import (
	"bytes"
	"strings"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
)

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
	out, err := c.g.Run(c.ctx, "merge-tree", "--write-tree", "--no-messages", "--name-only", "-z", reviewed, merged)
	if err != nil && gitcmd.ExitCode(err) != 1 {
		return nil, false
	}
	// The conflicted paths follow the tree. They are read as well as compared,
	// because a conflict can leave one side's version unchanged in the tree.
	tree, conflicts, found := bytes.Cut(out, []byte{0})
	if !found {
		return nil, false
	}
	diff, err := c.g.Run(c.ctx, "diff", "--name-only", "-z", "--no-renames", string(tree), c.head)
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
