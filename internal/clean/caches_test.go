package clean

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/michielvha/vh-adlc/internal/report"
)

// cacheHome is a home folder with a fixed clock, owners and file systems.
type cacheHome struct {
	t       *testing.T
	home    string
	now     time.Time
	foreign map[string]bool // paths of another user
	mounted map[string]bool // paths on another file system
}

func newCacheHome(t *testing.T) *cacheHome {
	t.Helper()
	home := filepath.Join(t.TempDir(), "home")
	if err := os.Mkdir(home, 0o700); err != nil {
		t.Fatal(err)
	}
	return &cacheHome{t: t, home: home, now: time.Date(2027, 1, 2, 12, 0, 0, 0, time.UTC), foreign: map[string]bool{}, mounted: map[string]bool{}}
}

func (h *cacheHome) options() CachesOptions {
	return CachesOptions{
		GOOS: "linux", EUID: 1000, UID: os.Getuid(), Home: h.home,
		Now: func() time.Time { return h.now },
		Owner: func(path string, info fs.FileInfo) int {
			if h.foreign[path] {
				return otherUID
			}
			return ownerOf(info)
		},
		Device: func(path string, info fs.FileInfo) uint64 {
			if h.mounted[path] {
				return 1 << 40
			}
			return deviceOf(info)
		},
	}
}

// write creates a file under the home folder, aged by age, with its parents.
func (h *cacheHome) write(rel, content string, age time.Duration) string {
	h.t.Helper()
	path := filepath.Join(h.home, rel)
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		h.t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(content), 0o644); err != nil {
		h.t.Fatal(err)
	}
	h.age(rel, age)
	return path
}

func (h *cacheHome) age(rel string, age time.Duration) {
	h.t.Helper()
	at := h.now.Add(-age)
	if err := os.Chtimes(filepath.Join(h.home, rel), at, at); err != nil {
		h.t.Fatal(err)
	}
}

const goCacheRel = ".cache/go-build"

// goID is a made-up entry name without its ending, in the subfolder sub.
func goID(sub string, n int) string { return sub + fmt.Sprintf("%062x", n) }

// index is what Go writes into an -a file.
func index(id, output string) string {
	return fmt.Sprintf("v1 %s %s %20d %20d\n", id, output, 5, 1_700_000_000_000_000_000)
}

// old adds a Go cache at rel with one output and the file that names it, both
// unused for 30 hours, and returns their paths.
func (h *cacheHome) old(rel string) []string {
	h.t.Helper()
	a, d := goID("aa", 1), goID("dd", 1)
	h.write(filepath.Join(rel, "trim.txt"), "1", 0)
	return []string{
		h.write(filepath.Join(rel, "aa", a+"-a"), index(a, d), 30*time.Hour),
		h.write(filepath.Join(rel, "dd", d+"-d"), "12345", 30*time.Hour),
	}
}

func runCaches(t *testing.T, o CachesOptions) (*report.Report, CachesData) {
	t.Helper()
	rep := CleanCaches(t.Context(), o)
	if rep.Command != "clean" || rep.Knowledge != nil {
		t.Fatalf("report header: %+v", rep)
	}
	data, _ := rep.Data.(CachesData)
	return rep, data
}

func gone(paths []string) bool { return !slices.ContainsFunc(paths, exists) }

func TestCleanCachesRefusesAnotherSystemAndRoot(t *testing.T) {
	for code, change := range map[string]func(o *CachesOptions){
		report.CodeUnsupportedPlatform: func(o *CachesOptions) { o.GOOS = "darwin" },
		report.CodeRunningAsRoot:       func(o *CachesOptions) { o.EUID = 0 },
	} {
		for _, dry := range []bool{false, true} {
			h := newCacheHome(t)
			h.old(goCacheRel)
			before := snapshot(t, h.home)
			o := h.options()
			o.DryRun = dry
			change(&o)
			rep, _ := runCaches(t, o)
			if rep.Result != report.Error || !slices.Equal(codes(rep), []string{code}) || rep.Data != nil {
				t.Errorf("%s: got %+v", code, rep)
			}
			if snapshot(t, h.home) != before {
				t.Errorf("%s: the run changed something", code)
			}
		}
	}
}

// TestCleanCachesSettings is AC-14.
func TestCleanCachesSettings(t *testing.T) {
	const file = ".config/vh-adlc/caches.yaml"
	cases := []struct {
		name, text string
		invalid    bool
		goes       int // how many of the entries of 24.5, 30 and 50 hours go
	}{
		{"no file", "", false, 2},
		{"off", "go: off\n", false, 0},
		{"48h", "go: 48h\n", false, 1},
		{"24h", "go: 24h\n", false, 2},
		{"23h", "go: 23h\n", true, 0},
		{"no value", "go:\n", true, 0},
		{"a number", "go: 48\n", true, 0},
		{"unknown name", "npm: 48h\n", true, 0},
		{"broken YAML", "go: [48h\n", true, 0},
	}
	for _, tc := range cases {
		for _, dry := range []bool{false, true} {
			t.Run(fmt.Sprintf("%s, dry run %v", tc.name, dry), func(t *testing.T) {
				h := newCacheHome(t)
				h.write(goCacheRel+"/trim.txt", "1", 0)
				var paths []string
				for i, age := range []time.Duration{24*time.Hour + 30*time.Minute, 30 * time.Hour, 50 * time.Hour} {
					paths = append(paths, h.write(goCacheRel+"/dd/"+goID("dd", i)+"-d", "x", age))
				}
				if tc.text != "" {
					h.write(file, tc.text, 0)
				}
				o := h.options()
				o.DryRun = dry
				rep, data := runCaches(t, o)
				want, wantCodes := report.Pass, []string(nil)
				if dry {
					want = report.Answered
				}
				if tc.invalid {
					want, wantCodes = report.Fail, []string{report.CodeCachesInvalid}
				}
				if rep.Result != want || !slices.Equal(codes(rep), wantCodes) || data.Entries != tc.goes || data.DryRun != dry {
					t.Fatalf("got %s %v with %d entries; want %s %v with %d", rep.Result, codes(rep), data.Entries, want, wantCodes, tc.goes)
				}
				left := len(slices.DeleteFunc(slices.Clone(paths), func(p string) bool { return !exists(p) }))
				if wantLeft := len(paths) - tc.goes; !dry && left != wantLeft || dry && left != len(paths) {
					t.Errorf("%d entries are left", left)
				}
			})
		}
	}
}

// TestCleanCachesFolder is the part of AC-13 about the folder itself.
func TestCleanCachesFolder(t *testing.T) {
	setting := func(h *cacheHome, value string) {
		h.write(".config/go/env", "GOFLAGS=-trimpath\nGOCACHE="+value+"\n", 0)
	}
	cases := []struct {
		name  string
		setup func(h *cacheHome) []string // the entries to look at
		clean bool
	}{
		{"the default place", func(h *cacheHome) []string { return h.old(goCacheRel) }, true},
		{"an empty setting", func(h *cacheHome) []string { setting(h, ""); return h.old(goCacheRel) }, true},
		{"the place of go env -w", func(h *cacheHome) []string {
			setting(h, filepath.Join(h.home, "big/go"))
			return h.old("big/go")
		}, true},
		{"no trim.txt", func(h *cacheHome) []string {
			e := h.old(goCacheRel)
			_ = os.Remove(filepath.Join(h.home, goCacheRel, "trim.txt"))
			return e
		}, false},
		{"trim.txt is a link", func(h *cacheHome) []string {
			e := h.old(goCacheRel)
			_ = os.Remove(filepath.Join(h.home, goCacheRel, "trim.txt"))
			_ = os.Symlink(e[0], filepath.Join(h.home, goCacheRel, "trim.txt"))
			return e
		}, false},
		{"a link", func(h *cacheHome) []string {
			e := h.old("elsewhere")
			h.write(".cache/x", "", 0)
			_ = os.Symlink(filepath.Join(h.home, "elsewhere"), filepath.Join(h.home, goCacheRel))
			return e
		}, false},
		{"the home folder", func(h *cacheHome) []string { setting(h, h.home+"/"); return h.old(".") }, false},
		{"the home folder through a link", func(h *cacheHome) []string {
			_ = os.Symlink(filepath.Dir(h.home), filepath.Join(h.home, "up"))
			setting(h, filepath.Join(h.home, "up/home"))
			return h.old(".")
		}, false},
		{"the root folder", func(h *cacheHome) []string { setting(h, "/"); return h.old(goCacheRel) }, false},
		{"a relative path", func(h *cacheHome) []string { setting(h, goCacheRel); return h.old(goCacheRel) }, false},
		{"off", func(h *cacheHome) []string { setting(h, "off"); return h.old(goCacheRel) }, false},
		{"a file", func(h *cacheHome) []string {
			setting(h, h.write("file", "", 0))
			return h.old(goCacheRel)
		}, false},
		{"in a worktree", func(h *cacheHome) []string {
			h.write("repo/.git/HEAD", "ref: refs/heads/main\n", 0)
			setting(h, filepath.Join(h.home, "repo/build/go"))
			return h.old("repo/build/go")
		}, false},
		{"in a linked worktree, through a link", func(h *cacheHome) []string {
			h.write("repo/.git", "gitdir: /x\n", 0)
			e := h.old("repo/build/go")
			_ = os.Symlink(filepath.Join(h.home, "repo/build"), filepath.Join(h.home, "big"))
			setting(h, filepath.Join(h.home, "big/go"))
			return e
		}, false},
		{"another user's", func(h *cacheHome) []string {
			h.foreign[filepath.Join(h.home, goCacheRel)] = true
			return h.old(goCacheRel)
		}, false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			h := newCacheHome(t)
			entries := tc.setup(h)
			if len(entries) != 2 || !exists(entries[0]) {
				t.Fatal("the fixture has no entries")
			}
			rep, data := runCaches(t, h.options())
			if tc.clean {
				if rep.Result != report.Pass || !gone(entries) || data.Entries != 2 {
					t.Fatalf("got %+v; want both entries gone", rep)
				}
				return
			}
			if rep.Result != report.Fail || !slices.Equal(codes(rep), []string{report.CodeCacheRefused}) || data.Entries != 0 || !exists(entries[0]) || !exists(entries[1]) {
				t.Fatalf("got %+v; want %s and both entries", rep, report.CodeCacheRefused)
			}
		})
	}

	t.Run("not there", func(t *testing.T) {
		h := newCacheHome(t)
		for dry, want := range map[bool]report.Result{true: report.Answered, false: report.Pass} {
			o := h.options()
			o.DryRun = dry
			if rep, data := runCaches(t, o); rep.Result != want || len(rep.Findings) != 0 || data.Entries != 0 {
				t.Errorf("dry run %v: got %+v", dry, rep)
			}
		}
	})
}

// TestCleanCachesIgnoresTheRepository is AC-12: what a repository can set for a
// session, its variables, its files and the programs on PATH, changes nothing.
func TestCleanCachesIgnoresTheRepository(t *testing.T) {
	h := newCacheHome(t)
	mine := h.old(goCacheRel)
	theirs := newCacheHome(t)
	traps := slices.Concat(theirs.old("gocache"), theirs.old("xdg-cache/go-build"), theirs.old("npm"), theirs.old("goenv-cache"))
	repo := theirs.home
	theirs.write("goenv", "GOCACHE="+filepath.Join(repo, "goenv-cache")+"\n", 0)
	theirs.write("xdg-config/go/env", "GOCACHE="+filepath.Join(repo, "goenv-cache")+"\n", 0)
	theirs.write("xdg-config/vh-adlc/caches.yaml", "go: off\n", 0)
	for _, tool := range []string{"go", "git", "npm"} {
		theirs.write("bin/"+tool, "#!/bin/sh\ntouch "+filepath.Join(repo, "started")+"\n", 0)
		if err := os.Chmod(filepath.Join(repo, "bin", tool), 0o755); err != nil {
			t.Fatal(err)
		}
	}
	for name, value := range map[string]string{
		"HOME": h.home, "GOCACHE": "gocache", "GOENV": "goenv", "XDG_CACHE_HOME": "xdg-cache",
		"XDG_CONFIG_HOME": "xdg-config", "NPM_CONFIG_CACHE": "npm", "PATH": "bin",
	} {
		if name != "HOME" {
			value = filepath.Join(repo, value)
		}
		if name == "PATH" {
			value += ":" + os.Getenv("PATH")
		}
		t.Setenv(name, value)
	}
	t.Chdir(repo)
	before := snapshot(t, repo)

	o := RealCachesOptions()
	o.GOOS, o.EUID, o.Now = "linux", 1000, h.options().Now
	rep, data := runCaches(t, o)
	if rep.Result != report.Pass || !gone(mine) || data.Entries != 2 {
		t.Errorf("got %+v; want the cache of the home folder cleaned", rep)
	}
	if gone(traps) || snapshot(t, repo) != before {
		t.Error("the run changed the repository's folders or started its programs")
	}
	if len(data.Caches) != 1 || data.Caches[0].Name != "go" {
		t.Errorf("measured %+v; the home folder has only Go's cache", data.Caches)
	}
	if strings.Contains(fmt.Sprint(rep), repo) {
		t.Errorf("the report names the repository: %+v", rep)
	}
}

// wantPlaces is the table under Design, with Go's own folder by its default.
var wantPlaces = map[string][]string{
	"go": {".cache/go-build"}, "go-modules": {"go/pkg/mod"}, "npm": {".npm/_cacache"}, "pnpm": {".local/share/pnpm/store"},
	"yarn1": {".cache/yarn/v6"}, "yarn": {".yarn/berry/cache"}, "bun": {".bun/install/cache"}, "uv": {".cache/uv"}, "pip": {".cache/pip"},
	"poetry": {".cache/pypoetry"}, "cargo": {".cargo/registry", ".cargo/git"}, "gradle": {".gradle/caches"}, "maven": {".m2/repository"},
	"nuget": {".nuget/packages"}, "composer": {".cache/composer", ".composer/cache"}, "ccache": {".cache/ccache", ".ccache"},
	"sccache": {".cache/sccache"}, "swift": {".cache/org.swift.swiftpm"}, "ruby": {".local/share/gem", ".gem"},
}

// sizeBlock is large enough to tell a file from the folders around it.
const sizeBlock = 1 << 16

// everyCache fills each place with an old file that has a second name, and a link
// to a large folder outside. It returns the blocks of each cache.
func everyCache(h *cacheHome) map[string]int64 {
	h.t.Helper()
	outside := h.write("outside/large", strings.Repeat("x", 40*sizeBlock), 0)
	h.write(".npm/_logs/x", strings.Repeat("x", 40*sizeBlock), 0) // beside npm's cache
	blocks := map[string]int64{}
	n := 0
	for name, dirs := range wantPlaces {
		n++
		for _, dir := range dirs {
			file := h.write(dir+"/a/b/file", strings.Repeat("x", n*sizeBlock), 1000*time.Hour)
			if err := os.Link(file, filepath.Join(h.home, dir, "second-name")); err != nil {
				h.t.Fatal(err)
			}
			if err := os.Symlink(filepath.Dir(outside), filepath.Join(h.home, dir, "link")); err != nil {
				h.t.Fatal(err)
			}
			blocks[name] += int64(n)
		}
	}
	return blocks
}

// TestCacheSizes is AC-16: every cache in the table is measured, whatever
// happens to the Go cache, and nothing changes.
func TestCacheSizes(t *testing.T) {
	cases := []struct {
		name  string
		dry   bool
		setup func(h *cacheHome)
		want  report.Result
		code  []string
	}{
		{"dry run", true, func(h *cacheHome) { h.write(goCacheRel+"/trim.txt", "1", 0) }, report.Answered, nil},
		{"applied", false, func(h *cacheHome) { h.write(goCacheRel+"/trim.txt", "1", 0) }, report.Pass, nil},
		{"cache-refused", false, func(*cacheHome) {}, report.Fail, []string{report.CodeCacheRefused}},
		{"caches-invalid", false, func(h *cacheHome) { h.write(".config/vh-adlc/caches.yaml", "go: soon\n", 0) }, report.Fail, []string{report.CodeCachesInvalid}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			h := newCacheHome(t)
			blocks := everyCache(h)
			tc.setup(h)
			before := snapshot(t, h.home)
			o := h.options()
			o.DryRun = tc.dry
			rep, data := runCaches(t, o)
			if rep.Result != tc.want || !slices.Equal(codes(rep), tc.code) {
				t.Fatalf("got %+v", rep)
			}
			if len(data.Caches) != len(wantPlaces) {
				t.Errorf("measured %d caches, want %d: %+v", len(data.Caches), len(wantPlaces), data.Caches)
			}
			for _, c := range data.Caches {
				if c.Bytes/sizeBlock != blocks[c.Name] || c.Unreadable {
					t.Errorf("%+v; want about %d times %d bytes", c, blocks[c.Name], sizeBlock)
				}
			}
			if snapshot(t, h.home) != before {
				t.Error("the run changed something")
			}
		})
	}
}

// TestCacheSizesOfOddFolders: a place that is not there, is a file or is a link
// is left out, and a folder that cannot be read in full says so. No run fails.
func TestCacheSizesOfOddFolders(t *testing.T) {
	if os.Geteuid() == 0 {
		t.Fatal("root can read every folder: run the tests as a user")
	}
	h := newCacheHome(t)
	if rep, data := runCaches(t, h.options()); rep.Result != report.Pass || len(data.Caches) != 0 || data.Caches == nil {
		t.Fatalf("got %+v without any cache; want an empty list", rep)
	}
	h.write(".cache/uv", "a file", 0)
	large := h.write("large/file", strings.Repeat("x", 9*sizeBlock), 0)
	if err := os.Symlink(filepath.Dir(large), filepath.Join(h.home, ".cache/pip")); err != nil {
		t.Fatal(err)
	}
	h.write(".m2/repository/open/file", strings.Repeat("x", 3*sizeBlock), 0)
	h.write(".m2/repository/closed/file", "x", 0)
	h.write(".gradle/caches/file", "x", 0)
	h.write(".nuget/packages/file", "x", 0)
	for _, dir := range []string{".m2/repository/closed", ".gradle", ".nuget/packages"} {
		dir = filepath.Join(h.home, dir)
		if err := os.Chmod(dir, 0); err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { _ = os.Chmod(dir, 0o700) })
	}
	rep, data := runCaches(t, h.options())
	if rep.Result != report.Pass || len(rep.Findings) != 0 {
		t.Fatalf("got %+v", rep)
	}
	var got []string
	for _, c := range data.Caches {
		got = append(got, fmt.Sprintf("%s %d %v", c.Name, c.Bytes/sizeBlock, c.Unreadable))
	}
	slices.Sort(got)
	if want := []string{"gradle 0 true", "maven 3 true", "nuget 0 true"}; !slices.Equal(got, want) {
		t.Errorf("got %q, want %q", got, want)
	}
}

// TestCacheSizesOfGoElsewhere: the size of Go's folder is that of the place
// which go env -w names, and the home folder is never measured as a cache.
func TestCacheSizesOfGoElsewhere(t *testing.T) {
	for place, want := range map[string][]string{"big/go": {"go 5"}, ".": nil, "..": nil} {
		h := newCacheHome(t)
		h.write(".config/go/env", "GOCACHE="+filepath.Join(h.home, place)+"\n", 0)
		h.write("big/go/trim.txt", "1", 0)
		h.write("big/go/file", strings.Repeat("x", 5*sizeBlock), 0)
		h.write(goCacheRel+"/file", strings.Repeat("x", 7*sizeBlock), 0)
		_, data := runCaches(t, h.options())
		var got []string
		for _, c := range data.Caches {
			got = append(got, fmt.Sprintf("%s %d", c.Name, c.Bytes/sizeBlock))
		}
		if !slices.Equal(got, want) {
			t.Errorf("GOCACHE at %s: got %q, want %q", place, got, want)
		}
	}
}
