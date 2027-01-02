package clean

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"syscall"
)

// CacheSize is how much room one tool's cache takes.
type CacheSize struct {
	Name  string `json:"name"`
	Bytes int64  `json:"bytes"`
	// Unreadable says that some of it could not be read, so it is larger.
	Unreadable bool `json:"unreadable,omitempty"`
}

// cachePlaces are the defaults on Linux, relative to the home folder. Go's own
// build cache is not here, because go env -w can move it.
var cachePlaces = []struct {
	name   string
	places []string
}{
	{"go-modules", []string{"go/pkg/mod"}},
	{"npm", []string{".npm/_cacache"}},
	{"pnpm", []string{".local/share/pnpm/store"}},
	{"yarn1", []string{".cache/yarn/v6"}},
	{"yarn", []string{".yarn/berry/cache"}},
	{"bun", []string{".bun/install/cache"}},
	{"uv", []string{".cache/uv"}},
	{"pip", []string{".cache/pip"}},
	{"poetry", []string{".cache/pypoetry"}},
	{"cargo", []string{".cargo/registry", ".cargo/git"}},
	{"gradle", []string{".gradle/caches"}},
	{"maven", []string{".m2/repository"}},
	{"nuget", []string{".nuget/packages"}},
	{"composer", []string{".cache/composer", ".composer/cache"}},
	{"ccache", []string{".cache/ccache", ".ccache"}},
	{"sccache", []string{".cache/sccache"}},
	{"swift", []string{".cache/org.swift.swiftpm"}},
	{"ruby", []string{".local/share/gem", ".gem"}},
}

// measureCaches returns the size of each cache that is there. It changes
// nothing and follows no link.
func (o CachesOptions) measureCaches(ctx context.Context) ([]CacheSize, error) {
	sizes := []CacheSize{} // print [] rather than null
	add := func(name string, places ...string) {
		m := measure{ctx: ctx, seen: map[fileIdent]bool{}}
		for _, place := range places {
			m.folder(place)
		}
		if m.found {
			sizes = append(sizes, CacheSize{Name: name, Bytes: m.bytes, Unreadable: m.unreadable})
		}
	}
	if dir, ok := o.goCacheToMeasure(); ok {
		add("go", dir)
	}
	for _, c := range cachePlaces {
		var places []string
		for _, place := range c.places {
			places = append(places, filepath.Join(o.Home, place))
		}
		add(c.name, places...)
	}
	if err := ctx.Err(); err != nil {
		return sizes, fmt.Errorf("measuring the caches: %w", err)
	}
	return sizes, nil
}

// goCacheToMeasure is the place of Go's build cache, also when cleaning refuses
// it, but never a folder of another user or one that holds the home folder.
func (o CachesOptions) goCacheToMeasure() (string, bool) {
	dir, err := goCachePath(o.Home)
	if err != nil || !filepath.IsAbs(dir) {
		return "", false
	}
	dir = filepath.Clean(dir)
	info, err := os.Lstat(dir)
	if err != nil || o.Owner(dir, info) != o.UID {
		return "", false
	}
	resolved, err := filepath.EvalSymlinks(dir)
	if err != nil {
		return "", false
	}
	home, err := filepath.EvalSymlinks(o.Home)
	return dir, err == nil && !within(home, resolved)
}

// measure adds up the space of one cache. A file with two names counts once.
type measure struct {
	ctx        context.Context
	seen       map[fileIdent]bool
	bytes      int64
	found      bool
	unreadable bool
}

func (m *measure) folder(top string) {
	info, err := os.Lstat(top)
	if errors.Is(err, fs.ErrNotExist) || err == nil && !info.IsDir() {
		return
	}
	m.found = true
	if err != nil {
		m.unreadable = true
		return
	}
	_ = filepath.WalkDir(top, func(_ string, d fs.DirEntry, err error) error {
		if m.ctx.Err() != nil {
			return fs.SkipAll
		}
		var info fs.FileInfo
		if err == nil {
			info, err = d.Info()
		}
		switch {
		case errors.Is(err, fs.ErrNotExist): // gone since the listing
		case err != nil:
			m.unreadable = true
		default:
			m.add(info)
		}
		return nil
	})
}

func (m *measure) add(info fs.FileInfo) {
	if st, ok := info.Sys().(*syscall.Stat_t); ok && st.Nlink > 1 && !info.IsDir() {
		id := identOf(info, 0)
		if m.seen[id] {
			return
		}
		m.seen[id] = true
	}
	m.bytes += diskSize(info)
}
