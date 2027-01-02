// Package gate evaluates the rules block's conditions on a feature document
// and decides whether a status change is allowed.
package gate

import (
	"bytes"
	"context"
	"fmt"
	"slices"
	"strings"

	"github.com/michielvha/vh-adlc/internal/doc"
	"github.com/michielvha/vh-adlc/internal/fresh"
	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/knowledge"
	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/rules"
)

// Evaluator answers conditions for one document. Freshness is computed once,
// when a condition first needs it.
type Evaluator struct {
	ctx      context.Context
	g        gitcmd.Git
	d        *doc.Doc
	r        *rules.Rules
	fresh    *fresh.Result
	reasons  map[string]string
	findings []report.Finding
}

// NewEvaluator returns an evaluator for the document.
func NewEvaluator(ctx context.Context, g gitcmd.Git, d *doc.Doc) *Evaluator {
	return &Evaluator{ctx: ctx, g: g, d: d, r: d.Rules(), reasons: map[string]string{}}
}

// Holds reports whether the condition holds. An error means it could not be
// decided, for example because the default branch is unknown.
func (e *Evaluator) Holds(cond string) (bool, error) {
	ok, why, err := e.eval(cond)
	if err != nil {
		return false, err
	}
	if !ok {
		e.reasons[cond] = why
	}
	return ok, nil
}

// Reason returns why a condition last failed.
func (e *Evaluator) Reason(cond string) string { return e.reasons[cond] }

// FreshFindings returns the findings freshness produced, if it was computed.
func (e *Evaluator) FreshFindings() []report.Finding { return e.findings }

// DiagnosticFindings returns the freshness findings a caller reports
// without them changing its verdict: an invalid freshness declaration. It
// computes freshness when no condition needed it, so a verdict reached
// before any freshness rule still reports the declaration; an error there
// leaves the diagnostics empty and the verdict as it was.
func (e *Evaluator) DiagnosticFindings() []report.Finding {
	if e.fresh == nil {
		_, _ = e.freshness()
	}
	var out []report.Finding
	for _, f := range e.findings {
		if f.Code == report.CodeFreshSettingsInvalid {
			out = append(out, f)
		}
	}
	return out
}

func (e *Evaluator) freshness() (*fresh.Result, error) {
	if e.fresh == nil {
		res, findings, err := fresh.Compute(e.ctx, e.g, e.d)
		if err != nil {
			return nil, err
		}
		e.fresh, e.findings = res, findings
	}
	return e.fresh, nil
}

func (e *Evaluator) eval(cond string) (bool, string, error) {
	d := e.d
	switch cond {
	case report.ConditionLinesKnown:
		unknown := d.UnknownLines()
		if len(unknown) == 0 {
			return true, "", nil
		}
		return false, fmt.Sprintf("%d line(s) have no allowed form; line %d: %s", len(unknown), unknown[0].Line, unknown[0].Message), nil
	case "no_open_questions":
		return len(d.OpenQuestions) == 0, fmt.Sprintf("Open Questions holds %d unanswered question(s)", len(d.OpenQuestions)), nil
	case "test_plan_complete":
		planned := d.TestPlanIDs()
		var missing []string
		for _, c := range d.Criteria {
			if !slices.Contains(planned, c.ID) {
				missing = append(missing, c.ID)
			}
		}
		return d.TestPlan != nil && len(missing) == 0, "no Test Plan row for " + strings.Join(missing, ", "), nil
	case "spec_review_fresh", "impl_review_fresh":
		f, err := e.freshness()
		if err != nil {
			return false, "", err
		}
		s, kind := f.SpecReview, rules.KindSpec
		if cond == "impl_review_fresh" {
			s, kind = f.ImplementationReview, rules.KindImplementation
		}
		return !s.Stale, fmt.Sprintf("the latest %s review is stale: %s", kind, strings.Join(s.Reasons, ", ")), nil
	case "spec_review_clean":
		rv := d.LatestReview(rules.KindSpec)
		if rv == nil {
			return false, "there is no spec review", nil
		}
		why := fmt.Sprintf("spec review %s is not well formed or has a blocking finding", rv.ID)
		if s := d.SubsectionFor(rv.ID); s != nil && s.Cut != "" {
			why = fmt.Sprintf("spec review %s may not be complete: %s", rv.ID, s.Cut)
		}
		return e.specClean(rv), why, nil
	case "revision_reviewed":
		return e.revisionReviewed()
	case "accepted":
		return e.accepted()
	case "tasks_populated":
		return len(d.Tasks) > 0, "no line matches task_line", nil
	case "tasks_open":
		return slices.ContainsFunc(d.Tasks, func(t doc.Task) bool { return !t.Ticked }), "every task is ticked", nil
	case "tasks_done":
		var open []string
		for _, t := range d.Tasks {
			if !t.Ticked {
				open = append(open, t.ID)
			}
		}
		return len(open) == 0, "unticked: " + strings.Join(open, ", "), nil
	case "on_feature_branch_if_set":
		if d.Branch == "" {
			return true, "", nil
		}
		current, err := e.g.Output(e.ctx, "branch", "--show-current")
		if err != nil {
			return false, "", fmt.Errorf("reading the current branch: %w", err)
		}
		return current == d.Branch, fmt.Sprintf("the document belongs to branch %s, but the current branch is %q", d.Branch, current), nil
	case "all_met":
		var open []string
		for _, c := range d.Criteria {
			if !settled(c) {
				open = append(open, c.ID)
			}
		}
		return len(open) == 0, "not ticked with evidence or residualised: " + strings.Join(open, ", "), nil
	case "criterion_met":
		return e.criterionMet()
	case "impl_review_clean":
		return e.implClean()
	case "feature_tree_clean":
		f, err := e.freshness()
		if err != nil {
			return false, "", err
		}
		return f.FeatureTree.Clean, "covered changes are not committed: " + strings.Join(f.FeatureTree.Paths, ", "), nil
	}
	return false, "", fmt.Errorf("unknown condition %q", cond)
}

// residualised reports whether the criterion is unticked with a residual.
func residualised(c doc.Criterion) bool { return !c.Ticked && c.Residual }

// settled reports whether the criterion is ticked with evidence or residualised.
func settled(c doc.Criterion) bool { return c.Ticked && c.Evidence || residualised(c) }

func (e *Evaluator) specClean(rv *doc.Review) bool {
	s := e.d.SubsectionFor(rv.ID)
	return s != nil && s.Cut == "" && e.r.SpecRecords(s.Lines).Clean()
}

func (e *Evaluator) accepted() (bool, string, error) {
	a := e.d.LatestAcceptance()
	if a == nil {
		return false, "there is no acceptance row" + e.reviewToAccept(), nil
	}
	rv := e.d.ReviewByID(a.ID)
	if rv == nil || rv.Kind != rules.KindSpec || !e.specClean(rv) {
		return false, fmt.Sprintf("the acceptance names %s, which is not a clean spec review", a.ID), nil
	}
	if rv.Dirty {
		return false, fmt.Sprintf("the acceptance names %s, which reviewed uncommitted work (%s); review and accept a commit", rv.ID, rv.RawCommit), nil
	}
	// A missing reviewed commit is tolerated: old branches disappear, and the
	// accepted commit below still has to exist and hold the current text.
	if _, why, err := fresh.ResolveCommit(e.ctx, e.g, rv.Commit); err != nil {
		return false, "", err
	} else if why != "" && why != fresh.CommitMissing {
		return false, fmt.Sprintf("the acceptance names %s, whose commit %s %s", rv.ID, rv.Commit, why), nil
	}
	if a.Dirty {
		return false, fmt.Sprintf("the acceptance names uncommitted work (%s), and only a commit can be accepted", a.RawCommit), nil
	}
	commit, why, err := fresh.ResolveCommit(e.ctx, e.g, a.Commit)
	if err != nil {
		return false, "", err
	}
	if why != "" {
		return false, fmt.Sprintf("the accepted commit %s %s", a.Commit, why), nil
	}
	text, err := e.baselineAt(commit, e.d.Path)
	if err != nil {
		return false, "", err
	}
	if text == nil || !bytes.Equal(text, e.d.Baseline()) {
		return false, fmt.Sprintf("the normative baseline changed since the accepted commit %s", a.Commit) + e.reviewToAccept(), nil
	}
	return true, "", nil
}

// baselineAt returns the normative baseline of the document that has the path
// at the commit, or nil when there is none.
func (e *Evaluator) baselineAt(commit, path string) ([]byte, error) {
	raw, err := e.g.Run(e.ctx, "show", commit+":"+path)
	if err != nil && gitcmd.ExitCode(err) < 0 {
		return nil, fmt.Errorf("reading %s at commit %s: %w", path, commit, err)
	}
	if err != nil {
		return nil, nil
	}
	return doc.Baseline(raw, e.r), nil
}

// textAt returns the document's normative baseline at the commit, under its path
// or the earlier name pathAt finds, or nil.
func (e *Evaluator) textAt(commit string) ([]byte, error) {
	text, err := e.baselineAt(commit, e.d.Path)
	if err != nil || text != nil {
		return text, err
	}
	path, err := e.pathAt(commit)
	if err != nil || path == "" {
		return nil, err
	}
	return e.baselineAt(commit, path)
}

// pathAt returns the path the document had at the commit, when Git finds that it
// was renamed between that commit and the latest spec review or HEAD, or "".
// Git pairs files by likeness, so when more than one feature document left its
// path, the pair is not trusted.
func (e *Evaluator) pathAt(commit string) (string, error) {
	later := []string{"HEAD"}
	if rv := e.d.LatestReview(rules.KindSpec); rv != nil {
		reviewed, why, err := fresh.ResolveCommit(e.ctx, e.g, rv.Commit)
		if err != nil {
			return "", err
		}
		if why == "" {
			later = []string{reviewed, "HEAD"}
		}
	}
	for _, to := range later {
		out, err := e.g.Run(e.ctx, "diff", "--find-renames", "-l0", "--diff-filter=RD", "--name-status", "-z", commit, to)
		if err != nil {
			return "", fmt.Errorf("looking for an earlier name of %s: %w", e.d.Path, err)
		}
		// A rename is its score, the old and the new path; a deletion is D and
		// its path.
		found, left := "", 0
		for f := gitcmd.SplitZ(out); len(f) >= 2; {
			old, n := f[1], 2
			if f[0] != "D" && len(f) >= 3 {
				n = 3
				if f[2] == e.d.Path {
					found = old
				}
			}
			f = f[n:]
			if !strings.HasSuffix(old, ".md") {
				continue
			}
			raw, err := e.g.Run(e.ctx, "show", commit+":"+old)
			if err != nil {
				return "", fmt.Errorf("reading %s at commit %s: %w", old, commit, err)
			}
			if doc.Parse(old, raw, e.r).Status != "" {
				left++
			}
		}
		if found != "" && left == 1 {
			return found, nil
		}
	}
	return "", nil
}

// reviewToAccept names the latest spec review and the commit it read, so the
// owner can compare that text with the one offered for acceptance. Only a page
// with revision_reviewed gets it; on an older page the output stays as it was.
func (e *Evaluator) reviewToAccept() string {
	rv := e.d.LatestReview(rules.KindSpec)
	if rv == nil || !e.r.Names("revision_reviewed") {
		return ""
	}
	return fmt.Sprintf("; the latest spec review, %s, read %s", rv.ID, rv.RawCommit)
}

// revisionReviewed compares the document with the last acceptance of another
// text. After such a change the latest spec review must be newer than the one
// that acceptance names, and must have read a text other than the accepted one.
// When the accepted commit does not have the document and Git finds no certain
// earlier name, the review must have read exactly the current text.
func (e *Evaluator) revisionReviewed() (bool, string, error) {
	current := e.d.Baseline()
	var last *doc.Review
	var accepted []byte
	var unfound bool
	var changed string
	for _, a := range e.d.Acceptances() {
		commit, why, err := fresh.ResolveCommit(e.ctx, e.g, a.Commit)
		if err != nil {
			return false, "", err
		}
		var text []byte
		if why == "" {
			if text, err = e.textAt(commit); err != nil {
				return false, "", err
			}
		}
		// The text of a commit that is gone counts as another one.
		if text == nil || !bytes.Equal(text, current) {
			last, accepted, unfound = a, text, why == "" && text == nil
			changed = fmt.Sprintf("the text differs from the one accepted on %s at %s", a.ID, a.RawCommit)
			if why != "" {
				changed = fmt.Sprintf("the text accepted on %s cannot be read, because the commit %s %s", a.ID, a.Commit, why)
			} else if unfound {
				changed = fmt.Sprintf("the commit accepted on %s, %s, has no %s and Git finds no certain earlier name of it, so the document needs a new review of its current text", a.ID, a.RawCommit, e.d.Path)
			}
		}
	}
	if last == nil {
		return true, "", nil
	}
	rv := e.d.LatestReview(rules.KindSpec)
	if rv == nil || doc.CompareReviews(rv.ID, last.ID) <= 0 {
		return false, changed + ", and there is no newer spec review", nil
	}
	if rv.Dirty {
		return false, fmt.Sprintf("%s, and %s reviewed uncommitted work (%s)", changed, rv.ID, rv.RawCommit), nil
	}
	commit, why, err := fresh.ResolveCommit(e.ctx, e.g, rv.Commit)
	if err != nil {
		return false, "", err
	}
	// The number of a review whose commit is gone is the only evidence left.
	if why == fresh.CommitMissing && !unfound {
		return true, "", nil
	}
	if why != "" {
		return false, fmt.Sprintf("%s, and the commit %s of %s %s", changed, rv.Commit, rv.ID, why), nil
	}
	read, err := e.textAt(commit)
	if err != nil {
		return false, "", err
	}
	if read == nil {
		return false, fmt.Sprintf("%s, and the document does not exist at %s, which %s names", changed, rv.RawCommit, rv.ID), nil
	}
	if unfound && !bytes.Equal(read, current) {
		return false, fmt.Sprintf("%s, and %s read another one", changed, rv.ID), nil
	}
	if bytes.Equal(read, accepted) {
		return false, fmt.Sprintf("%s, and %s read only that accepted text", changed, rv.ID), nil
	}
	return true, "", nil
}

// criterionMet reports whether one criterion is both ticked with evidence and
// met in the latest implementation review.
func (e *Evaluator) criterionMet() (bool, string, error) {
	const why = "no criterion is both ticked with evidence and met in the latest implementation review"
	rv := e.d.LatestReview(rules.KindImplementation)
	if rv == nil {
		return false, why, nil
	}
	s := e.d.SubsectionFor(rv.ID)
	if s == nil {
		return false, why, nil
	}
	recs, _ := e.r.ImplRecords(s.Lines)
	for _, c := range e.d.Criteria {
		if c.Ticked && c.Evidence && slices.ContainsFunc(recs, func(r rules.ImplRecord) bool { return r.ID == c.ID && r.Verdict == rules.VerdictMet }) {
			return true, "", nil
		}
	}
	return false, why, nil
}

func (e *Evaluator) implClean() (bool, string, error) {
	rv := e.d.LatestReview(rules.KindImplementation)
	if rv == nil {
		return false, "there is no implementation review", nil
	}
	s := e.d.SubsectionFor(rv.ID)
	if s == nil {
		return false, fmt.Sprintf("implementation review %s has no records", rv.ID), nil
	}
	if s.Cut != "" {
		return false, fmt.Sprintf("implementation review %s may not be complete: %s", rv.ID, s.Cut), nil
	}
	recs, ok := e.r.ImplRecords(s.Lines)
	if !ok {
		return false, fmt.Sprintf("implementation review %s has incomplete records", rv.ID), nil
	}
	byID := map[string][]rules.ImplRecord{}
	for _, r := range recs {
		byID[r.ID] = append(byID[r.ID], r)
	}
	var problems []string
	for _, c := range e.d.Criteria {
		got := byID[c.ID]
		delete(byID, c.ID)
		switch {
		case len(got) != 1:
			problems = append(problems, fmt.Sprintf("%s has %d records", c.ID, len(got)))
		case got[0].Text != c.Text:
			problems = append(problems, c.ID+" record text differs from the accepted text")
		case got[0].Verdict != rules.VerdictMet && !residualised(c):
			problems = append(problems, fmt.Sprintf("%s is %s without a residual", c.ID, got[0].Verdict))
		}
	}
	extra := make([]string, 0, len(byID))
	for id := range byID {
		extra = append(extra, id)
	}
	slices.Sort(extra)
	for _, id := range extra {
		problems = append(problems, id+" is not a current criterion")
	}
	return len(problems) == 0, fmt.Sprintf("implementation review %s: %s", rv.ID, strings.Join(problems, "; ")), nil
}

// Data is the answer of vh-adlc gate.
type Data struct {
	Document   string   `json:"document"`
	Current    string   `json:"current"`
	Target     string   `json:"target"`
	Transition string   `json:"transition"`
	Failing    []string `json:"failing"`
	Line       string   `json:"line"`
}

// Evaluate decides whether the document may move to target. revision is the
// resolved docs revision, used in the status-commit line.
func Evaluate(ctx context.Context, g gitcmd.Git, d *doc.Doc, target, revision string) (*Data, []report.Finding, report.Result, error) {
	r := d.Rules()
	data := &Data{Document: d.Path, Current: d.Status, Target: target, Failing: []string{}}
	var findings []report.Finding
	failures := []string{}
	switch {
	case target == d.Status:
		data.Transition = "re-check"
	case slices.Contains(r.Transitions[d.Status], target):
		data.Transition = "allowed"
	default:
		data.Transition = "not-allowed"
		failures = append(failures, report.CodeTransitionNotAllowed)
		findings = append(findings, report.Finding{Code: report.CodeTransitionNotAllowed, Message: fmt.Sprintf("the rules do not allow %s to %s", d.Status, target), Path: d.Path})
	}
	e := NewEvaluator(ctx, g, d)
	for _, cond := range r.Gates[target] {
		ok, err := e.Holds(cond)
		if err != nil {
			return nil, nil, report.Error, err
		}
		if !ok {
			data.Failing = append(data.Failing, cond)
			if cond == report.ConditionLinesKnown {
				findings = append(findings, d.UnknownLines()...)
				continue
			}
			findings = append(findings, report.Finding{Code: cond, Message: e.Reason(cond), Path: d.Path})
		}
	}
	failures = append(failures, data.Failing...)
	findings = append(findings, e.DiagnosticFindings()...)
	short := revision
	if len(short) > 7 {
		short = short[:7]
	}
	result := report.Pass
	data.Line = fmt.Sprintf("vh-adlc gate %s: pass (rules %d, docs %s)", target, r.Schema, short)
	if len(failures) > 0 {
		result = report.Fail
		data.Line = fmt.Sprintf("vh-adlc gate %s: fail (%s; rules %d, docs %s)", target, strings.Join(failures, ", "), r.Schema, short)
	}
	return data, findings, result, nil
}

// Command answers vh-adlc gate.
func Command(ctx context.Context, ko knowledge.Options, target, docPath string) *report.Report {
	env, rep := doc.Open(ctx, "gate", ko, docPath)
	if rep != nil {
		return rep
	}
	if !slices.Contains(env.K.Rules.Statuses, target) {
		return env.Report("gate", report.Usage, report.Finding{Code: report.CodeUsage, Message: fmt.Sprintf("%q is not one of the rules' statuses", target)})
	}
	if len(env.Doc.Shape) > 0 {
		return env.Report("gate", report.Malformed, env.Doc.Shape...)
	}
	data, findings, result, err := Evaluate(ctx, env.K.Git, env.Doc, target, env.K.Revision)
	if err != nil {
		return env.Report("gate", report.Error, fresh.ErrorFinding(err))
	}
	rep = env.Report("gate", result, findings...)
	rep.Data = data
	return rep
}
