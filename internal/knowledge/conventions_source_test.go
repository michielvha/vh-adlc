package knowledge

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"testing"

	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// sourceServer serves pages by their whole request path, so a request for the
// wrong repository finds nothing. A path listed in status answers that code.
type sourceServer struct {
	*httptest.Server
	mu       sync.Mutex
	requests []string
	pages    map[string]string
	status   map[string]int
}

func newSourceServer(t *testing.T, pages map[string]string) *sourceServer {
	t.Helper()
	s := &sourceServer{pages: pages, status: map[string]int{}}
	s.Server = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		s.mu.Lock()
		defer s.mu.Unlock()
		s.requests = append(s.requests, r.URL.Path)
		if code := s.status[r.URL.Path]; code != 0 {
			w.WriteHeader(code)
			return
		}
		body, ok := s.pages[r.URL.Path]
		if !ok {
			http.NotFound(w, r)
			return
		}
		_, _ = w.Write([]byte(body))
	}))
	t.Cleanup(s.Close)
	old := BaseURL
	BaseURL = s.URL
	t.Cleanup(func() { BaseURL = old })
	return s
}

func (s *sourceServer) seen() []string {
	s.mu.Lock()
	defer s.mu.Unlock()
	return slices.Clone(s.requests)
}

func declare(repository, sha string) string {
	return "Conventions source: https://github.com/" + repository + "/blob/" + sha + "/AGENTS.md\n"
}

// standardWithRoot is the feature-document standard with its own default root,
// which shows whose rules a resolution used.
func standardWithRoot(t *testing.T, root string) string {
	t.Helper()
	changed := strings.Replace(testrepo.Standard(), "default: docs/internal/plans", "default: "+root, 1)
	if changed == testrepo.Standard() {
		t.Fatal("the standard's default feature root was not replaced")
	}
	return changed
}

func standardPath(repository, sha string) string {
	return "/" + repository + "/" + sha + "/" + StandardPage
}

func TestConventionsSource(t *testing.T) {
	srv := newSourceServer(t, map[string]string{
		standardPath("example-org/conventions", repoPin): standardWithRoot(t, "org/plans"),
		standardPath("other-org/rules.v2", repoPin):      standardWithRoot(t, "other/plans"),
		standardPath("vhco-pro/docs", repoPin):           testrepo.Standard(),
		standardPath("vhco-pro/docs", pluginPin):         testrepo.Standard(),
	})
	agents := []string{"AGENTS.md"}
	both := []string{"AGENTS.md", "CLAUDE.md"}
	tests := []struct {
		name       string
		files      map[string]string
		repository string
		source     string
		root       string
		pinFiles   []string
	}{
		{"declared", map[string]string{"AGENTS.md": "# Agents\n\n" + declare("example-org/conventions", repoPin)}, "example-org/conventions", "repository", "org/plans", agents},
		{"same SHA in another repository", map[string]string{"AGENTS.md": declare("other-org/rules.v2", repoPin)}, "other-org/rules.v2", "repository", "other/plans", agents},
		{"mixed case", map[string]string{"AGENTS.md": declare("Example-Org/Conventions", repoPin)}, "example-org/conventions", "repository", "org/plans", agents},
		{"same source in two files", map[string]string{"AGENTS.md": declare("example-org/conventions", repoPin), "CLAUDE.md": declare("Example-org/conventions", repoPin)}, "example-org/conventions", "repository", "org/plans", both},
		{"Windows line ending", map[string]string{"AGENTS.md": "# Agents\r\n" + strings.TrimSpace(declare("example-org/conventions", repoPin)) + "\r\n"}, "example-org/conventions", "repository", "org/plans", agents},
		{"byte order mark", map[string]string{"AGENTS.md": "\xef\xbb\xbf" + declare("example-org/conventions", repoPin)}, "example-org/conventions", "repository", "org/plans", agents},
		{"default repository beside its pin", map[string]string{"AGENTS.md": declare("vhco-pro/docs", repoPin), "CLAUDE.md": link(repoPin)}, "vhco-pro/docs", "repository", "docs/internal/plans", both},
		{"link without a declaration", map[string]string{"AGENTS.md": "See https://github.com/example-org/conventions/blob/" + repoPin + "/AGENTS.md\n"}, "vhco-pro/docs", "plugin", "docs/internal/plans", nil},
		{"the words inside a sentence", map[string]string{"AGENTS.md": "Set the conventions source: the owner decides.\n"}, "vhco-pro/docs", "plugin", "docs/internal/plans", nil},
	}
	cache := t.TempDir()
	// The offline round reads the cache every online case filled, so an entry
	// shared by two repositories would answer with the wrong rules.
	for _, offline := range []bool{false, true} {
		for _, tt := range tests {
			name := tt.name + " online"
			if offline {
				name = tt.name + " offline"
			}
			t.Run(name, func(t *testing.T) {
				repo := testrepo.New(t)
				for p, c := range tt.files {
					repo.Write(p, c)
				}
				before := len(srv.seen())
				got, result, findings := resolve(t, repo, Options{CacheDir: cache, Offline: offline})
				if result != report.Answered {
					t.Fatalf("result = %q, findings %+v", result, findings)
				}
				if got.ConventionsRepository != tt.repository || got.Source != tt.source || got.FeatureRoot != tt.root || !slices.Equal(got.PinFiles, tt.pinFiles) {
					t.Fatalf("knowledge = %+v", got.Knowledge)
				}
				if n := len(srv.seen()) - before; offline && n != 0 {
					t.Fatalf("an offline run made %d requests", n)
				}
			})
		}
	}
	for _, want := range []string{
		filepath.Join("sources", "example-org", "conventions", repoPin),
		filepath.Join("sources", "other-org", "rules.v2", repoPin),
		filepath.Join("docs", repoPin),
	} {
		if _, err := os.Stat(filepath.Join(cache, "vh-adlc", want, filepath.FromSlash(StandardPage))); err != nil {
			t.Errorf("the standard was not cached under %s: %v", want, err)
		}
	}
}

func TestConventionsSourceInvalid(t *testing.T) {
	good := strings.TrimSpace(declare("example-org/conventions", repoPin))
	url := strings.TrimPrefix(good, "Conventions source: ")
	malformed := []struct{ name, line string }{
		{"short SHA", declare("example-org/conventions", "2222222")},
		{"branch name", declare("example-org/conventions", "main")},
		{"uppercase SHA", declare("example-org/conventions", strings.Repeat("A", 40))},
		{"other host", strings.Replace(good, "github.com", "gitlab.com", 1)},
		{"http", strings.Replace(good, "https:", "http:", 1)},
		{"no page", strings.TrimSuffix(good, "/AGENTS.md")},
		{"different page", strings.Replace(good, "AGENTS.md", "README.md", 1)},
		{"repository ..", declare("example-org/..", repoPin)},
		{"repository .", declare("example-org/.", repoPin)},
		{"owner ..", declare("../conventions", repoPin)},
		{"trailing text", good + " (reviewed)"},
		{"no value", "Conventions source:"},
		{"list item", "- " + good},
		{"numbered item", "1. " + good},
		{"quote", "> " + good},
		{"indented", "  " + good},
		{"bold name", "**Conventions source:** " + url},
		{"bold name before the colon", "- **Conventions source**: " + url},
		{"bold line", "**" + good + "**"},
		{"lowercase name", strings.Replace(good, "Conventions", "conventions", 1)},
	}
	for _, tt := range malformed {
		t.Run(tt.name, func(t *testing.T) {
			finding := invalid(t, map[string]string{"AGENTS.md": "# Agents\n" + tt.line + "\n", "CLAUDE.md": link(repoPin)})
			if finding.Path != "AGENTS.md" || finding.Line != 2 {
				t.Errorf("the finding points at %s:%d, want AGENTS.md:2", finding.Path, finding.Line)
			}
			if form := "Conventions source: https://github.com/<owner>/<repo>/blob/<full commit SHA>/AGENTS.md"; !strings.Contains(finding.Message, form) {
				t.Errorf("message %q lacks the expected form", finding.Message)
			}
		})
	}

	conflicts := []struct {
		name  string
		files map[string]string
		want  []string
	}{
		{
			"two SHAs",
			map[string]string{"AGENTS.md": declare("example-org/conventions", repoPin), "CLAUDE.md": declare("example-org/conventions", otherPin)},
			[]string{"example-org/conventions@" + repoPin + " (AGENTS.md)", "example-org/conventions@" + otherPin + " (CLAUDE.md)"},
		},
		{
			"two repositories in one file",
			map[string]string{"AGENTS.md": declare("example-org/conventions", repoPin) + declare("other-org/rules", repoPin)},
			[]string{"example-org/conventions@" + repoPin + " (AGENTS.md)", "other-org/rules@" + repoPin + " (AGENTS.md)"},
		},
		{
			"a declaration beside a default pin",
			map[string]string{"AGENTS.md": declare("example-org/conventions", repoPin) + link(repoPin)},
			[]string{"example-org/conventions@" + repoPin + " (AGENTS.md)", "vhco-pro/docs@" + repoPin + " (AGENTS.md)"},
		},
	}
	for _, tt := range conflicts {
		t.Run(tt.name, func(t *testing.T) {
			finding := invalid(t, tt.files)
			for _, text := range tt.want {
				if !strings.Contains(finding.Message, text) {
					t.Errorf("message %q lacks %q", finding.Message, text)
				}
			}
		})
	}
}

func TestConventionsSourceUnavailable(t *testing.T) {
	const repository = "example-org/conventions"
	page := standardPath(repository, repoPin)
	named := repository + "@" + repoPin
	tests := []struct {
		name     string
		standard string
		arrange  func(s *sourceServer)
		offline  bool
		result   report.Result
		code     string
		want     []string
	}{
		{name: "404", result: report.MissingPage, code: report.CodeMissingPage, want: []string{StandardPage, named, "must be public"}},
		{name: "500", arrange: func(s *sourceServer) { s.status[page] = http.StatusInternalServerError }, result: report.Unreachable, code: report.CodeUnreachable, want: []string{repository, "500"}},
		{name: "closed server", arrange: func(s *sourceServer) { s.Close() }, result: report.Unreachable, code: report.CodeUnreachable, want: []string{repository}},
		{name: "cold offline cache", offline: true, result: report.Unreachable, code: report.CodeUnreachable, want: []string{named, "--offline"}},
		{name: "no rules block", standard: "# Feature documents\n", result: report.Malformed, code: report.CodeRulesBlockMissing, want: []string{named}},
		{name: "unknown rules schema", standard: strings.Replace(testrepo.Standard(), "schema: 1\n", "schema: 2\n", 1), result: report.Malformed, code: report.CodeRulesSchemaUnknown, want: []string{named}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// The default source is usable at the same SHA, on the server and in the cache.
			srv := newSourceServer(t, map[string]string{
				standardPath("vhco-pro/docs", repoPin):   testrepo.Standard(),
				standardPath("vhco-pro/docs", pluginPin): testrepo.Standard(),
			})
			cache := t.TempDir()
			for _, sha := range []string{repoPin, pluginPin} {
				if _, result, findings := resolve(t, testrepo.New(t), Options{CacheDir: cache, PluginPin: sha}); result != report.Answered {
					t.Fatalf("filling the cache with the default source: %q, %+v", result, findings)
				}
			}
			if tt.standard != "" {
				srv.pages[page] = tt.standard
			}
			if tt.arrange != nil {
				tt.arrange(srv)
			}
			before := len(srv.seen())
			repo := testrepo.New(t)
			repo.Write("AGENTS.md", declare(repository, repoPin))
			got, result, findings := resolve(t, repo, Options{CacheDir: cache, Offline: tt.offline})
			if got != nil || result != tt.result || !slices.Equal(codes(findings), []string{tt.code}) {
				t.Fatalf("result = %q, findings %+v", result, findings)
			}
			for _, text := range tt.want {
				if !strings.Contains(findings[0].Message, text) {
					t.Errorf("message %q lacks %q", findings[0].Message, text)
				}
			}
			for _, path := range srv.seen()[before:] {
				if !strings.HasPrefix(path, "/"+repository+"/") {
					t.Errorf("the run requested %s from another source", path)
				}
			}
		})
	}
}

// invalid resolves a repository with the files and returns the one invalid-pin
// finding, after checking that no request was made.
func invalid(t *testing.T, files map[string]string) report.Finding {
	t.Helper()
	srv := newSourceServer(t, nil)
	repo := testrepo.New(t)
	for p, c := range files {
		repo.Write(p, c)
	}
	got, result, findings := resolve(t, repo, Options{})
	if n := len(srv.seen()); n != 0 {
		t.Errorf("an invalid source made %d requests", n)
	}
	if got != nil || result != report.InvalidPin || !slices.Equal(codes(findings), []string{report.CodeInvalidPin}) {
		t.Fatalf("result = %q, findings %+v", result, findings)
	}
	return findings[0]
}
