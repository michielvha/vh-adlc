package gate

import (
	"slices"
	"testing"

	"github.com/michielvha/vh-adlc/internal/report"
)

// An invalid freshness declaration is reported without changing the verdict
// (docs/specs/version-only-freshness.md, AC-05).
func TestInvalidFreshnessDeclarationIsReported(t *testing.T) {
	build := func(invalid bool) *fixture {
		f := complete(t)
		f.Edit("- [ ] T1 ", "- [x] T1 ")
		f.Edit("- [ ] T2 ", "- [x] T2 ")
		if invalid {
			f.Write(".vh-adlc/fresh.yaml", "schema_version: 2\n")
		}
		f.Commit("tasks done")
		return f
	}
	plain, withFile := build(false), build(true)
	wantData, wantFindings, wantResult := plain.gate("complete")
	data, findings, result := withFile.gate("complete")
	if result != wantResult || !slices.Equal(data.Failing, wantData.Failing) || data.Transition != wantData.Transition {
		t.Fatalf("gate changed: %q %q, want %q %q", result, data.Failing, wantResult, wantData.Failing)
	}
	if slices.ContainsFunc(wantFindings, func(x report.Finding) bool { return x.Code == report.CodeFreshSettingsInvalid }) {
		t.Fatalf("finding without a declaration: %+v", wantFindings)
	}
	if !slices.ContainsFunc(findings, func(x report.Finding) bool { return x.Code == report.CodeFreshSettingsInvalid }) {
		t.Fatalf("findings = %+v, want %s", findings, report.CodeFreshSettingsInvalid)
	}
}
