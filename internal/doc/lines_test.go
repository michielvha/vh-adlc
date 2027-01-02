package doc

import (
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/rules"
)

const (
	criteriaEnd = "- [ ] AC-02: The second end state.\n"
	tasksEnd    = "      AC-02)\n"
	noQuestions = "## Open Questions\n\nNone.\n"
	oneQuestion = "## Open Questions\n\n### Q1: Which?\n"
	reviewRow   = "| 2026-01-01 | R-1 | spec | `0123abc` | fable | procedural | Review. |\n"
	acceptRow   = "| 2026-01-01 | R-1 | spec | `0123abc` | n/a | n/a | accepted by owner |\n"
)

// refused returns the lines UnknownLines names, after checking its findings.
func refused(t *testing.T, text string) []string {
	t.Helper()
	d := Parse("docs/f.md", []byte(text), strictRules(t))
	if len(d.Shape) > 0 {
		t.Fatalf("fixture is malformed: %+v", d.Shape)
	}
	lines := strings.Split(text, "\n")
	var out []string
	for _, f := range d.UnknownLines() {
		if f.Code != report.ConditionLinesKnown || f.Path != "docs/f.md" || f.Line < 1 {
			t.Fatalf("finding = %+v", f)
		}
		out = append(out, lines[f.Line-1])
	}
	return out
}

// TestLinesKnown covers every form a line in the four sections can take. Each
// refused form gives exactly one finding, on its own line.
func TestLinesKnown(t *testing.T) {
	records := "### R-1\n\nNO FINDINGS\n"
	reviewed := withReviews(t, conforming(), reviewRow+acceptRow, records)
	after := func(anchor, add string) string { return edit(t, reviewed, anchor, anchor+add) }
	questions := func(body string) string { return edit(t, reviewed, noQuestions, "## Open Questions\n\n"+body) }
	row := func(add string) string { return edit(t, reviewed, acceptRow, acceptRow+add) }

	for section, tt := range map[string]struct {
		build func(line string) string
		lines []string
	}{
		"Acceptance Criteria": {func(l string) string { return after(criteriaEnd, l+"\n") }, []string{
			"- [ ] AC-3: One digit.", "- [ ] AC-03 No colon.", "* [ ] AC-03: Star.", "- [ ] **AC-03**: Bold.",
			"- [] AC-03: No space.", "- [X] AC-03: Capital.", "  - [ ] AC-03: Indented.", "      - [ ] AC-03: Deep.",
			"1. AC-03: Numbered.", "+ AC-03: Plus.", "[ ] AC-03: No marker.", "### AC-03: Heading.",
			"| AC-03 | Table |", "> AC-03: Quotation.", " - AC-03: One space.", "###", "#",
		}},
		"Acceptance Criteria, below a paragraph": {func(l string) string { return after(criteriaEnd, "\nThen:\n\n"+l+"\n") }, []string{
			"  1. AC-03: Numbered.", "  - AC-03: Bullet.", "   AC-03 is prose, and\n  * this is not",
		}},
		"Tasks": {func(l string) string { return after(tasksEnd, l+"\n") }, []string{
			"- [ ] T3: Colon.", "- [X] T3 Capital.", "- [ ] T-3 Dash.", "- R-4 fixes", "2) T3 Numbered.",
			"### [ ] T3 Heading with a checkbox", "  - [ ] T3 Indented.", "| T3 | Table |",
		}},
		"Tasks, below a heading": {func(l string) string { return after(tasksEnd, "\n### Step 2\n\n"+l+"\n") }, []string{"  - T3 Bullet."}},
		"Open Questions, first line": {func(l string) string { return questions(l + "\n") }, []string{
			"### Q1 - Which database?", "### Q1. Which?", "#### Q1: Which?", "**Q1:** Which?", "### Question 1: Which?",
			"- Which?", "Nonetheless, which?", "Which?",
		}},
		"Open Questions, after None": {func(l string) string { return questions("None.\n\n" + l + "\n") }, []string{
			"- Which database?", "### Q1 - Which?", "| Which? |", "> Which?",
		}},
		"Open Questions, after a question": {func(l string) string { return questions("### Q1: Which?\n\nText.\n\n" + l + "\n") }, []string{
			"### Q2 - Which?", "- [ ] Which?", "  - [ ] Which?", "#### Options", "####",
		}},
		// Brackets around x or a space in a list are a checkbox, whatever links
		// the document defines, and an undefined label is one as well.
		"Open Questions, with a link": {func(l string) string {
			return questions("### Q1: Which?\n\n" + l + "\n\n[x]: https://example.com\n[a]: https://example.com\n")
		}, []string{"- [x] Which?", "[b] Which?"}},
		"Tasks, with a link that has no destination": {func(l string) string {
			return edit(t, after(tasksEnd, "\n"+l+"\n"), "Why the fixture exists.\n", "Why the fixture exists.\n\n[a]:\n\n")
		}, []string{"[a] Finish the fixture"}},
		"Tasks, indented headings": {func(l string) string { return after(tasksEnd, "\n"+l+"\n") }, []string{" # One", " ### [ ] T3 A checkbox"}},
		"Review Log": {func(l string) string { return row("\nText.\n\n" + l + "\n") }, []string{
			strings.TrimSpace(reviewRow), "### Notes", "- A note", "  | R-3 |", "> R-3",
		}},
		"Review Log row": {func(l string) string { return row(l + "\n") }, []string{
			"| 2026-01-01 | R-2 | spec | `0123abc` | fable | procedural | Review. | more |",
			"| 2026-01-01 | R-2 | spec | `0123abc` | fable | procedural |",
			"| 2026-01-01 | R-1 | spec | `0123abc` | n/a | n/a | accepted by owner | more |",
			"| 2026-01-01 | R-1 | spec | `0123abc` | n/a | n/a |",
			"| 2026-01-01 | R2 | spec | `0123abc` | fable | procedural | Review. |",
			"| 2026-01-01 | R-2 | Implementation | `0123abc` | fable | procedural | Review. |",
			"| 2026-01-01 | R-2 | spec | `HEAD` | fable | procedural | Review. |",
			"| 2026-01-01 | R-2 | spec | `0123abc` | fable | strict | Review. |",
			"| 2026-01-02 | R-1 | spec | `0123abc` | fable | procedural | A second row. |",
			"| 2026-01-02 | R-01 | spec | `0123abc` | fable | procedural | The same number. |",
		}},
		"Review Log subsection": {func(l string) string { return reviewed + "\n" + l + "\n\nNO FINDINGS\n" }, []string{"### R-1", "### R-7"}},
	} {
		for _, l := range tt.lines {
			t.Run(section+"/"+l, func(t *testing.T) {
				want := l[strings.LastIndex(l, "\n")+1:]
				if got := refused(t, tt.build(l)); !slices.Equal(got, []string{want}) {
					t.Fatalf("refused %q, want only %q", got, want)
				}
			})
		}
	}

	// An underlined line is a heading. The finding is on its text.
	for name, tt := range map[string]struct{ text, want string }{
		"a heading underlined with =":        {after(criteriaEnd, "\nThe third criterion\n===================\n"), "The third criterion"},
		"a heading underlined with -":        {after(tasksEnd, "\nT3 a task\n---\n"), "T3 a task"},
		"a heading underlined with one dash": {after(criteriaEnd, "\nThe third criterion\n-\n"), "The third criterion"},
		"an underlined question":             {questions("### Q1: Which?\n\nAnd which else?\n----\n"), "And which else?"},
		"an underlined None":                 {questions("None.\n---\n"), "None."},
		"an underlined line in the log":      {row("\nNotes\n-----\n"), "Notes"},
	} {
		t.Run(name, func(t *testing.T) {
			if got := refused(t, tt.text); !slices.Equal(got, []string{tt.want}) {
				t.Fatalf("refused %q, want only %q", got, tt.want)
			}
		})
	}

	t.Run("an empty Open Questions is refused at its heading", func(t *testing.T) {
		if got := refused(t, edit(t, reviewed, noQuestions, "## Open Questions\n")); !slices.Equal(got, []string{"## Open Questions"}) {
			t.Fatalf("refused %q", got)
		}
	})

	for name, text := range map[string]string{
		"the fixture":                     reviewed,
		"prose in every section":          edit(t, after(criteriaEnd, "\nAC-03: a plain paragraph.\n"), tasksEnd, tasksEnd+"\nT3 is a plain paragraph.\n"),
		"an indented list in a criterion": after(criteriaEnd, "  1. First.\n  - Second.\n\n  - After a blank line.\n"),
		"a table in a criterion":          after(criteriaEnd, "      | a | b |\n"),
		"a list in a task":                after(tasksEnd, "      - a note\n"),
		"a heading in Tasks":              after(tasksEnd, "\n### Step 2\n\n- [ ] T3 `a.go` - more (AC-01)\n"),
		"a fenced example":                after(criteriaEnd, "\n```markdown\n- [ ] AC-3: Fenced.\n### Q9 - Fenced\n```\n"),
		"a link that starts a line":       after(criteriaEnd, "\n[1](https://example.com) and [x][ref] are links.\n"),
		"a one-letter link":               after(criteriaEnd, "\n[a] and\n[B] and\n[x] are links.\n\n[a]: https://example.com\n[b]: https://example.com\n [x]: https://example.com\n"),
		"a one-letter link in a list":     questions("### Q1: Which?\n\n- [a] is a link.\n\n[a]: https://example.com\n"),
		"a one-letter link in a heading":  after(tasksEnd, "\n### [x] linked\n\n[x]: https://example.com\n"),
		"a line across the page":          after(criteriaEnd, "---\n\nText.\n\n---\n"),
		"a rule below a wrapped item":     after(tasksEnd, "---\n"),
		"an underlined line in an item":   after(criteriaEnd, "      Note\n      ----\n"),
		"an indented heading in Tasks":    after(tasksEnd, "\n ### Phase 1\n\n- [ ] T3 `a.go` - more (AC-01)\n\n   #### Part\n"),
		"an empty heading in Tasks":       after(tasksEnd, "\n###\n"),
		"text after None":                 questions("None. The owner answered both.\n\n**Q1:** Which?\n"),
		"None with an exception":          questions("None, except which database?\n"),
		"a whole question":                questions("### Q1: Which?\n\n**Recommendation:** A.\n\n| Option | It costs |\n| --- | --- |\n| A | x |\n\n- a\n  - b\n\n> quoted\n\n### Q2: And?\n\nText.\n"),
		"an escaped pipe in a row":        row("| 2026-01-01 | R-2 | spec | `0123abc` | fable | procedural | `a \\| b` |\n"),
		"rows out of order":               edit(t, reviewed, reviewRow, "| 2026-01-02 | R-2 | spec | `0123abc` | fable | procedural | Newest first. |\n"+reviewRow),
		"lines a stored review quotes":    reviewed + "\nEVIDENCE: it says\n- [ ] AC-3: One digit.\n### Notes\n| a |\n",
		"a section after the reviews":     reviewed + "\n## Sources\n\n- A page.\n",
		"other sections":                  edit(t, reviewed, "In scope: the fixture.\n", "- [ ] AC-3: not here\n\n### R-9\n\n- a\n"),
	} {
		t.Run(name, func(t *testing.T) {
			if got := refused(t, text); len(got) > 0 {
				t.Fatalf("refused %q", got)
			}
		})
	}

	t.Run("findings are in line order", func(t *testing.T) {
		text := edit(t, row("- A note\n"), criteriaEnd, criteriaEnd+"- [ ] AC-3: One digit.\n- [ ] AC-4: Another.\n")
		if got := refused(t, text); !slices.Equal(got, []string{"- [ ] AC-3: One digit.", "- [ ] AC-4: Another.", "- A note"}) {
			t.Fatalf("refused %q", got)
		}
	})
}

// TestLinesKnownInThisRepository checks the feature documents here. The four
// exceptions and the listed documents were finished on 2027-01-02 and stay as
// they are. Any other document with a refused line is only logged: until this
// repository pins the page with lines_known, the rule must not stop a change.
func TestLinesKnownInThisRepository(t *testing.T) {
	exceptions := []string{"clean-sibling-leftovers.md", "orchestration-session-hygiene.md", "session-retrospective.md", "shared-triage.md"}
	list, err := os.ReadFile("testdata/finished-features.txt")
	if err != nil {
		t.Fatal(err)
	}
	finished := append(strings.Fields(string(list)), exceptions...)
	paths, err := filepath.Glob("../../docs/specs/*.md")
	if err != nil {
		t.Fatal(err)
	}
	checked := 0
	for _, p := range paths {
		raw, err := os.ReadFile(p)
		if err != nil {
			t.Fatal(err)
		}
		d := Parse(filepath.Base(p), raw, strictRules(t))
		got := append(slices.Clone(d.Shape), d.UnknownLines()...)
		switch {
		case !slices.Contains(finished, d.Path):
			if len(got) > 0 {
				t.Logf("%s would fail lines_known: %+v", p, got)
			}
		case len(d.Shape) > 0 || (len(got) > 0) != slices.Contains(exceptions, d.Path):
			t.Errorf("%s: %+v", p, got)
			fallthrough
		default:
			checked++
		}
	}
	if checked != len(finished) {
		t.Errorf("checked %d finished documents, want %d", checked, len(finished))
	}
}

// TestReviewRowOutsideTheLog covers a review row below another section. The
// allowed lines do not reach it, so lint reports it on every page, once, and
// leaves alone what a stored review quotes.
func TestReviewRowOutsideTheLog(t *testing.T) {
	text := withReviews(t, conforming(), reviewRow+acceptRow, "### R-1\n\nNO FINDINGS\n")
	stray := text + "\n## Sources\n\n" + strings.Replace(reviewRow, "R-1", "R-2", 1)
	for page, r := range map[string]*rules.Rules{"current": standardRules(t), "strict": strictRules(t)} {
		got, err := Lint(t.Context(), gitcmd.Git{}, Parse("docs/f.md", []byte(stray), r), r)
		if err != nil || len(got) != 1 || got[0].Code != report.CodeReviewRowMalformed || got[0].Line != strings.Count(stray, "\n") {
			t.Errorf("%s page: findings = %+v, %v", page, got, err)
		}
	}
	r := strictRules(t)
	quoted := strings.Replace(text, "NO FINDINGS\n", "FINDING: F-01\nSEVERITY: nit\nEVIDENCE: it says\n"+strings.Replace(reviewRow, "R-1", "R-2", 1), 1)
	if got, err := Lint(t.Context(), gitcmd.Git{}, Parse("docs/f.md", []byte(quoted), r), r); err != nil || len(got) != 0 {
		t.Errorf("a quoted row: findings = %+v, %v", got, err)
	}
}
