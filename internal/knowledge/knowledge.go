// Package knowledge resolves which conventions source, a public repository at
// one commit, a repository follows, reads the pages an operation needs at that revision, and loads the
// rules block from the feature-document standard.
package knowledge

import (
	"context"
	"errors"
	"fmt"
	"io"
	"maps"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/rules"
)

// StandardPage is the docs page that holds the rules block. It is always read.
const StandardPage = "conventions/feature-documents.md"

// defaultRepository holds the conventions of a repository that declares no
// conventions source of its own.
const defaultRepository = "vhco-pro/docs"

// BaseURL is the host pages are read from. Only tests replace it; no flag or
// environment variable can point the binary elsewhere.
var BaseURL = "https://raw.githubusercontent.com"

var client = &http.Client{Timeout: 10 * time.Second}

// bridges are the files a repository pin is read from.
var bridges = []string{".github/copilot-instructions.md", "AGENTS.md", "CLAUDE.md"}

var (
	pinLink = regexp.MustCompile("https://github\\.com/vhco-pro/docs/blob/([^/\\s)>\\]\"'`]+)/")
	fullSHA = regexp.MustCompile(`^[0-9a-f]{40}$`)

	// declarationStart finds a line meant as a declaration, whatever its case or
	// Markdown markers, so a near miss is reported and never selects the default.
	declarationStart = regexp.MustCompile(`(?i)^(?:[\s>*_+-]|\d+[.)])*conventions source[*_]*:`)
	declaration      = regexp.MustCompile(`^Conventions source: https://github\.com/([A-Za-z0-9-]+)/([A-Za-z0-9._-]+)/blob/([0-9a-f]{40})/AGENTS\.md$`)
)

const declarationForm = "Conventions source: https://github.com/<owner>/<repo>/blob/<full commit SHA>/AGENTS.md"

// source is a conventions repository at one commit.
type source struct {
	repository string // owner/repo, lowercase
	revision   string
}

func (s source) String() string { return s.repository + "@" + s.revision }

// Options are the inputs of a resolution.
type Options struct {
	Repo       string
	PluginPin  string
	Offline    bool
	DocsSource string
	Pages      []string
	// CacheDir is the user cache directory; empty means os.UserCacheDir.
	CacheDir string
}

// Resolved is a usable docs revision with its rules and pages.
type Resolved struct {
	report.Knowledge
	Root  string
	Rules *rules.Rules
	Pages map[string][]byte
	Git   gitcmd.Git
}

// Resolve resolves the docs revision for the repository. On success the
// result is report.Answered; otherwise Resolved is nil and the findings say
// why.
func Resolve(ctx context.Context, o Options) (*Resolved, report.Result, []report.Finding) {
	pages, err := cleanPages(o.Pages)
	if err != nil {
		return nil, report.Usage, []report.Finding{{Code: report.CodeUsage, Message: err.Error()}}
	}
	g := gitcmd.Git{Dir: o.Repo}
	if err := g.CheckVersion(ctx); err != nil {
		var old *gitcmd.TooOldError
		if errors.As(err, &old) {
			return nil, report.Error, []report.Finding{{Code: report.CodeGitTooOld, Message: err.Error()}}
		}
		return nil, report.Error, []report.Finding{{Code: report.CodeError, Message: err.Error()}}
	}
	root, err := g.Output(ctx, "rev-parse", "--show-toplevel")
	if err != nil {
		return nil, report.Error, []report.Finding{{Code: report.CodeError, Message: fmt.Sprintf("%s is not inside a Git working tree", o.Repo)}}
	}
	g.Dir = root

	k, findings := pin(root, o.PluginPin)
	if findings != nil {
		return nil, report.InvalidPin, findings
	}
	k.Override = o.DocsSource != ""

	cacheDir := o.CacheDir
	if cacheDir == "" && o.DocsSource == "" {
		if cacheDir, err = os.UserCacheDir(); err != nil {
			return nil, report.Error, []report.Finding{{Code: report.CodeError, Message: fmt.Sprintf("finding the user cache directory: %v", err)}}
		}
	}
	f := fetcher{source: source{repository: k.ConventionsRepository, revision: k.Revision}, offline: o.Offline, docsSource: o.DocsSource, cacheDir: cacheDir}
	read := map[string][]byte{}
	var missing, unreachable []report.Finding
	for _, p := range append(pages, StandardPage) {
		if _, done := read[p]; done {
			continue
		}
		body, status, msg := f.fetch(ctx, p)
		switch status {
		case found:
			read[p] = body
		case absent:
			message := fmt.Sprintf("%s does not exist at %s; bump the pin to a revision that has it", p, f.source)
			if f.repository != defaultRepository {
				message = fmt.Sprintf("%s could not be found at %s; the repository must be public, and the commit in the Conventions source line must hold the page", p, f.source)
			}
			missing = append(missing, report.Finding{Code: report.CodeMissingPage, Message: message, Path: p})
		default:
			unreachable = append(unreachable, report.Finding{Code: report.CodeUnreachable, Message: msg, Path: p})
		}
	}
	if unreachable != nil {
		return nil, report.Unreachable, unreachable
	}
	if missing != nil {
		return nil, report.MissingPage, missing
	}

	r, err := rules.Parse(read[StandardPage])
	if err != nil {
		code, message := report.CodeRulesBlockMissing, err.Error()
		var re *rules.Error
		if errors.As(err, &re) {
			code, message = re.Code, re.Message
		}
		if f.repository != defaultRepository {
			message = fmt.Sprintf("%s at %s: %s", StandardPage, f.source, message)
		}
		return nil, report.Malformed, []report.Finding{{Code: code, Message: message, Path: StandardPage}}
	}
	k.RulesSchema = r.Schema
	k.FeatureRoot = r.FeatureRoot.Default
	if agents, err := os.ReadFile(filepath.Join(root, "AGENTS.md")); err == nil {
		declared := false
		for line := range strings.Lines(string(agents)) {
			line = strings.TrimRight(line, "\r\n")
			if m := r.Re.Declaration.FindStringSubmatch(line); m != nil && !declared {
				k.FeatureRoot, declared = m[1], true
			}
			if r.Re.LocalFormat.MatchString(line) {
				k.LocalFormat = true
			}
		}
	}
	return &Resolved{Knowledge: k, Root: root, Rules: r, Pages: read, Git: g}, report.Answered, nil
}

func cleanPages(pages []string) ([]string, error) {
	var out []string
	for _, p := range pages {
		if p == "" || path.IsAbs(p) || path.Clean(p) != p || p == ".." || strings.HasPrefix(p, "../") {
			return nil, fmt.Errorf("page %q must be a clean relative path", p)
		}
		out = append(out, p)
	}
	slices.Sort(out)
	return slices.Compact(out), nil
}

// declared returns the source a line declares. The first result is false when
// the line is no declaration, the second when its form is wrong.
func declared(line string) (src source, is, ok bool) {
	if !declarationStart.MatchString(line) {
		return source{}, false, false
	}
	m := declaration.FindStringSubmatch(line)
	if m == nil || m[2] == "." || m[2] == ".." {
		return source{}, true, false
	}
	// GitHub ignores case in names, so one repository has one spelling here.
	return source{repository: strings.ToLower(m[1] + "/" + m[2]), revision: m[3]}, true, true
}

// pin reads the conventions source from the bridge files, or falls back to
// the plugin pin. Findings are returned for an invalid source.
func pin(root, pluginPin string) (report.Knowledge, []report.Finding) {
	refs := map[source][]string{}
	var files []string
	var malformed []report.Finding
	declares := false
	for _, b := range bridges {
		data, err := os.ReadFile(filepath.Join(root, filepath.FromSlash(b)))
		if err != nil {
			continue
		}
		text := strings.TrimPrefix(string(data), "\xef\xbb\xbf")
		var found []source
		number := 0
		for line := range strings.Lines(text) {
			number++
			line = strings.TrimRight(line, "\r\n")
			src, is, ok := declared(line)
			switch {
			case ok:
				found = append(found, src)
				declares = true
			case is:
				malformed = append(malformed, report.Finding{
					Code: report.CodeInvalidPin, Path: b, Line: number,
					Message: fmt.Sprintf("%q does not declare a conventions source; the whole line must read %s", line, declarationForm),
				})
			}
		}
		for _, m := range pinLink.FindAllStringSubmatch(text, -1) {
			found = append(found, source{repository: defaultRepository, revision: m[1]})
		}
		for _, src := range found {
			if !slices.Contains(refs[src], b) {
				refs[src] = append(refs[src], b)
			}
		}
		if found != nil {
			files = append(files, b)
		}
	}
	if malformed != nil {
		return report.Knowledge{}, malformed
	}
	if len(refs) == 0 {
		return report.Knowledge{Revision: pluginPin, Source: "plugin", ConventionsRepository: defaultRepository}, nil
	}
	keys := slices.SortedFunc(maps.Keys(refs), func(a, b source) int { return strings.Compare(a.String(), b.String()) })
	if len(keys) > 1 {
		var parts []string
		for _, k := range keys {
			name := k.revision
			if declares {
				name = k.String()
			}
			parts = append(parts, fmt.Sprintf("%s (%s)", name, strings.Join(refs[k], ", ")))
		}
		problem := "the repository pins several vhco-pro/docs revisions: "
		if declares {
			problem = "the repository names several conventions sources; keep one: "
		}
		return report.Knowledge{}, []report.Finding{{Code: report.CodeInvalidPin, Message: problem + strings.Join(parts, "; ")}}
	}
	src := keys[0]
	if !fullSHA.MatchString(src.revision) {
		return report.Knowledge{}, []report.Finding{{Code: report.CodeInvalidPin, Message: fmt.Sprintf("the repository pins vhco-pro/docs at %q (%s), which is not a full 40-character SHA", src.revision, strings.Join(refs[src], ", "))}}
	}
	return report.Knowledge{Revision: src.revision, Source: "repository", PinFiles: files, ConventionsRepository: src.repository}, nil
}

type fetchStatus int

const (
	found fetchStatus = iota
	absent
	failed
)

type fetcher struct {
	source
	offline    bool
	docsSource string
	cacheDir   string
}

// cachePath is where a page of the source is cached. The default repository
// keeps the path it had before other repositories could be declared.
func (f fetcher) cachePath(page string) string {
	dir := filepath.Join(f.cacheDir, "vh-adlc", "docs")
	if f.repository != defaultRepository {
		dir = filepath.Join(f.cacheDir, "vh-adlc", "sources", filepath.FromSlash(f.repository))
	}
	return filepath.Join(dir, f.revision, filepath.FromSlash(page))
}

func (f fetcher) fetch(ctx context.Context, page string) ([]byte, fetchStatus, string) {
	if f.docsSource != "" {
		return f.fromSource(ctx, page)
	}
	cached := f.cachePath(page)
	if body, err := os.ReadFile(cached); err == nil {
		return body, found, ""
	}
	if f.offline {
		return nil, failed, fmt.Sprintf("%s at %s is not in the cache and --offline forbids the network", page, f.source)
	}
	url := BaseURL + "/" + f.repository + "/" + f.revision + "/" + page
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, failed, fmt.Sprintf("reading %s: %v", page, err)
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, failed, fmt.Sprintf("%s is unreachable reading %s at %s", f.repository, page, f.revision)
	}
	defer func() { _ = resp.Body.Close() }()
	switch resp.StatusCode {
	case http.StatusOK:
	case http.StatusNotFound:
		return nil, absent, ""
	default:
		return nil, failed, fmt.Sprintf("%s answered %d reading %s at %s", f.repository, resp.StatusCode, page, f.revision)
	}
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, failed, fmt.Sprintf("%s is unreachable reading %s at %s", f.repository, page, f.revision)
	}
	if err := store(cached, body); err != nil {
		return nil, failed, fmt.Sprintf("caching %s: %v", page, err)
	}
	return body, found, ""
}

func (f fetcher) fromSource(ctx context.Context, page string) ([]byte, fetchStatus, string) {
	g := gitcmd.Git{Dir: f.docsSource}
	if _, err := g.Run(ctx, "cat-file", "-e", f.revision+"^{commit}"); err != nil {
		return nil, failed, fmt.Sprintf("the docs source has no commit %s", f.revision)
	}
	body, err := g.Run(ctx, "show", f.revision+":"+page)
	if err != nil {
		if gitcmd.ExitCode(err) == 128 {
			return nil, absent, ""
		}
		return nil, failed, fmt.Sprintf("reading %s from the docs source: %v", page, err)
	}
	return body, found, ""
}

// store writes the page to a temporary file beside its cache path and renames
// it into place, so a reader never sees a partial page.
func store(dst string, body []byte) error {
	if err := os.MkdirAll(filepath.Dir(dst), 0o755); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(filepath.Dir(dst), ".page-*")
	if err != nil {
		return err
	}
	if _, err := tmp.Write(body); err != nil {
		_ = tmp.Close()
		_ = os.Remove(tmp.Name())
		return err
	}
	if err := tmp.Close(); err != nil {
		_ = os.Remove(tmp.Name())
		return err
	}
	if err := os.Chmod(tmp.Name(), 0o644); err != nil {
		_ = os.Remove(tmp.Name())
		return err
	}
	return os.Rename(tmp.Name(), dst)
}

type pagesData struct {
	Pages []string `json:"pages"`
}

// Command answers vh-adlc knowledge.
func Command(ctx context.Context, o Options) *report.Report {
	res, result, findings := Resolve(ctx, o)
	rep := report.New("knowledge", result, findings...)
	if res == nil {
		return rep
	}
	pages, _ := cleanPages(o.Pages)
	if pages == nil {
		pages = []string{}
	}
	rep.Knowledge = &res.Knowledge
	rep.Data = pagesData{Pages: pages}
	return rep
}
