package next

import (
	"slices"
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
