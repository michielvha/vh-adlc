package doc

import (
	"os"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
)

var codeSpan = regexp.MustCompile("`([^`\n]+)`")

// citation matches a path followed by a line reference: evidence the document
// read, not a file it says it changes.
var citation = regexp.MustCompile(`:\d+(-\d+)?$`)

// UncoveredPaths lists the repository files that the normative sections and
// the tasks name in code spans and that covers leaves out, sorted. A path
// counts when the file exists under root, or when it has an extension and
// either a task names it or its top-level directory exists, as a file the
// feature will add does. The list is a prompt
// for the author: a document may name a file whose change cannot affect the
// feature, so it is never a finding.
func (d *Doc) UncoveredPaths(root string) []string {
	out := []string{}
	scan := func(i int, task bool) {
		if !d.open(i) {
			return
		}
		for _, m := range codeSpan.FindAllStringSubmatch(d.lines[i], -1) {
			p, ok := namedFile(root, m[1], task)
			if ok && p != d.Path && !MatchCovers(d.Covers, p) && !slices.Contains(out, p) {
				out = append(out, p)
			}
		}
	}
	for _, name := range d.rules.NormativeSections {
		if s := d.Section(name); s != nil {
			for i := s.start; i < s.end; i++ {
				scan(i, false)
			}
		}
	}
	for _, t := range d.Tasks {
		scan(t.Line-1, true)
		for i := t.Line; i < len(d.lines) && d.isContinuation(i); i++ {
			scan(i, true)
		}
	}
	slices.Sort(out)
	return out
}

// newFileExt is an extension a file the feature adds can have. It keeps out
// version tags (core/v1.2.0) and qualified symbols (core/audit.Recorder).
var newFileExt = regexp.MustCompile(`^\.[a-z][a-z0-9]*$`)

// namedFile returns the repository-relative file a code span names; task says
// a task names it, so its directories need not exist yet.
func namedFile(root, span string, task bool) (string, bool) {
	if citation.MatchString(span) || strings.ContainsAny(span, " \t*?[]{}<>$|\\") || strings.HasSuffix(span, "/") || strings.HasPrefix(span, "~") || strings.Contains(span, "://") {
		return "", false
	}
	p := path.Clean(span)
	if !filepath.IsLocal(filepath.FromSlash(p)) || strings.HasPrefix(p, ".git/") {
		return "", false
	}
	full := filepath.Join(root, filepath.FromSlash(p))
	if info, err := os.Stat(full); err == nil {
		return p, !info.IsDir()
	}
	top, _, nested := strings.Cut(p, "/")
	if !nested || !newFileExt.MatchString(path.Ext(p)) {
		return "", false
	}
	if task {
		return p, true
	}
	info, err := os.Stat(filepath.Join(root, top))
	return p, err == nil && info.IsDir()
}
