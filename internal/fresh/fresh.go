// Package fresh decides whether a feature document's latest spec and
// implementation reviews are still current, from Git alone. It never fetches;
// the operation fetches the default branch before calling it.
package fresh

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"regexp"
	"slices"
	"strings"

	"github.com/michielvha/vh-adlc/internal/doc"
	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/knowledge"
	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/rules"
)

// Error is a problem that stops the freshness answer; Code is its finding code.
type Error struct {
	Code    string
	Message string
}

func (e *Error) Error() string { return e.Code + ": " + e.Message }

// State is one review's freshness.
type State struct {
	Review  string   `json:"review"`
	Commit  string   `json:"commit"`
	Stale   bool     `json:"stale"`
	Reasons []string `json:"reasons"`
	// VersionOnly lists the covered paths whose change was version-only
	// under the repository's freshness declaration, and so left out.
	VersionOnly []string `json:"version_only"`
	// Inherited lists the covered paths whose change came only from merging
	// the default branch, and so left out. It is empty for a spec review.
	Inherited []string `json:"inherited"`
}

// Tree is the feature's part of the working tree.
type Tree struct {
	Clean bool     `json:"clean"`
	Paths []string `json:"paths"`
}

// Result is the answer of vh-adlc fresh.
type Result struct {
	DefaultBranch        string  `json:"default_branch"`
	Remote               string  `json:"remote"`
	RemoteSHA            *string `json:"remote_sha"`
	LocalSHA             *string `json:"local_sha"`
	SpecReview           State   `json:"spec_review"`
	ImplementationReview State   `json:"implementation_review"`
	FeatureTree          Tree    `json:"feature_tree"`
}

type computer struct {
	ctx      context.Context
	g        gitcmd.Git
	d        *doc.Doc
	base     []byte
	head     string
	branch   string // the default branch's commit
	findings []report.Finding
	// declarations caches each commit's freshness declaration; nil means
	// none applies, either absent or invalid.
	declarations map[string]declaration
	invalid      map[string]bool
}

// Compute answers the freshness of the document's reviews.
func Compute(ctx context.Context, g gitcmd.Git, d *doc.Doc) (*Result, []report.Finding, error) {
	res := &Result{}
	g = ownHistory(g)
	baseRef, err := defaultBranch(ctx, g, res)
	if err != nil {
		return nil, nil, err
	}
	c := &computer{ctx: ctx, g: g, d: d, base: d.Baseline(), declarations: map[string]declaration{}, invalid: map[string]bool{}}
	// Every endpoint is resolved to a commit ID once, so the diffs and the
	// object reads below see the same trees even if a fetch moves a ref.
	if c.head, err = g.Output(ctx, "rev-parse", "--verify", "HEAD^{commit}"); err != nil {
		return nil, nil, &Error{Code: report.CodeError, Message: fmt.Sprintf("resolving HEAD: %v", err)}
	}
	baseSHA, err := g.Output(ctx, "rev-parse", "--verify", baseRef+"^{commit}")
	if err != nil {
		return nil, nil, &Error{Code: report.CodeDefaultBranchUnknown, Message: fmt.Sprintf("%s does not resolve to a commit", baseRef)}
	}
	c.branch = baseSHA
	if res.SpecReview, err = c.state(rules.KindSpec, baseSHA); err != nil {
		return nil, nil, err
	}
	if res.ImplementationReview, err = c.state(rules.KindImplementation, ""); err != nil {
		return nil, nil, err
	}
	// Report a malformed HEAD declaration even before there is a review to compare.
	c.declaration(c.head)
	if res.FeatureTree, err = c.tree(); err != nil {
		return nil, nil, err
	}
	return res, c.findings, nil
}

func ptr(s string) *string { return &s }

// defaultBranch fills the default-branch fields and returns the ref spec
// drift is measured against.
func defaultBranch(ctx context.Context, g gitcmd.Git, res *Result) (string, error) {
	remotes, err := g.Output(ctx, "remote")
	if err != nil {
		return "", &Error{Code: report.CodeError, Message: fmt.Sprintf("listing remotes: %v", err)}
	}
	local := func(name string) {
		if sha, err := g.Output(ctx, "rev-parse", "--verify", "-q", "refs/heads/"+name); err == nil {
			res.LocalSHA = ptr(sha)
		}
	}
	if remotes != "" {
		ref, err := g.Output(ctx, "symbolic-ref", "-q", "refs/remotes/origin/HEAD")
		if err != nil {
			return "", &Error{Code: report.CodeDefaultBranchUnknown, Message: "the repository has a remote but no refs/remotes/origin/HEAD; set it with git remote set-head origin --auto"}
		}
		res.Remote = "origin"
		res.DefaultBranch = strings.TrimPrefix(ref, "refs/remotes/origin/")
		sha, err := g.Output(ctx, "rev-parse", "--verify", "-q", ref)
		if err != nil {
			return "", &Error{Code: report.CodeDefaultBranchUnknown, Message: fmt.Sprintf("%s does not resolve to a commit", ref)}
		}
		res.RemoteSHA = ptr(sha)
		local(res.DefaultBranch)
		return ref, nil
	}
	name, err := g.Output(ctx, "var", "GIT_DEFAULT_BRANCH")
	if err != nil || name == "" {
		return "", &Error{Code: report.CodeDefaultBranchUnknown, Message: "git var GIT_DEFAULT_BRANCH gave no branch"}
	}
	res.Remote, res.DefaultBranch = "none", name
	local(name)
	if res.LocalSHA == nil {
		return "", &Error{Code: report.CodeDefaultBranchUnknown, Message: fmt.Sprintf("the repository has no remote and no local %s branch", name)}
	}
	return "refs/heads/" + name, nil
}

func (c *computer) add(code, path, format string, a ...any) {
	c.findings = append(c.findings, report.Finding{Code: code, Message: fmt.Sprintf(format, a...), Path: path})
}

// CommitMissing is ResolveCommit's reason for an ID no commit here has, as
// after a squash merge or in a clone without the old branch.
const CommitMissing = "does not exist in this repository"

// commitID matches an abbreviated or full commit ID.
var commitID = regexp.MustCompile(`^[0-9a-f]{4,64}$`)

// ResolveCommit returns the full ID of the commit a Review Log cell names, or
// why the cell names none, as the end of a sentence about it. Only the commit's
// own ID counts: HEAD, a branch or a tag can move to work nobody reviewed. A
// name that is also a branch or tag is refused whatever it points to now.
// A Git failure that says nothing about the commit is an error.
func ResolveCommit(ctx context.Context, g gitcmd.Git, id string) (sha, why string, err error) {
	if !commitID.MatchString(id) {
		return "", "is not a commit ID; a branch, a tag or HEAD can move", nil
	}
	refs, err := g.Output(ctx, "for-each-ref", "--format=%(refname)", "refs/heads/"+id, "refs/tags/"+id, "refs/remotes/*/"+id)
	if err != nil {
		return "", "", fmt.Errorf("looking for a branch or tag named %s: %w", id, err)
	}
	if slices.ContainsFunc(strings.Fields(refs), func(ref string) bool { return strings.HasSuffix(ref, "/"+id) }) {
		return "", "is also the name of a branch or tag, which can move; use the full commit ID", nil
	}
	sha, err = g.Output(ctx, "rev-parse", "--verify", "-q", "--end-of-options", id+"^{commit}")
	if err == nil && strings.HasPrefix(sha, id) {
		return sha, "", nil
	}
	if err == nil {
		// Git followed an annotated tag, whose own ID the cell names.
		return "", "is not a commit but a tag", nil
	}
	if gitcmd.ExitCode(err) < 0 {
		return "", "", fmt.Errorf("resolving %s: %w", id, err)
	}
	if kind, err := g.Output(ctx, "cat-file", "-t", id); err == nil {
		return "", "is not a commit but a " + kind, nil
	} else if gitcmd.ExitCode(err) < 0 {
		return "", "", fmt.Errorf("looking up %s: %w", id, err)
	}
	matches, err := g.Output(ctx, "rev-parse", "--disambiguate="+id)
	if err != nil {
		return "", "", fmt.Errorf("looking up %s: %w", id, err)
	}
	if len(strings.Fields(matches)) > 1 {
		return "", "is short for more than one object; use the full commit ID", nil
	}
	return "", CommitMissing, nil
}

// state answers one review's freshness. A non-empty base, the default
// branch's commit, measures covered drift on the default branch since the
// reviewed commit's merge base with it (spec reviews); an empty one measures
// covered changes from the reviewed commit to HEAD, leaving out what the
// default branch brought in (implementation reviews).
func (c *computer) state(kind, base string) (State, error) {
	s := State{Reasons: []string{}, VersionOnly: []string{}, Inherited: []string{}}
	rv := c.d.LatestReview(kind)
	stale := func(code, format string, a ...any) {
		s.Stale = true
		s.Reasons = append(s.Reasons, code)
		c.add(code, c.d.Path, "%s review %s: %s", kind, s.Review, fmt.Sprintf(format, a...))
	}
	if rv == nil {
		s.Stale = true
		s.Reasons = append(s.Reasons, report.CodeNoReview)
		c.add(report.CodeNoReview, c.d.Path, "the document has no %s review row", kind)
		return s, nil
	}
	s.Review, s.Commit = rv.ID, rv.Commit
	if !c.d.Rules().Re.ReviewID.MatchString(rv.ID) {
		stale(report.CodeReviewRowMalformed, "the last row has the ID %q, which has no review number", rv.ID)
		return s, nil
	}
	if rv.Dirty {
		stale(report.CodeDirtyTarget, "it reviewed uncommitted work (%s), which never counts as current", rv.RawCommit)
		return s, nil
	}
	reviewed, why, err := ResolveCommit(c.ctx, c.g, rv.Commit)
	if err != nil {
		return s, &Error{Code: report.CodeError, Message: err.Error()}
	}
	if why != "" {
		stale(report.CodeCommitUnreachable, "commit %s %s", rv.Commit, why)
		return s, nil
	}
	if _, err := c.g.Run(c.ctx, "merge-base", "--is-ancestor", reviewed, "HEAD"); err != nil {
		if gitcmd.ExitCode(err) != 1 {
			return s, &Error{Code: report.CodeError, Message: fmt.Sprintf("checking whether %s is an ancestor of HEAD: %v", rv.Commit, err)}
		}
		stale(report.CodeCommitUnreachable, "commit %s is not an ancestor of HEAD, as after a squash merge", rv.Commit)
		return s, nil
	}
	raw, err := c.g.Run(c.ctx, "show", reviewed+":"+c.d.Path)
	if err != nil || !bytes.Equal(doc.Baseline(raw, c.d.Rules()), c.base) {
		stale(report.CodeBaselineChanged, "the normative baseline differs from the reviewed commit %s", rv.Commit)
	}
	from, to, current := reviewed, c.head, c.head
	code, what := report.CodeCoveredChanged, "changed since the reviewed commit"
	if base != "" {
		if from, err = c.g.Output(c.ctx, "merge-base", reviewed, base); err != nil {
			return s, &Error{Code: report.CodeError, Message: fmt.Sprintf("finding the merge base of %s and the default branch: %v", rv.Commit, err)}
		}
		to, current = base, base
		code, what = report.CodeCoveredDrift, "changed on the default branch since the reviewed commit"
	}
	diff := []string{"diff", "--name-only", "-z", "--no-renames"}
	if base == "" {
		diff = append(diff, allSubmodules)
	}
	out, err := c.g.Run(c.ctx, append(diff, from, to)...)
	if err != nil {
		return s, &Error{Code: report.CodeError, Message: fmt.Sprintf("diffing covered paths: %v", err)}
	}
	exempt := intersect(c.declaration(reviewed), c.declaration(current))
	changed := c.covered(gitcmd.SplitZ(out))
	var paths []string
	for _, p := range changed {
		if e, ok := exempt[p]; ok && c.mode(from, p) == c.mode(to, p) && e.versionOnly(c.blob(from, p), c.blob(to, p)) {
			s.VersionOnly = append(s.VersionOnly, p)
			continue
		}
		paths = append(paths, p)
	}
	if base == "" {
		if off, ok := c.offCleanMerge(reviewed); ok {
			counted := slices.DeleteFunc(c.covered(off), func(p string) bool { return slices.Contains(s.VersionOnly, p) })
			for _, p := range paths {
				if !slices.Contains(counted, p) {
					s.Inherited = append(s.Inherited, p)
				}
			}
			paths = counted
		}
	}
	if len(paths) > 0 {
		s.Stale = true
		s.Reasons = append(s.Reasons, code)
		for _, p := range paths {
			if !slices.Contains(changed, p) {
				c.add(code, p, "%s review %s: covered path %s did not take the default branch's change to it", kind, rv.ID, p)
				continue
			}
			c.add(code, p, "%s review %s: covered path %s %s", kind, rv.ID, p, what)
		}
	}
	return s, nil
}

// declaration returns the freshness declaration committed at commit, or nil
// when there is none or it is invalid; an invalid one adds one finding.
func (c *computer) declaration(commit string) declaration {
	if d, ok := c.declarations[commit]; ok {
		return d
	}
	var d declaration
	if raw, err := c.g.Run(c.ctx, "show", commit+":"+DeclarationPath); err == nil {
		parsed, perr := parseDeclaration(raw)
		if perr != nil {
			if !c.invalid[commit] {
				c.invalid[commit] = true
				short := commit
				if len(short) > 7 {
					short = short[:7]
				}
				c.add(report.CodeFreshSettingsInvalid, DeclarationPath, "%s at %s is invalid, so no change counts as version-only: %v", DeclarationPath, short, perr)
			}
		} else {
			d = parsed
		}
	}
	c.declarations[commit] = d
	return d
}

// mode returns the path's Git file mode at commit, or "" when it has none.
func (c *computer) mode(commit, path string) string {
	out, err := c.g.Output(c.ctx, "--literal-pathspecs", "ls-tree", commit, "--", path)
	if err != nil {
		return ""
	}
	mode, _, _ := strings.Cut(out, " ")
	return mode
}

// blob returns the file at commit, or nil when it has none.
func (c *computer) blob(commit, path string) []byte {
	raw, err := c.g.Run(c.ctx, "cat-file", "blob", commit+":"+path)
	if err != nil {
		return nil
	}
	return raw
}

func (c *computer) covered(paths []string) []string {
	var out []string
	for _, p := range paths {
		if p != c.d.Path && doc.MatchCovers(c.d.Covers, p) && !slices.Contains(out, p) {
			out = append(out, p)
		}
	}
	slices.Sort(out)
	return out
}

func (c *computer) tree() (Tree, error) {
	out, err := c.g.Run(c.ctx, "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all")
	if err != nil {
		return Tree{}, &Error{Code: report.CodeError, Message: fmt.Sprintf("reading the working tree status: %v", err)}
	}
	var paths []string
	for _, rec := range gitcmd.SplitZ(out) {
		if len(rec) > 3 {
			paths = append(paths, rec[3:])
		}
	}
	t := Tree{Paths: c.covered(paths)}
	if t.Paths == nil {
		t.Paths = []string{}
	}
	t.Clean = len(t.Paths) == 0
	for _, p := range t.Paths {
		c.add(report.CodeFeatureTreeDirty, p, "covered path %s has staged, unstaged or untracked changes; commit this feature's changes before review", p)
	}
	return t, nil
}

// Command answers vh-adlc fresh.
func Command(ctx context.Context, ko knowledge.Options, docPath string) *report.Report {
	env, rep := doc.Open(ctx, "fresh", ko, docPath)
	if rep != nil {
		return rep
	}
	if len(env.Doc.Shape) > 0 {
		return env.Report("fresh", report.Malformed, env.Doc.Shape...)
	}
	res, findings, err := Compute(ctx, env.K.Git, env.Doc)
	if err != nil {
		return env.Report("fresh", report.Error, ErrorFinding(err))
	}
	rep = env.Report("fresh", report.Answered, findings...)
	rep.Data = res
	return rep
}

// ErrorFinding turns a Compute error into its finding.
func ErrorFinding(err error) report.Finding {
	var e *Error
	if errors.As(err, &e) {
		return report.Finding{Code: e.Code, Message: e.Message}
	}
	return report.Finding{Code: report.CodeError, Message: err.Error()}
}
