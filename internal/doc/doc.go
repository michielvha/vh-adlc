// Package doc parses a feature document with the patterns of the rules block.
// Criteria, tasks, tables and review subsections are found by those patterns
// anywhere outside fenced code blocks, except that a review's stored records
// define no criterion, task, Test Plan or section. Open questions are found
// inside the Open Questions section. Other section names come only from the block's required
// and normative section lists.
package doc

import (
	"cmp"
	"fmt"
	"regexp"
	"slices"
	"strings"
	"unicode"

	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/rules"
	"go.yaml.in/yaml/v4"
)

// sectionReviewLog is the schema-1 section that holds the review table and the
// stored reviews. The name is fixed: a rules page cannot rename it.
const sectionReviewLog = "Review Log"

// sectionOpenQuestions is the schema-1 section the no_open_questions
// condition reads.
const sectionOpenQuestions = "Open Questions"

// Schema-1 names of the Review Log columns the binary reads.
const (
	colReview    = "Review"
	colKind      = "Kind"
	colCommit    = "Commit"
	colModel     = "Model"
	colIsolation = "Isolation"
	colOutcome   = "Outcome"
)

// Doc is a parsed feature document. Line numbers are 1-based file lines.
type Doc struct {
	Path   string
	Raw    []byte
	Status string
	Branch string
	Issue  string
	Covers []string

	Sections      []Section
	Criteria      []Criterion
	Tasks         []Task
	OpenQuestions []int
	TestPlan      *Table
	ReviewLog     *Table
	Reviews       []Review
	Subsections   []Subsection

	// Shape holds the findings that make the document malformed.
	Shape []report.Finding

	fields map[string]*yaml.Node
	lines  []string
	fenced []bool
	record []bool // lines stored under a ### R-<n> heading
	// annotated marks the evidence and residual lines of a criterion, with
	// the lines that continue them.
	annotated []bool
	body      int
	rules     *rules.Rules
	links     map[string]bool // one-letter link labels, for UnknownLines
}

// Section is a level-two heading and the lines up to the next one.
type Section struct {
	Name       string
	Line       int
	start, end int // line indexes of the content, end exclusive
}

// Criterion is one acceptance criterion.
type Criterion struct {
	ID       string
	Ticked   bool
	Text     string
	Line     int
	Evidence bool
	Residual bool
}

// Task is one task line.
type Task struct {
	ID     string
	Ticked bool
	Line   int
	Refs   []string
}

// Table is a Markdown table.
type Table struct {
	Line   int
	Header []string
	Rows   []Row
}

// Row is one table body row.
type Row struct {
	Line  int
	Cells []string
}

// Review is one Review Log row.
type Review struct {
	ID         string
	Kind       string
	Commit     string
	RawCommit  string
	Dirty      bool
	Model      string
	Isolation  string
	Outcome    string
	Line       int
	Acceptance bool
}

// Subsection is a ### R-<n> subsection: its lines without leading and
// trailing blank lines.
type Subsection struct {
	ID    string
	Line  int
	Lines []string
	// Cut says why Lines may be only part of the stored records, because a
	// quoted heading looks like the end of them. It is empty for whole records.
	Cut string

	end int // line index after the subsection
}

var fenceRe = regexp.MustCompile("^\\s*(```|~~~)")

func shape(code, format string, a ...any) report.Finding {
	return report.Finding{Code: code, Message: fmt.Sprintf(format, a...)}
}

// Parse parses a document. It never fails: problems that prevent evaluation
// are recorded in Shape.
func Parse(path string, raw []byte, r *rules.Rules) *Doc {
	d := &Doc{Path: path, Raw: raw, rules: r, fields: map[string]*yaml.Node{}}
	text := strings.ReplaceAll(string(raw), "\r\n", "\n")
	d.lines = strings.Split(strings.TrimSuffix(text, "\n"), "\n")
	d.parseFrontmatter()
	d.markFences()
	d.parseSubsections()
	d.parseSections()
	d.parseCriteria()
	d.parseTasks()
	d.parseOpenQuestions()
	d.parseTables()
	d.checkSubsections()
	for i := range d.Shape {
		d.Shape[i].Path = path
	}
	return d
}

func (d *Doc) addShape(line int, code, format string, a ...any) {
	f := shape(code, format, a...)
	f.Line = line
	d.Shape = append(d.Shape, f)
}

func (d *Doc) parseFrontmatter() {
	r := d.rules
	end := -1
	if len(d.lines) > 0 && d.lines[0] == "---" {
		for i := 1; i < len(d.lines); i++ {
			if d.lines[i] == "---" {
				end = i
				break
			}
		}
	}
	if end < 0 {
		d.addShape(1, report.CodeFrontmatterMissing, "the document has no YAML frontmatter between --- lines")
		return
	}
	d.body = end + 1
	var root yaml.Node
	if err := yaml.Unmarshal([]byte(strings.Join(d.lines[1:end], "\n")), &root); err != nil || len(root.Content) != 1 || root.Content[0].Kind != yaml.MappingNode {
		d.addShape(1, report.CodeFrontmatterMissing, "the frontmatter is not a YAML mapping")
		return
	}
	m := root.Content[0]
	for i := 0; i+1 < len(m.Content); i += 2 {
		d.fields[m.Content[i].Value] = m.Content[i+1]
	}
	d.Status = d.scalar("status")
	d.Branch = d.scalar("branch")
	d.Issue = d.scalar("issue")
	if n := d.fields["covers"]; n != nil && n.Kind == yaml.SequenceNode {
		for _, c := range n.Content {
			d.Covers = append(d.Covers, c.Value)
		}
	}
	for _, f := range d.requiredFrontmatter() {
		if _, ok := d.fields[f]; !ok {
			d.addShape(1, report.CodeFrontmatterFieldMissing, "frontmatter field %q is required", f)
		}
	}
	if _, ok := d.fields["status"]; ok && !slices.Contains(r.Statuses, d.Status) {
		d.addShape(1, report.CodeStatusUnknown, "status %q is not one of the rules' statuses", d.Status)
	}
}

// requiredFrontmatter lists the fields the document's status requires.
func (d *Doc) requiredFrontmatter() []string {
	return slices.Concat(d.rules.RequiredFrontmatter, d.rules.RequiredFrontmatterFrom[d.Status])
}

func (d *Doc) scalar(name string) string {
	n := d.fields[name]
	if n == nil || n.Kind != yaml.ScalarNode || n.Tag == "!!null" {
		return ""
	}
	return n.Value
}

func (d *Doc) markFences() {
	d.fenced = make([]bool, len(d.lines))
	in := false
	for i := d.body; i < len(d.lines); i++ {
		if fenceRe.MatchString(d.lines[i]) {
			d.fenced[i] = true
			in = !in
			continue
		}
		d.fenced[i] = in
	}
	for i := 0; i < d.body && i < len(d.lines); i++ {
		d.fenced[i] = true
	}
}

// open reports whether line i is body text outside a fenced block.
func (d *Doc) open(i int) bool { return i >= d.body && i < len(d.lines) && !d.fenced[i] }

func (d *Doc) parseSections() {
	for i := d.body; i < len(d.lines); i++ {
		if !d.open(i) || d.record[i] {
			continue
		}
		l := d.lines[i]
		if strings.HasPrefix(l, "# ") && len(d.Sections) > 0 {
			d.addShape(i+1, report.CodeSectionOrder, "level-one heading %q comes after the first section, so the text below it belongs to no section", l)
		}
		if strings.HasPrefix(l, "# ") || strings.HasPrefix(l, "## ") {
			if n := len(d.Sections); n > 0 && d.Sections[n-1].end < 0 {
				d.Sections[n-1].end = i
			}
		}
		if strings.HasPrefix(l, "## ") {
			d.Sections = append(d.Sections, Section{Name: strings.TrimSpace(l[3:]), Line: i + 1, start: i + 1, end: -1})
		}
	}
	if n := len(d.Sections); n > 0 && d.Sections[n-1].end < 0 {
		d.Sections[n-1].end = len(d.lines)
	}
	first := map[string]int{}
	for _, s := range d.Sections {
		name := strings.ToLower(strings.TrimSpace(strings.TrimRight(s.Name, "#")))
		if line, ok := first[name]; ok && d.isNamedSection(name) {
			d.addShape(s.Line, report.CodeSectionOrder, "section %q appears again; the first is on line %d, and only that one would be read", s.Name, line)
			continue
		}
		first[name] = s.Line
	}
	last, lastName := -1, ""
	for _, name := range d.rules.RequiredSections {
		idx := slices.IndexFunc(d.Sections, func(s Section) bool { return s.Name == name })
		if idx < 0 {
			d.addShape(0, report.CodeSectionMissing, "required section %q is missing", name)
			continue
		}
		if idx < last {
			d.addShape(d.Sections[idx].Line, report.CodeSectionOrder, "section %q comes before %q; the rules require the opposite order", name, lastName)
		}
		last, lastName = idx, name
	}
}

// isNamedSection reports whether the rules name the section, ignoring case.
func (d *Doc) isNamedSection(name string) bool {
	same := func(n string) bool { return strings.EqualFold(n, name) }
	return slices.ContainsFunc(d.rules.RequiredSections, same) || slices.ContainsFunc(d.rules.NormativeSections, same)
}

// Section returns the first section with the name, or nil.
func (d *Doc) Section(name string) *Section {
	for i := range d.Sections {
		if d.Sections[i].Name == name {
			return &d.Sections[i]
		}
	}
	return nil
}

func (d *Doc) isAnnotation(i int) bool {
	return d.rules.Re.Evidence.MatchString(d.lines[i]) || d.rules.Re.Residual.MatchString(d.lines[i])
}

// isContinuation reports whether line i continues the text above it.
func (d *Doc) isContinuation(i int) bool {
	l := d.lines[i]
	re := d.rules.Re
	return d.open(i) && re.Continuation.MatchString(l) && !d.isAnnotation(i) && !re.CriterionLine.MatchString(l) && !re.TaskLine.MatchString(l)
}

// blockLine matches a line that opens a block of its own: a list item, a
// heading, a table row or a quote.
var blockLine = regexp.MustCompile(`^\s*(?:[-*+]\s|\d+[.)]\s|#|\||>)`)

// indentOf returns the leading spaces and tabs of a line.
func indentOf(l string) string { return l[:len(l)-len(strings.TrimLeft(l, " \t"))] }

// annotationEnd returns the index after the annotation starting at line i:
// that line and the plain wrapped lines below it, each of which starts with
// the annotation's own indentation. A blank line, a fence, a block line or a
// line indented otherwise ends the annotation and is text of its section.
func (d *Doc) annotationEnd(i int) int {
	indent := indentOf(d.lines[i])
	j := i + 1
	for j < len(d.lines) && d.isContinuation(j) && strings.HasPrefix(d.lines[j], indent) && !blockLine.MatchString(d.lines[j]) {
		j++
	}
	return j
}

func ticked(s string) bool { return strings.TrimSpace(s) != "" }

func (d *Doc) parseCriteria() {
	re := d.rules.Re
	d.annotated = make([]bool, len(d.lines))
	for i := d.body; i < len(d.lines); i++ {
		if !d.open(i) || d.record[i] {
			continue
		}
		m := re.CriterionLine.FindStringSubmatchIndex(d.lines[i])
		if m == nil {
			continue
		}
		l := d.lines[i]
		c := Criterion{ID: l[m[4]:m[5]], Ticked: ticked(l[m[2]:m[3]]), Line: i + 1}
		parts := []string{l[m[1]:]}
		j := i + 1
		for j < len(d.lines) && d.isContinuation(j) {
			parts = append(parts, d.lines[j])
			j++
		}
		for j < len(d.lines) && d.open(j) && d.isAnnotation(j) {
			if re.Evidence.MatchString(d.lines[j]) {
				c.Evidence = true
			} else {
				c.Residual = true
			}
			end := d.annotationEnd(j)
			for ; j < end; j++ {
				d.annotated[j] = true
			}
		}
		c.Text = rules.Fold(strings.Join(parts, " "))
		d.Criteria = append(d.Criteria, c)
		i = j - 1
	}
}

func (d *Doc) parseTasks() {
	re := d.rules.Re
	for i := d.body; i < len(d.lines); i++ {
		if !d.open(i) || d.record[i] {
			continue
		}
		m := re.TaskLine.FindStringSubmatchIndex(d.lines[i])
		if m == nil {
			continue
		}
		l := d.lines[i]
		t := Task{ID: l[m[4]:m[5]], Ticked: ticked(l[m[2]:m[3]]), Line: i + 1}
		text := []string{l[m[1]:]}
		for j := i + 1; j < len(d.lines) && d.isContinuation(j); j++ {
			text = append(text, d.lines[j])
		}
		for _, tok := range strings.FieldsFunc(strings.Join(text, " "), func(r rune) bool {
			return !unicode.IsLetter(r) && !unicode.IsDigit(r) && r != '-'
		}) {
			if re.CriterionID.MatchString(tok) && !slices.Contains(t.Refs, tok) {
				t.Refs = append(t.Refs, tok)
			}
		}
		d.Tasks = append(d.Tasks, t)
	}
}

// parseOpenQuestions finds open_question lines inside the Open Questions
// section, as the standard's no_open_questions condition reads.
func (d *Doc) parseOpenQuestions() {
	s := d.Section(sectionOpenQuestions)
	if s == nil {
		return
	}
	for i := s.start; i < s.end; i++ {
		if d.open(i) && d.rules.Re.OpenQuestion.MatchString(d.lines[i]) {
			d.OpenQuestions = append(d.OpenQuestions, i+1)
		}
	}
}

var separatorCell = regexp.MustCompile(`^:?-+:?$`)

func cells(line string) []string {
	s := strings.TrimSpace(line)
	s = strings.TrimPrefix(s, "|")
	s = strings.TrimSuffix(s, "|")
	var out []string
	var cur strings.Builder
	for i := 0; i < len(s); i++ {
		if s[i] == '\\' && i+1 < len(s) && s[i+1] == '|' {
			cur.WriteByte('|')
			i++
			continue
		}
		if s[i] == '|' {
			out = append(out, strings.TrimSpace(cur.String()))
			cur.Reset()
			continue
		}
		cur.WriteByte(s[i])
	}
	return append(out, strings.TrimSpace(cur.String()))
}

func (d *Doc) parseTables() {
	r, log := d.rules, d.reviewLogStart()
	for i := d.body; i < len(d.lines); i++ {
		if !d.open(i) || !strings.HasPrefix(d.lines[i], "|") {
			continue
		}
		start := i
		for i < len(d.lines) && d.open(i) && strings.HasPrefix(d.lines[i], "|") {
			i++
		}
		if i-start < 2 || !isSeparator(cells(d.lines[start+1])) {
			continue
		}
		t := &Table{Line: start + 1, Header: cells(d.lines[start])}
		for j := start + 2; j < i; j++ {
			t.Rows = append(t.Rows, Row{Line: j + 1, Cells: cells(d.lines[j])})
		}
		if d.TestPlan == nil && !d.record[start] && slices.Equal(t.Header, r.TestPlan.Columns) {
			d.TestPlan = t
		}
		if d.ReviewLog == nil && start >= log && !d.record[start] && slices.Equal(t.Header, r.ReviewLogColumns) {
			d.ReviewLog = t
		}
	}
	if d.TestPlan == nil {
		d.addShape(0, report.CodeTestPlanHeader, "no table has the Test Plan header %s", strings.Join(r.TestPlan.Columns, " | "))
	}
	if d.ReviewLog == nil {
		d.addShape(0, report.CodeReviewLogHeader, "no table has the Review Log header %s", strings.Join(r.ReviewLogColumns, " | "))
		return
	}
	col := map[string]int{}
	for _, name := range []string{colReview, colKind, colCommit, colModel, colIsolation, colOutcome} {
		idx := slices.Index(r.ReviewLogColumns, name)
		if idx < 0 {
			d.addShape(d.ReviewLog.Line, report.CodeReviewLogHeader, "the rules' Review Log columns lack %q", name)
			return
		}
		col[name] = idx
	}
	a := r.AcceptanceRow
	for _, row := range d.ReviewLog.Rows {
		cell := func(name string) string {
			if col[name] < len(row.Cells) {
				return row.Cells[col[name]]
			}
			return ""
		}
		raw := cell(colCommit)
		commit := strings.Trim(raw, "`")
		dirty := strings.HasSuffix(commit, "+dirty")
		rv := Review{
			ID: cell(colReview), Kind: cell(colKind), RawCommit: raw,
			Commit: strings.TrimSuffix(commit, "+dirty"), Dirty: dirty,
			Model: cell(colModel), Isolation: cell(colIsolation), Outcome: cell(colOutcome), Line: row.Line,
		}
		rv.Acceptance = rv.Kind == a.Kind && rv.Model == a.Model && rv.Isolation == a.Isolation && rv.Outcome == a.Outcome
		d.Reviews = append(d.Reviews, rv)
	}
}

func isSeparator(cs []string) bool {
	for _, c := range cs {
		if !separatorCell.MatchString(c) {
			return false
		}
	}
	return len(cs) > 0
}

// reviewHeading returns the review ID of a ### R-<n> heading, or "".
func (d *Doc) reviewHeading(i int) string {
	rest, ok := strings.CutPrefix(d.lines[i], "### ")
	if id := strings.TrimSpace(rest); ok && d.open(i) && d.rules.Re.ReviewID.MatchString(id) {
		return id
	}
	return ""
}

// reviewLogStart returns the line index of the Review Log heading, or the
// number of lines when the document has none.
func (d *Doc) reviewLogStart() int {
	for i := d.body; i < len(d.lines); i++ {
		if name, ok := strings.CutPrefix(d.lines[i], "## "); ok && d.open(i) && strings.TrimSpace(name) == sectionReviewLog {
			return i
		}
	}
	return len(d.lines)
}

// parseSubsections finds the ### R-<n> subsections below the Review Log
// heading; above it, such a heading is ordinary text that hides nothing. One
// ends only at the next one, at a level-two heading or at the end of the
// document, because a stored record may hold any other line that starts with #.
func (d *Doc) parseSubsections() {
	d.record = make([]bool, len(d.lines))
	for i := d.reviewLogStart(); i < len(d.lines); i++ {
		id := d.reviewHeading(i)
		if id == "" {
			continue
		}
		j := i + 1
		for j < len(d.lines) && d.reviewHeading(j) == "" && (!d.open(j) || !strings.HasPrefix(d.lines[j], "## ")) {
			d.record[j] = true
			j++
		}
		d.Subsections = append(d.Subsections, Subsection{ID: id, Line: i + 1, Lines: TrimBlank(d.lines[i+1 : j]), end: j})
		i = j - 1
	}
}

// checkSubsections marks the reviews whose records a quoted heading may have
// cut short: a ### R-<n> heading that repeats or has no review row, and a
// level-two heading with more records below it.
func (d *Doc) checkSubsections() {
	rows := map[string]bool{}
	for _, r := range d.Reviews {
		if !r.Acceptance {
			rows[r.ID] = true
		}
	}
	re := d.rules.Re
	isRecord := func(l string) bool {
		l = strings.TrimRight(l, " \t")
		return re.RecordFinding.MatchString(l) || re.RecordSeverity.MatchString(l) || re.RecordNoFindings.MatchString(l) ||
			re.RecordVerdict.MatchString(l) || re.RecordCriterion.MatchString(l+" ")
	}
	first := map[string]int{}
	for i := range d.Subsections {
		s := &d.Subsections[i]
		if f, ok := first[s.ID]; ok {
			// Either heading may be the quoted one, so the review above each is
			// in doubt as well as this one.
			for _, j := range []int{f - 1, f, i - 1, i} {
				if j >= 0 {
					d.Subsections[j].cut(fmt.Sprintf("the heading ### %s stands on line %d and again on line %d", s.ID, d.Subsections[f].Line, s.Line))
				}
			}
		} else {
			first[s.ID] = i
		}
		if i > 0 && !rows[s.ID] {
			d.Subsections[i-1].cut(fmt.Sprintf("the heading ### %s on line %d has no review row in the Review Log, so it may be a line of these records", s.ID, s.Line))
		}
		next := len(d.lines)
		if i+1 < len(d.Subsections) {
			next = d.Subsections[i+1].Line - 1
		}
		for j := s.end; j < next; j++ {
			if d.open(j) && isRecord(d.lines[j]) {
				s.cut(fmt.Sprintf("the heading on line %d ends the review, but line %d below it is another record", s.end+1, j+1))
				break
			}
		}
	}
}

// cut records the first reason the subsection's records may be cut short.
func (s *Subsection) cut(why string) {
	if s.Cut == "" {
		s.Cut = why
	}
}

// TrimBlank removes leading and trailing blank lines.
func TrimBlank(lines []string) []string {
	start, end := 0, len(lines)
	for start < end && strings.TrimSpace(lines[start]) == "" {
		start++
	}
	for end > start && strings.TrimSpace(lines[end-1]) == "" {
		end--
	}
	return lines[start:end]
}

// TestPlanIDs returns the criterion IDs listed in well-formed Test Plan
// cells, in order and without repeats.
func (d *Doc) TestPlanIDs() []string {
	var ids []string
	if d.TestPlan == nil {
		return nil
	}
	for _, row := range d.TestPlan.Rows {
		if len(row.Cells) == 0 || !d.rules.Re.CriterionCell.MatchString(row.Cells[0]) {
			continue
		}
		for id := range strings.SplitSeq(row.Cells[0], ",") {
			if id = strings.TrimSpace(id); !slices.Contains(ids, id) {
				ids = append(ids, id)
			}
		}
	}
	return ids
}

// LatestReview returns the review row of the kind with the highest number,
// acceptances aside, or nil. A last row whose ID has no readable number is the
// latest one: it has no records, so it fails a gate instead of being skipped.
func (d *Doc) LatestReview(kind string) *Review {
	var latest, unread *Review
	for i := range d.Reviews {
		r := &d.Reviews[i]
		if r.Acceptance || r.Kind != kind {
			continue
		}
		if !d.rules.Re.ReviewID.MatchString(r.ID) {
			unread = r
			continue
		}
		unread = nil
		if latest == nil || CompareReviews(r.ID, latest.ID) >= 0 {
			latest = r
		}
	}
	return cmp.Or(unread, latest)
}

// Acceptances returns the acceptance rows by the number of the review they
// name, and then by row.
func (d *Doc) Acceptances() []*Review {
	var out []*Review
	for i := range d.Reviews {
		if d.Reviews[i].Acceptance {
			out = append(out, &d.Reviews[i])
		}
	}
	slices.SortStableFunc(out, func(a, b *Review) int { return CompareReviews(a.ID, b.ID) })
	return out
}

// LatestAcceptance returns the acceptance of the review with the highest
// number, and the last row when a review was accepted more than once, or nil.
// Review numbers are never reused, so a newer acceptance counts wherever its
// row stands in the table.
func (d *Doc) LatestAcceptance() *Review {
	if all := d.Acceptances(); len(all) > 0 {
		return all[len(all)-1]
	}
	return nil
}

// CompareReviews orders two review IDs by number, of any length.
func CompareReviews(a, b string) int {
	number := func(id string) string { return strings.TrimLeft(id, "R-0") }
	x, y := number(a), number(b)
	return cmp.Or(cmp.Compare(len(x), len(y)), cmp.Compare(x, y))
}

// ReviewByID returns the last non-acceptance review row with the ID, or nil.
func (d *Doc) ReviewByID(id string) *Review {
	for i := len(d.Reviews) - 1; i >= 0; i-- {
		if r := &d.Reviews[i]; !r.Acceptance && r.ID == id {
			return r
		}
	}
	return nil
}

// SubsectionFor returns the first subsection for the review ID, or nil.
func (d *Doc) SubsectionFor(id string) *Subsection {
	for i := range d.Subsections {
		if d.Subsections[i].ID == id {
			return &d.Subsections[i]
		}
	}
	return nil
}

// Rules returns the rules the document was parsed with.
func (d *Doc) Rules() *rules.Rules { return d.rules }
