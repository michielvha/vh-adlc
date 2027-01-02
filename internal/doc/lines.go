package doc

import (
	"fmt"
	"regexp"
	"slices"
	"strings"

	"github.com/michielvha/vh-adlc/internal/report"
)

// The other schema-1 sections whose lines the gates read.
const (
	sectionCriteria = "Acceptance Criteria"
	sectionTasks    = "Tasks"
)

var (
	// structuredLine is a list item, a heading, a table row or a quotation.
	structuredLine = regexp.MustCompile(`^\s*(?:(?:[-*+]|\d+[.)]|#{1,6})(?:\s|$)|[|>])`)
	headingLine    = regexp.MustCompile(`^\s*#{1,6}(?:\s|$)`)
	// checkboxLine starts with a pair of brackets around at most one character,
	// with or without a list or heading marker; see checkbox.
	checkboxLine = regexp.MustCompile(`^\s*((?:(?:[-*+]|\d+[.)]|#{1,6})\s*)?)\[\s*(\S?)\s*\](?:[^(\[:]|$)`)
	// underline makes the text line above it a heading.
	underline    = regexp.MustCompile(`^\s*(?:=+|-+)\s*$`)
	linkLine     = regexp.MustCompile(`^ {0,3}\[(\S)\]:\s*\S`)
	indentedLine = regexp.MustCompile(`^(?: {2}| ?\t)`)
	taskHeading  = regexp.MustCompile(`^ {0,3}#{3,6}(?:\s|$)`)
	noneLine     = regexp.MustCompile(`^None\b`)
)

// UnknownLines returns one finding for each line of Acceptance Criteria,
// Tasks, Open Questions and the Review Log that has none of the allowed forms,
// in line order. The parser would drop such a line, and a gate would pass on
// what is left.
func (d *Doc) UnknownLines() []report.Finding {
	re := d.rules.Re
	d.links = map[string]bool{}
	for i, l := range d.lines {
		if m := linkLine.FindStringSubmatch(l); m != nil && d.open(i) && !d.record[i] {
			d.links[strings.ToLower(m[1])] = true
		}
	}
	out := d.unknownIn(sectionCriteria, "a criterion matches "+d.rules.CriterionLine, func(l string) (bool, bool) {
		ok := re.CriterionLine.MatchString(l)
		return ok, ok
	})
	out = append(out, d.unknownIn(sectionTasks, "a task matches "+d.rules.TaskLine+", and a heading has level three or lower and no checkbox", func(l string) (bool, bool) {
		ok := re.TaskLine.MatchString(l)
		return ok || taskHeading.MatchString(l) && !d.checkbox(l), ok
	})...)
	out = append(out, d.unknownQuestions()...)
	out = append(out, d.unknownReviews()...)
	slices.SortStableFunc(out, func(a, b report.Finding) int { return a.Line - b.Line })
	return out
}

// checkbox reports whether the line starts with a checkbox. A one-letter label
// of a link the document defines is none, except x in a list, which is a ticked
// box whatever the links are.
func (d *Doc) checkbox(l string) bool {
	m := checkboxLine.FindStringSubmatch(l)
	if m == nil {
		return false
	}
	label := strings.ToLower(m[2])
	return label == "" || label == "x" && m[1] != "" && !strings.Contains(m[1], "#") || !d.links[label]
}

// underlined reports whether line i is text that an underline on the next line
// makes a heading. An underline at the margin below an indented line, or below
// a list item, a heading, a table row or a quotation, is a line across the page.
func (d *Doc) underlined(i int) bool {
	l := d.lines[i]
	return d.open(i) && d.open(i+1) && !d.record[i+1] && underline.MatchString(d.lines[i+1]) &&
		strings.TrimSpace(l) != "" && !structuredLine.MatchString(l) && !underline.MatchString(l) &&
		indentedLine.MatchString(l) == indentedLine.MatchString(d.lines[i+1])
}

// unknownIn checks one section. allowed says whether a line has an allowed
// form, and whether it is an item that owns the indented lines below it.
func (d *Doc) unknownIn(section, forms string, allowed func(line string) (ok, item bool)) []report.Finding {
	s := d.Section(section)
	if s == nil {
		return nil
	}
	var out []report.Finding
	owned := false
	for i := s.start; i < s.end; i++ {
		l := d.lines[i]
		if strings.TrimSpace(l) == "" || d.record[i] {
			continue
		}
		indented, box := indentedLine.MatchString(l), d.checkbox(l)
		if !d.open(i) {
			owned = owned && indented
			continue
		}
		heading := d.underlined(i)
		ok, item := allowed(l)
		if !ok && box || (heading || !ok && structuredLine.MatchString(l)) && (!indented || !owned) {
			out = append(out, d.unknown(i, section, forms))
		}
		if heading {
			i++ // the underline belongs to the heading
		}
		if !indented {
			owned = item
		}
	}
	return out
}

func (d *Doc) unknown(i int, section, why string) report.Finding {
	l := []rune(strings.TrimSpace(d.lines[i]))
	if len(l) > 100 {
		l = append(l[:100], '…')
	}
	return d.finding(i+1, report.ConditionLinesKnown, "%q is not an allowed line in %s: %s", string(l), section, why)
}

// unknownQuestions checks Open Questions: text that starts with None, or
// questions with their text, lists, tables and quotations.
func (d *Doc) unknownQuestions() []report.Finding {
	const start = "the section starts with None or with a question"
	question := d.rules.Re.OpenQuestion
	s := d.Section(sectionOpenQuestions)
	if s == nil {
		return nil
	}
	first := s.start
	for first < s.end && strings.TrimSpace(d.lines[first]) == "" {
		first++
	}
	if first == s.end {
		return []report.Finding{d.unknown(s.Line-1, sectionOpenQuestions, start)}
	}
	var out []report.Finding
	if l := d.lines[first]; !d.open(first) || !noneLine.MatchString(l) && !question.MatchString(l) {
		out = append(out, d.unknown(first, sectionOpenQuestions, start))
	}
	below := false
	for _, f := range d.unknownIn(sectionOpenQuestions, "a question matches "+d.rules.OpenQuestion+", and only below one come lists without a checkbox, tables and quotations", func(l string) (bool, bool) {
		below = below || question.MatchString(l)
		return question.MatchString(l) || below && !headingLine.MatchString(l) && !d.checkbox(l), false
	}) {
		if len(out) == 0 || f.Line != out[0].Line {
			out = append(out, f)
		}
	}
	return out
}

// unknownReviews checks the Review Log: the lines of its one table, each row's
// cells, and one subsection at most for each review with a row.
func (d *Doc) unknownReviews() []report.Finding {
	if d.ReviewLog == nil {
		return nil
	}
	r := d.rules
	first, last := d.ReviewLog.Line, d.ReviewLog.Line+1+len(d.ReviewLog.Rows)
	var out []report.Finding
	for _, f := range d.unknownIn(sectionReviewLog, "only the review table and the ### headings of its reviews stand here", func(l string) (bool, bool) {
		return false, false
	}) {
		if (f.Line < first || f.Line > last) && d.reviewHeading(f.Line-1) == "" {
			out = append(out, f)
		}
	}
	number := func(id string) string { return strings.TrimLeft(id, "R-0") }
	numbers, rows := map[string]bool{}, map[string]bool{}
	for n, rv := range d.Reviews {
		bad := d.reviewCells(&rv)
		if got := len(d.ReviewLog.Rows[n].Cells); got != len(r.ReviewLogColumns) {
			bad = append(bad, fmt.Sprintf("the row has %d cells and the header %d; write a pipe inside a cell as \\|", got, len(r.ReviewLogColumns)))
		}
		if !rv.Acceptance {
			if numbers[number(rv.ID)] {
				bad = append(bad, fmt.Sprintf("review %s has a row above", rv.ID))
			}
			numbers[number(rv.ID)], rows[rv.ID] = true, true
		}
		if bad != nil {
			out = append(out, d.unknown(rv.Line-1, sectionReviewLog, strings.Join(bad, "; ")))
		}
	}
	seen := map[string]bool{}
	for _, s := range d.Subsections {
		switch {
		case seen[s.ID]:
			out = append(out, d.unknown(s.Line-1, sectionReviewLog, fmt.Sprintf("review %s has a subsection above", s.ID)))
		case !rows[s.ID]:
			out = append(out, d.unknown(s.Line-1, sectionReviewLog, fmt.Sprintf("review %s has no row in the table", s.ID)))
		}
		seen[s.ID] = true
	}
	return out
}
