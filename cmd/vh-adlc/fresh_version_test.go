package main

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// The built binary leaves a real lock commit out of an implementation
// review's freshness under vh-adlc's own declaration
// (docs/specs/version-only-freshness.md, AC-06). testdata/fresh-version holds
// the three files at 16d5ff4b^ (before) and 16d5ff4b (after), the release
// bot's "lock the binary" commit, named with / replaced by _.
func TestFreshVersionOnly(t *testing.T) {
	src, a, _ := docs(t)
	paths := []string{"plugins/vh-adlc/plugin.json", "plugins/vh-adlc/.claude-plugin/plugin.json", "plugins/vh-adlc/vh-adlc.lock.json"}
	declaration, err := os.ReadFile(filepath.Join("..", "..", ".vh-adlc", "fresh.yaml"))
	if err != nil {
		t.Fatal(err)
	}
	write := func(f *testrepo.Feature, side string) {
		for _, p := range paths {
			b, err := os.ReadFile(filepath.Join("testdata", "fresh-version", side, strings.ReplaceAll(p, "/", "_")))
			if err != nil {
				t.Fatal(err)
			}
			f.Write(p, string(b))
		}
	}

	text := strings.Replace(testrepo.File("docs/conforming.md"), "  - config.yml\n", "  - config.yml\n  - plugins/\n", 1)
	f := testrepo.Planned(t, text)
	f.Git("switch", "-q", "-c", "feat")
	f.Edit("status: draft", "status: in-progress\nbranch: feat")
	f.Write(".vh-adlc/fresh.yaml", string(declaration))
	write(f, "before")
	built := f.Commit("build")[:7]
	f.Row("R-2", "implementation", built, "fable", "procedural", "Review.", testrepo.AllMet)
	f.Commit("record")
	write(f, "after")
	f.Commit("chore(vh-adlc): lock the binary")

	out := runBinary(t, t.TempDir(), "fresh", testrepo.FeaturePath, "--repo", f.Dir, "--plugin-pin", a, "--docs-source", src)
	if out.exit != 0 {
		t.Fatalf("exit %d: %s", out.exit, out.stdout)
	}
	var rep struct {
		Data struct {
			Implementation struct {
				Stale       bool     `json:"stale"`
				VersionOnly []string `json:"version_only"`
			} `json:"implementation_review"`
		} `json:"data"`
	}
	if err := json.Unmarshal(out.stdout, &rep); err != nil {
		t.Fatalf("%v: %s", err, out.stdout)
	}
	want := slices.Sorted(slices.Values(paths))
	if rep.Data.Implementation.Stale || !slices.Equal(rep.Data.Implementation.VersionOnly, want) {
		t.Fatalf("implementation review = %+v, want fresh with %q: %s", rep.Data.Implementation, want, out.stdout)
	}
}

// A malformed declaration on a feature branch is reported before the first
// implementation review, even when next can answer from open tasks alone.
func TestFreshInvalidDeclarationBeforeImplementationReview(t *testing.T) {
	standard := strings.Replace(testrepo.Standard(), "  - { status: [draft, planned, in-progress], when: not spec_review_fresh, do: spec review }\n", "", 1)
	docs, revisions := testrepo.DocsRepo(t, map[string]string{"conventions/feature-documents.md": standard})
	const declarationPath = ".vh-adlc/fresh.yaml"
	const declaration = "schema_version: 1\nversion_only:\n  - path: src/m.json\n    version: version\n"
	f := testrepo.Planned(t, testrepo.File("docs/conforming.md"))
	f.Write(declarationPath, declaration)
	f.Commit("declare versions on main")
	f.Git("push", "-q", "origin", "main")
	f.Git("switch", "-q", "-c", "feat")
	f.Edit("status: draft", "status: in-progress\nbranch: feat")
	f.Commit("start implementation")

	type answer struct {
		Result   string           `json:"result"`
		Data     json.RawMessage  `json:"data"`
		Findings []report.Finding `json:"findings"`
		exit     int
	}
	commands := [][]string{
		{"fresh", testrepo.FeaturePath},
		{"gate", "complete", testrepo.FeaturePath},
		{"next", testrepo.FeaturePath},
	}
	run := func() []answer {
		t.Helper()
		flags := []string{"--repo", f.Dir, "--plugin-pin", revisions[0], "--docs-source", docs}
		var answers []answer
		for _, command := range commands {
			out := runBinary(t, t.TempDir(), cmdline(flags, command...)...)
			var got answer
			if err := json.Unmarshal(out.stdout, &got); err != nil {
				t.Fatalf("%v: %v: %s", command, err, out.stdout)
			}
			got.exit = out.exit
			answers = append(answers, got)
		}
		return answers
	}
	invalidFindings := func(a answer) []report.Finding {
		var findings []report.Finding
		for _, finding := range a.Findings {
			if finding.Code == report.CodeFreshSettingsInvalid {
				findings = append(findings, finding)
			}
		}
		return findings
	}

	baseline := run()
	if baseline[0].Result != "answered" || baseline[1].Result != "fail" || baseline[2].Result != "answered" ||
		!bytes.Contains(baseline[2].Data, []byte(`"action":"implement"`)) {
		t.Fatalf("fixture did not reach the expected results: %+v", baseline)
	}
	f.Write(declarationPath, declaration+"    with: [null]\n")
	bad := f.Commit("malform the feature branch declaration")[:7]
	var matching []report.Finding
	for i, got := range run() {
		want := baseline[i]
		if len(invalidFindings(want)) != 0 || got.exit != want.exit || got.Result != want.Result || !bytes.Equal(got.Data, want.Data) {
			t.Errorf("%v: result or data changed on invalid declaration: %s, want %s", commands[i], got.Data, want.Data)
		}
		found := invalidFindings(got)
		if len(found) != 1 || found[0].Path != declarationPath || !strings.Contains(found[0].Message, bad) {
			t.Errorf("%v: got %v, want one finding naming the malformed feature commit %s", commands[i], found, bad)
		}
		if i == 0 {
			matching = found
		} else if !slices.Equal(found, matching) {
			t.Errorf("%v: findings differ from fresh: %v, want %v", commands[i], found, matching)
		}
	}
}
