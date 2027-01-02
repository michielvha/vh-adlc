package clean

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/michielvha/vh-adlc/internal/report"
)

// minCacheAge is how long an entry of the Go build cache is unused before it
// goes, unless the host's caches.yaml gives more. Go's own rule of thumb is not
// to trim what was used in the last day.
const minCacheAge = 24 * time.Hour

// CachesOptions are the inputs of `vh-adlc clean --caches`. Every host fact is a
// field, so tests can point it at a fake.
type CachesOptions struct {
	DryRun bool

	GOOS string
	EUID int
	UID  int
	Home string
	Now  func() time.Time
	// Owner and Device say whose a path is and which file system it is on.
	Owner  func(path string, info fs.FileInfo) int
	Device func(path string, info fs.FileInfo) uint64

	// Tests use these to act between the reading of the cache and the first
	// removal, and to see the order of the removals.
	afterRead func()
	removed   func(rel string)
}

// RealCachesOptions fills the host facts of this machine. HOME is the only
// variable it reads, so no repository's environment can point it elsewhere.
func RealCachesOptions() CachesOptions {
	return CachesOptions{
		EUID: os.Geteuid(), UID: os.Getuid(), Home: os.Getenv("HOME"), Now: time.Now,
		Owner:  func(_ string, info fs.FileInfo) int { return ownerOf(info) },
		Device: func(_ string, info fs.FileInfo) uint64 { return deviceOf(info) },
	}
}

// CachesData is the report's data. In a dry run, Entries and FreedBytes are what
// would go.
type CachesData struct {
	DryRun     bool  `json:"dry_run"`
	Entries    int   `json:"entries"`
	FreedBytes int64 `json:"freed_bytes"`
	// OutputsKept names the file that made the run keep every output of the Go
	// build cache, because nobody can tell which output that file names.
	OutputsKept string `json:"outputs_kept,omitempty"`
	// Caches are the sizes of the caches found, after the cleaning.
	Caches []CacheSize `json:"caches"`
}

// CleanCaches removes what nobody used lately from this user's Go build cache,
// and measures that cache and those of other tools.
// It reads no repository and starts no program.
func CleanCaches(ctx context.Context, o CachesOptions) *report.Report {
	refusal := func(code, format string, a ...any) *report.Report {
		return report.New(cleanCommand, report.Error, report.Finding{Code: code, Message: fmt.Sprintf(format, a...)})
	}
	switch {
	case o.GOOS != "linux":
		return refusal(report.CodeUnsupportedPlatform, "clean supports Linux only, not %s", o.GOOS)
	case o.EUID == 0:
		return refusal(report.CodeRunningAsRoot, "clean does not run as root")
	case !filepath.IsAbs(o.Home):
		return refusal(report.CodeError, "HOME is not an absolute path, so no cache can be found")
	}
	o.Home = filepath.Clean(o.Home)

	data := CachesData{DryRun: o.DryRun}
	findings, err := o.cleanGo(ctx, &data)
	sizes, sizeErr := o.measureCaches(ctx)
	data.Caches, err = sizes, errors.Join(err, sizeErr)
	result := report.Pass
	switch {
	case err != nil:
		result = report.Error
		findings = append(findings, report.Finding{Code: report.CodeError, Message: err.Error()})
	case len(findings) > 0:
		result = report.Fail
	case o.DryRun:
		result = report.Answered
	}
	rep := report.New(cleanCommand, result, findings...)
	rep.Data = data
	return rep
}

// cleanGo reads the settings, checks the folder and cleans it. Every finding it
// returns fails the run.
func (o CachesOptions) cleanGo(ctx context.Context, data *CachesData) ([]report.Finding, error) {
	finding := func(err *CodedError) []report.Finding {
		return []report.Finding{{Code: err.Code, Message: err.Message}}
	}
	age, invalid := loadCacheAge(o.Home)
	if invalid != nil {
		return finding(invalid), nil
	}
	if age == 0 {
		return nil, nil // switched off
	}
	cache, refused := o.openGoCache()
	if refused != nil {
		return finding(refused), nil
	}
	if cache == nil {
		return nil, nil // not there
	}
	defer func() { _ = cache.root.Close() }()
	return cache.clean(ctx, age, data)
}

type rawCaches struct {
	Go *string `yaml:"go"`
}

// loadCacheAge reads `go` from the host's caches.yaml: an age, or zero for off.
// It takes the file straight from the home folder, as Go does with its own.
func loadCacheAge(home string) (time.Duration, *CodedError) {
	invalid := func(format string, a ...any) (time.Duration, *CodedError) {
		return 0, coded(report.CodeCachesInvalid, "~/.config/vh-adlc/caches.yaml: "+format, a...)
	}
	b, err := os.ReadFile(filepath.Join(home, ".config", "vh-adlc", "caches.yaml"))
	switch {
	case errors.Is(err, fs.ErrNotExist):
		return minCacheAge, nil
	case err != nil:
		return invalid("cannot be read: %v", err)
	}
	var raw rawCaches
	if err := decodeStrict(b, &raw); err != nil {
		return invalid("%v", err)
	}
	if raw.Go == nil {
		return invalid("go has no value")
	}
	if *raw.Go == "off" {
		return 0, nil
	}
	age, err := time.ParseDuration(*raw.Go)
	if err != nil || age < minCacheAge {
		return invalid("go must be off or an age from 24h, such as 48h")
	}
	return age, nil
}

// goCachePath is the value of GOCACHE in the file that `go env -w` writes, or
// Go's default. A later line wins and an empty value counts as none, as in Go.
func goCachePath(home string) (string, error) {
	fallback := filepath.Join(home, ".cache", "go-build")
	b, err := os.ReadFile(filepath.Join(home, ".config", "go", "env"))
	switch {
	case errors.Is(err, fs.ErrNotExist):
		return fallback, nil
	case err != nil:
		return "", err
	}
	value := ""
	for line := range strings.SplitSeq(string(b), "\n") {
		if v, ok := strings.CutPrefix(line, "GOCACHE="); ok {
			value = v
		}
	}
	if value == "" {
		return fallback, nil
	}
	return value, nil
}

// openGoCache finds the Go build cache and checks the folder. It returns nothing
// when there is no such folder.
func (o CachesOptions) openGoCache() (*goCache, *CodedError) {
	refused := func(format string, a ...any) (*goCache, *CodedError) {
		return nil, coded(report.CodeCacheRefused, "the Go build cache "+format, a...)
	}
	dir, err := goCachePath(o.Home)
	if err != nil {
		return refused("cannot be found: reading ~/.config/go/env: %v", err)
	}
	if !filepath.IsAbs(dir) {
		return refused("is %q in ~/.config/go/env, which is no absolute path", dir)
	}
	dir = filepath.Clean(dir)
	info, err := os.Lstat(dir)
	switch {
	case errors.Is(err, fs.ErrNotExist):
		return nil, nil
	case err != nil:
		return refused("cannot be read: %v", err)
	case info.Mode()&fs.ModeSymlink != 0:
		return refused("%s is a link", dir)
	case !info.IsDir():
		return refused("%s is not a folder", dir)
	case o.Owner(dir, info) != o.UID:
		return refused("%s belongs to another user", dir)
	}
	if err := o.checkPlace(dir); err != nil {
		return refused("%s %v", dir, err)
	}
	root, err := os.OpenRoot(dir)
	if err != nil {
		return refused("cannot be opened: %v", err)
	}
	opened, err := root.Stat(".")
	if err != nil || !os.SameFile(info, opened) {
		_ = root.Close()
		return refused("%s changed while it was checked", dir)
	}
	if trim, err := root.Lstat("trim.txt"); err != nil || !trim.Mode().IsRegular() {
		_ = root.Close()
		return refused("%s has no trim.txt, which Go writes into each cache", dir)
	}
	return &goCache{o: o, root: root, dir: dir, device: o.Device(dir, info)}, nil
}

// checkPlace refuses the home folder, / and any folder in a Git worktree, by the
// path as written and by the one its links lead to.
func (o CachesOptions) checkPlace(dir string) error {
	resolved, err := filepath.EvalSymlinks(dir)
	if err != nil {
		return fmt.Errorf("cannot be resolved: %w", err)
	}
	home, err := filepath.EvalSymlinks(o.Home)
	if err != nil {
		return fmt.Errorf("cannot be compared with the home folder: %w", err)
	}
	for _, path := range []string{dir, resolved} {
		if path == "/" {
			return errors.New("is the root folder")
		}
		if path == o.Home || path == home {
			return errors.New("is the home folder")
		}
		for at := path; at != filepath.Dir(at); at = filepath.Dir(at) {
			// Git also follows a link named .git.
			if link, err := os.Lstat(filepath.Join(at, ".git")); workTreeRoot(at) || err == nil && link.Mode()&fs.ModeSymlink != 0 {
				return fmt.Errorf("is in the Git worktree at %s", at)
			}
		}
	}
	return nil
}

func deviceOf(info fs.FileInfo) uint64 {
	if st, ok := info.Sys().(*syscall.Stat_t); ok {
		return uint64(st.Dev)
	}
	return 0
}
