package main

import (
	"bytes"
	"encoding/json"
	"flag"
	"io"
	"slices"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/testrepo"
)

func TestVersion(t *testing.T) {
	var out bytes.Buffer
	code := run(t.Context(), []string{"--version"}, &out)
	if code != 0 {
		t.Fatalf("exit = %d, want 0", code)
	}
	if got, want := out.String(), "vh-adlc dev\n"; got != want {
		t.Fatalf("output = %q, want %q", got, want)
	}
}

func TestCockpitHelpInCoreBinary(t *testing.T) {
	var out bytes.Buffer
	if code := run(t.Context(), []string{"cockpit", "--help"}, &out); code != 0 {
		t.Fatalf("cockpit --help exited %d: %s", code, out.String())
	}
	for _, line := range []string{
		"Session Cockpit", "codex://threads/", "read-only", "--events-dir",
		"Observe", "Keep warm", "Compact when idle", "/compact",
	} {
		if !bytes.Contains(out.Bytes(), []byte(line)) {
			t.Errorf("cockpit help is missing %q", line)
		}
	}
}

func TestUsage(t *testing.T) {
	tests := []struct {
		name string
		args []string
	}{
		{"no arguments", nil},
		{"unknown command", []string{"frobnicate"}},
		{"review without check", []string{"review"}},
		{"gate without arguments", []string{"gate", "--plugin-pin", "0123456789abcdef0123456789abcdef01234567"}},
		{"missing plugin pin", []string{"lint", "doc.md"}},
		{"short plugin pin", []string{"lint", "doc.md", "--plugin-pin", "0123abc"}},
		{"unknown flag", []string{"lint", "--frob", "doc.md"}},
		{"settings without read", []string{"settings"}},
		{"settings read without stdin", []string{"settings", "read"}},
		{"settings read with an argument", []string{"settings", "read", "--stdin", "file.yaml"}},
		{"clean with an argument", []string{"clean", "extra"}},
		{"clean with a bad age", []string{"clean", "--older-than", "soon"}},
		{"clean with a negative age", []string{"clean", "--older-than", "-2h"}},
		{"env with an argument", []string{"env", "extra"}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var out bytes.Buffer
			code := run(t.Context(), tt.args, &out)
			if code != 2 {
				t.Fatalf("exit = %d, want 2; output %s", code, out.String())
			}
			var got struct {
				SchemaVersion int    `json:"schema_version"`
				Result        string `json:"result"`
				Findings      []struct {
					Code string `json:"code"`
				} `json:"findings"`
			}
			if err := json.Unmarshal(out.Bytes(), &got); err != nil {
				t.Fatalf("output is not one JSON object: %v: %s", err, out.String())
			}
			if got.SchemaVersion != 1 || got.Result != "usage" {
				t.Fatalf("schema_version = %d, result = %q", got.SchemaVersion, got.Result)
			}
			if len(got.Findings) != 1 || got.Findings[0].Code != "usage" {
				t.Fatalf("findings = %+v, want one usage finding", got.Findings)
			}
		})
	}
}

func TestInterleavedFlags(t *testing.T) {
	tests := []struct {
		name string
		args []string
		want []string
	}{
		{"flags first", []string{"--review", "R-1", "--returned", "f", "doc.md"}, []string{"doc.md"}},
		{"flags after", []string{"doc.md", "--review", "R-1", "--returned", "f"}, []string{"doc.md"}},
		{"mixed", []string{"--review", "R-1", "doc.md", "--returned", "f", "other"}, []string{"doc.md", "other"}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			fs, review, returned := newTestFlagSet()
			got, err := parseInterleaved(fs, tt.args)
			if err != nil {
				t.Fatal(err)
			}
			if *review != "R-1" || *returned != "f" {
				t.Fatalf("review = %q, returned = %q", *review, *returned)
			}
			if !slices.Equal(got, tt.want) {
				t.Fatalf("positionals = %q, want %q", got, tt.want)
			}
		})
	}
}

func newTestFlagSet() (fs *flag.FlagSet, review, returned *string) {
	fs = flag.NewFlagSet("test", flag.ContinueOnError)
	fs.SetOutput(io.Discard)
	return fs, fs.String("review", "", ""), fs.String("returned", "", "")
}

// TestRefusedLines runs the built binary on one refused line in each section
// that the gates read. With the page that names lines_known, lint and gate each
// give exactly one finding for it; with the older page the gate passes.
func TestRefusedLines(t *testing.T) {
	docs, revisions := testrepo.DocsRepo(t,
		map[string]string{"conventions/feature-documents.md": testrepo.StandardStrict()},
		map[string]string{"conventions/feature-documents.md": testrepo.Standard()},
	)
	const criterion, task = "- [ ] AC-02: The second end state.\n", "      AC-02)\n"
	for line, tt := range map[string]struct {
		anchor  string
		oldLint report.Result
	}{
		"- [ ] AC-3: One digit.": {criterion, report.Pass},
		"- [ ] T3: A colon.":     {task, report.Pass},
		"### Q1 - Which?":        {"## Open Questions\n\nNone.\n\n", report.Pass},
		"| 2026-01-01 | R-2 | Spec | `0123abc` | fable | procedural | A misspelled kind. |": {"| n/a | n/a | accepted by owner |\n", report.Fail},
		"| 2026-01-01 | R-1 | spec | `0123abc` | fable | procedural | A row cut off. |":     {"| n/a | n/a | accepted by owner |\n\n", report.Fail},
	} {
		t.Run(line, func(t *testing.T) {
			// A line outside the Review Log is there before the acceptance.
			text := testrepo.File("docs/conforming.md")
			f := testrepo.Planned(t, strings.Replace(text, tt.anchor, tt.anchor+line+"\n", 1))
			if !strings.Contains(text, tt.anchor) {
				f.Edit(tt.anchor, tt.anchor+line+"\n")
			}
			f.Text = strings.TrimSuffix(f.Text, "\n")
			at := slices.Index(strings.Split(f.Text, "\n"), line) + 1
			run := func(revision string, want report.Result, command ...string) []report.Finding {
				t.Helper()
				out := runBinary(t, t.TempDir(), cmdline([]string{"--repo", f.Dir, "--plugin-pin", revision, "--docs-source", docs}, append(command, testrepo.FeaturePath)...)...)
				var got struct {
					Result   report.Result    `json:"result"`
					Findings []report.Finding `json:"findings"`
				}
				if err := json.Unmarshal(out.stdout, &got); err != nil {
					t.Fatalf("%v: %s", err, out.stdout)
				}
				if got.Result != want || out.exit != documentedExit[want] {
					t.Fatalf("%v at %s: %s, exit %d; want %s: %s", command, revision[:7], got.Result, out.exit, want, out.stdout)
				}
				return got.Findings
			}
			for _, command := range [][]string{{"lint"}, {"gate", "planned"}} {
				if got := run(revisions[0], report.Fail, command...); len(got) != 1 || got[0].Code != "lines_known" || got[0].Line != at {
					t.Errorf("%v: findings = %+v, want one for line %d", command, got, at)
				}
			}
			run(revisions[1], tt.oldLint, "lint")
		})
	}
}
