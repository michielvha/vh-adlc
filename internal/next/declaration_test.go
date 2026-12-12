package next

import (
	"slices"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/doc"
	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/rules"
	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// An invalid freshness declaration is reported without changing the action
// (docs/specs/version-only-freshness.md, AC-05).
func TestInvalidFreshnessDeclarationIsReported(t *testing.T) {
	run := func(invalid bool) (*Data, []report.Finding) {
		f := testrepo.Complete(t)
		tasksDone(f)
		if invalid {
			f.Write(".vh-adlc/fresh.yaml", "schema_version: 2\n")
		}
		f.Commit("tasks done")
		r, err := rules.Parse([]byte(testrepo.Standard()))
		if err != nil {
			t.Fatal(err)
		}
		d := doc.Parse(testrepo.FeaturePath, []byte(f.Text), r)
		data, findings, err := Evaluate(t.Context(), gitcmd.Git{Dir: f.Dir, Env: testrepo.Env(f.Home)}, d)
		if err != nil {
			t.Fatal(err)
		}
		return data, findings
	}
	want, _ := run(false)
	got, findings := run(true)
	if got.Action != want.Action || got.Rule != want.Rule {
		t.Fatalf("next = %+v, want %+v", got, want)
	}
	if !slices.ContainsFunc(findings, func(x report.Finding) bool { return x.Code == report.CodeFreshSettingsInvalid }) {
		t.Fatalf("findings = %+v", findings)
	}
}

// With tasks still open, next answers implement before any freshness rule,
// and still reports an invalid declaration (implementation re-check R-4).
func TestInvalidFreshnessDeclarationIsReportedWithOpenTasks(t *testing.T) {
	f := testrepo.Complete(t)
	f.Write(".vh-adlc/fresh.yaml", "schema_version: 2\n")
	f.Commit("open tasks")
	// The advisory conventions have no spec freshness rule, so nothing before
	// the open-tasks rule computes freshness.
	std := strings.Replace(testrepo.Standard(), "  - { status: [draft, planned, in-progress], when: not spec_review_fresh, do: spec review }\n", "", 1)
	if std == testrepo.Standard() {
		t.Fatal("the standard kept its spec freshness rule")
	}
	r, err := rules.Parse([]byte(std))
	if err != nil {
		t.Fatal(err)
	}
	d := doc.Parse(testrepo.FeaturePath, []byte(f.Text), r)
	data, findings, err := Evaluate(t.Context(), gitcmd.Git{Dir: f.Dir, Env: testrepo.Env(f.Home)}, d)
	if err != nil {
		t.Fatal(err)
	}
	if data.Action != "implement" {
		t.Fatalf("next = %+v", data)
	}
	if !slices.ContainsFunc(findings, func(x report.Finding) bool { return x.Code == report.CodeFreshSettingsInvalid }) {
		t.Fatalf("findings = %+v", findings)
	}
}
