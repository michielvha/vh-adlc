package clean

import (
	"context"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"time"

	"github.com/michielvha/vh-adlc/internal/report"
)

// goCacheImprecision is how late Go may renew the time of an entry it used.
const goCacheImprecision = time.Hour

// maxRemovalFindings bounds the report of a run in which many entries cannot go.
const maxRemovalFindings = 10

var (
	// goEntryName is what Go names an entry: -a names an output, -d is one.
	goEntryName = regexp.MustCompile(`^([0-9a-f]{64})-([ad])$`)
	// goIndex is the whole content of an -a file, as putIndexEntry in Go's
	// src/cmd/go/internal/cache/cache.go writes it: 175 bytes.
	goIndex = regexp.MustCompile(`^v1 ([0-9a-f]{64}) ([0-9a-f]{64}) ([ ]*[0-9]+) ([ ]*[0-9]+)\n$`)
)

const goIndexSize = 175

// outputID is the name of an output without its ending.
type outputID [32]byte

func parseOutputID(s string) outputID {
	var id outputID
	_, _ = hex.Decode(id[:], []byte(s)) // the callers matched 64 hex digits
	return id
}

// goCache is a Go build cache whose folder was checked. Everything in it is read
// and removed through root, so no name can lead out of it.
type goCache struct {
	o      CachesOptions
	root   *os.Root
	dir    string
	device uint64
	cutoff time.Time

	named map[outputID]bool // the outputs that a file which stays names
	kept  string            // why no output may go, if so
}

// goEntry is one entry of the form Go writes.
type goEntry struct {
	rel    string // subfolder/name
	inner  string // the file in an output that is a folder
	newest time.Time
	bytes  int64
}

// clean removes old outputs that nothing names, and then old files that name
// one. In that order a build that finds such a file without its output counts it
// as not in the cache. The other way around, a build could store an output that
// is there already, which does not renew its time, just before it goes.
func (g *goCache) clean(ctx context.Context, age time.Duration, data *CachesData) ([]report.Finding, error) {
	g.cutoff = g.o.Now().Add(-age - goCacheImprecision)
	g.named = map[outputID]bool{}
	indexes, outputs, err := g.read(ctx)
	if err != nil {
		return nil, err
	}
	if g.o.afterRead != nil {
		g.o.afterRead()
	}
	data.OutputsKept = g.kept

	var failed []report.Finding
	failures := 0
	for _, rel := range append(g.unnamed(outputs), indexes...) {
		if err := ctx.Err(); err != nil {
			return failed, fmt.Errorf("cleaning the Go build cache: %w", err)
		}
		// Looked at again right before it goes: a build may have used it since.
		e, ok := g.look(rel)
		if !ok || !e.newest.Before(g.cutoff) {
			continue
		}
		if !g.o.DryRun {
			if err := g.remove(e); errors.Is(err, fs.ErrNotExist) {
				continue // Go trimmed it meanwhile
			} else if err != nil {
				if failures++; failures <= maxRemovalFindings {
					failed = append(failed, report.Finding{Code: report.CodeRemovalFailed, Message: fmt.Sprintf("removing %s: %v", filepath.Join(g.dir, rel), err)})
				}
				continue
			}
			if g.o.removed != nil {
				g.o.removed(rel)
			}
		}
		data.Entries++
		data.FreedBytes += e.bytes
	}
	if more := failures - maxRemovalFindings; more > 0 {
		failed = append(failed, report.Finding{Code: report.CodeRemovalFailed, Message: fmt.Sprintf("removing %d more entries failed", more)})
	}
	return failed, nil
}

// unnamed returns the old outputs that may go.
func (g *goCache) unnamed(outputs []string) []string {
	var out []string
	if g.kept != "" {
		return out
	}
	for _, rel := range outputs {
		if !g.named[parseOutputID(path.Base(rel)[:64])] {
			out = append(out, rel)
		}
	}
	return out
}

// read lists the old entries of both kinds and reads every -a file that stays.
func (g *goCache) read(ctx context.Context) (indexes, outputs []string, err error) {
	for i := range 256 {
		if err := ctx.Err(); err != nil {
			return nil, nil, fmt.Errorf("reading the Go build cache: %w", err)
		}
		sub := fmt.Sprintf("%02x", i)
		names, mine, ok := g.list(sub)
		if !ok {
			// It may hold files that name an output elsewhere.
			g.keep(sub)
			continue
		}
		for _, name := range names {
			m := goEntryName.FindStringSubmatch(name)
			if m == nil || name[:2] != sub {
				continue
			}
			rel := sub + "/" + name
			e, plain := g.look(rel)
			old := mine && plain && e.newest.Before(g.cutoff)
			switch {
			case m[2] == "d" && old:
				outputs = append(outputs, rel)
			case m[2] == "a" && old:
				indexes = append(indexes, rel)
			case m[2] == "a":
				g.readIndex(rel, m[1])
			}
		}
	}
	return indexes, outputs, nil
}

func (g *goCache) keep(rel string) {
	if g.kept == "" {
		g.kept = rel
	}
}

// list names what a subfolder holds and says whether its entries may go. A
// subfolder that is not there, or is no folder, holds nothing. It is not ok when
// the subfolder is a link or cannot be read.
func (g *goCache) list(sub string) (names []string, mine, ok bool) {
	info, err := g.root.Lstat(sub)
	if errors.Is(err, fs.ErrNotExist) || err == nil && !info.IsDir() && info.Mode()&fs.ModeSymlink == 0 {
		return nil, false, true
	}
	if err != nil || !info.IsDir() {
		return nil, false, false
	}
	d, err := g.root.Open(sub)
	if err != nil {
		return nil, false, false
	}
	defer func() { _ = d.Close() }()
	if opened, err := d.Stat(); err != nil || !os.SameFile(info, opened) {
		return nil, false, false
	}
	names, err = d.Readdirnames(-1)
	return names, g.mine(sub, info), err == nil
}

// mine reports a path of this user on the cache's own file system.
func (g *goCache) mine(rel string, info fs.FileInfo) bool {
	full := filepath.Join(g.dir, rel)
	return g.o.Owner(full, info) == g.o.UID && g.o.Device(full, info) == g.device
}

// look reads an entry, and is not ok unless it has a form that Go writes: a file
// or, for an output, also a folder that holds one file. Its age is then that of
// the newest of the two, because Go renews either.
func (g *goCache) look(rel string) (goEntry, bool) {
	info, err := g.root.Lstat(rel)
	if err != nil || !g.mine(rel, info) {
		return goEntry{}, false
	}
	e := goEntry{rel: rel, newest: info.ModTime(), bytes: diskSize(info)}
	if info.Mode().IsRegular() {
		return e, true
	}
	if !info.IsDir() || rel[len(rel)-1] != 'd' {
		return goEntry{}, false
	}
	d, err := g.root.Open(rel)
	if err != nil {
		return goEntry{}, false
	}
	names, err := d.Readdirnames(-1)
	_ = d.Close()
	if err != nil || len(names) != 1 {
		return goEntry{}, false
	}
	e.inner = rel + "/" + names[0]
	file, err := g.root.Lstat(e.inner)
	if err != nil || !file.Mode().IsRegular() || !g.mine(e.inner, file) {
		return goEntry{}, false
	}
	if file.ModTime().After(e.newest) {
		e.newest = file.ModTime()
	}
	e.bytes += diskSize(file)
	return e, true
}

// readIndex notes the output that an -a file names. When that cannot be read, no
// output may go.
func (g *goCache) readIndex(rel, id string) {
	info, err := g.root.Lstat(rel)
	if errors.Is(err, fs.ErrNotExist) {
		return // Go trimmed it meanwhile
	}
	if err != nil || !info.Mode().IsRegular() || info.Size() != goIndexSize {
		g.keep(rel)
		return
	}
	f, err := g.root.Open(rel)
	if err != nil {
		g.keep(rel)
		return
	}
	defer func() { _ = f.Close() }()
	b, err := io.ReadAll(io.LimitReader(f, goIndexSize+1))
	m := goIndex.FindSubmatch(b)
	if err != nil || len(b) != goIndexSize || m == nil || string(m[1]) != id {
		g.keep(rel)
		return
	}
	g.named[parseOutputID(string(m[2]))] = true
}

// remove takes one file, or a program's file and then its folder. A folder that
// got another file meanwhile stays.
func (g *goCache) remove(e goEntry) error {
	if e.inner != "" {
		if err := g.root.Remove(e.inner); err != nil {
			return err
		}
	}
	return g.root.Remove(e.rel)
}
