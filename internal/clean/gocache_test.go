package clean

import (
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/michielvha/vh-adlc/internal/report"
)

const (
	tooOld = 25*time.Hour + time.Minute
	young  = 25*time.Hour - time.Minute
)

// goCacheCase is a made-up cache and what a run must leave of it.
type goCacheCase struct {
	*cacheHome
	goes, stays []string
}

func newGoCacheCase(t *testing.T) *goCacheCase {
	h := newCacheHome(t)
	h.write(goCacheRel+"/trim.txt", "1", 1000*time.Hour)
	return &goCacheCase{cacheHome: h}
}

func (c *goCacheCase) path(rel string) string { return filepath.Join(c.home, goCacheRel, rel) }

func (c *goCacheCase) file(rel, content string, age time.Duration) string {
	return c.write(filepath.Join(goCacheRel, rel), content, age)
}

// program adds an output that is a folder with the given files.
func (c *goCacheCase) program(rel string, folder time.Duration, files map[string]time.Duration) string {
	c.t.Helper()
	if err := os.MkdirAll(c.path(rel), 0o755); err != nil {
		c.t.Fatal(err)
	}
	for name, age := range files {
		c.file(rel+"/"+name, "program", age)
	}
	c.age(filepath.Join(goCacheRel, rel), folder)
	return c.path(rel)
}

func (c *goCacheCase) link(rel, target string) string {
	c.t.Helper()
	if err := os.MkdirAll(filepath.Dir(c.path(rel)), 0o755); err != nil {
		c.t.Fatal(err)
	}
	if err := os.Symlink(target, c.path(rel)); err != nil {
		c.t.Fatal(err)
	}
	return c.path(rel)
}

func (c *goCacheCase) check(t *testing.T, want report.Result) CachesData {
	t.Helper()
	o := c.options()
	o.DryRun = true
	before := snapshot(t, c.home)
	dryRep, dry := runCaches(t, o)
	if snapshot(t, c.home) != before {
		t.Fatal("a dry run changed something")
	}
	rep, data := runCaches(t, c.options())
	if rep.Result != want || dryRep.Result != report.Answered {
		t.Fatalf("got %+v and %+v", dryRep, rep)
	}
	if dry.Entries != data.Entries || dry.FreedBytes != data.FreedBytes || data.Entries != len(c.goes) {
		t.Errorf("dry run %d entries, %d bytes; run %d entries, %d bytes; want %d entries", dry.Entries, dry.FreedBytes, data.Entries, data.FreedBytes, len(c.goes))
	}
	for _, p := range c.goes {
		if exists(p) {
			t.Errorf("%s is still there", p)
		}
	}
	for _, p := range c.stays {
		if !exists(p) {
			t.Errorf("%s is gone", p)
		}
	}
	return data
}

// out and idx are names of an output and of a file that names one.
func out(sub string, n int) string { return sub + "/" + goID(sub, n) + "-d" }
func idx(sub string, n int) string { return sub + "/" + goID(sub, n) + "-a" }

// TestGoCacheEntries is AC-13: which entries go, by age and form.
func TestGoCacheEntries(t *testing.T) {
	c := newGoCacheCase(t)
	named := func(n int, age time.Duration, output string) string {
		return c.file(idx("aa", n), index(goID("aa", n), output), age)
	}
	c.goes = []string{
		c.file(out("00", 1), "x", tooOld),
		named(1, tooOld, goID("00", 1)),
		c.program(out("ff", 2), tooOld, map[string]time.Duration{"tool": tooOld}),
	}
	c.stays = []string{
		c.file(out("00", 3), "x", young),
		named(3, young, goID("00", 3)),
		// An old output that a new file names, in a file and in a folder.
		named(4, young, goID("00", 4)), c.file(out("00", 4), "x", 300*time.Hour),
		named(5, 0, goID("ff", 5)), c.program(out("ff", 5), tooOld, map[string]time.Duration{"tool": tooOld}),
		// Go renews the time of the folder or of the file in it.
		c.program(out("ff", 6), tooOld, map[string]time.Duration{"tool": young}),
		c.program(out("ff", 7), young, map[string]time.Duration{"tool": tooOld}),
		// Other forms.
		c.program(out("ff", 8), tooOld, map[string]time.Duration{"one": tooOld, "two": tooOld}),
		c.program(out("ff", 9), tooOld, map[string]time.Duration{"deep/file": tooOld}),
		c.program(out("ff", 10), tooOld, nil),
		c.file("trim.txt", "1", 1000*time.Hour),
		c.file("README", "x", tooOld), c.file("testexpire.txt", "1", tooOld),
		c.file("fuzz/example/FuzzX/"+goID("00", 11), "x", tooOld),
		c.file("fuzz/00/"+goID("00", 11)+"-d", "x", tooOld),
		c.file("00/"+strings.ToUpper(goID("ab", 12))+"-d", "x", tooOld),
		c.file("00/"+goID("ab", 16)+"-d", "x", tooOld), // belongs in ab
		c.file("00/"+goID("00", 13)+"-x", "x", tooOld), c.file("00/"+goID("00", 13), "x", tooOld),
		c.file("00/"+goID("00", 13)+"0-d", "x", tooOld), c.file("00/short-d", "x", tooOld),
		c.file(goID("00", 14)+"-d", "x", tooOld), // not in a subfolder
		c.file("1/"+goID("1", 15)+"-d", "x", tooOld),
	}
	data := c.check(t, report.Pass)
	if data.OutputsKept != "" {
		t.Errorf("outputs were kept: %s", data.OutputsKept)
	}
	if data.FreedBytes <= 0 {
		t.Error("no bytes were counted")
	}
}

// TestGoCacheKeepsWhatIsNotPlain is the part of AC-13 about links, other file
// systems and other users, for a subfolder, an entry and the file in a program.
// Nobody can age those, so they stay with everything in them.
func TestGoCacheKeepsWhatIsNotPlain(t *testing.T) {
	c := newGoCacheCase(t)
	elsewhere := c.write("elsewhere/"+goID("00", 1)+"-d", "x", tooOld)
	linkedProgram := c.program(out("cc", 2), tooOld, nil)
	c.link(out("cc", 2)+"/tool", elsewhere)
	c.age(filepath.Join(goCacheRel, out("cc", 2)), tooOld)
	foreignEntry, mountedEntry := c.file(out("cc", 3), "x", tooOld), c.file(out("cc", 4), "x", tooOld)
	foreignInner := c.program(out("cc", 5), tooOld, map[string]time.Duration{"tool": tooOld})
	mountedInner := c.program(out("cc", 6), tooOld, map[string]time.Duration{"tool": tooOld})
	foreignIndex := c.file(idx("cc", 7), index(goID("cc", 7), goID("cc", 8)), tooOld)
	inForeign, inMounted := c.file(out("dd", 1), "x", tooOld), c.file(out("ee", 1), "x", tooOld)
	for _, p := range []string{foreignEntry, foreignInner + "/tool", foreignIndex, c.path("dd")} {
		c.foreign[p] = true
	}
	for _, p := range []string{mountedEntry, mountedInner + "/tool", c.path("ee")} {
		c.mounted[p] = true
	}
	c.stays = []string{
		elsewhere, c.link(out("cc", 1), elsewhere), linkedProgram, foreignEntry, mountedEntry, foreignInner, foreignInner + "/tool",
		mountedInner, mountedInner + "/tool", inForeign, inMounted,
		// A file that stays still names its output, whoever owns it.
		foreignIndex, c.file(out("cc", 8), "x", tooOld),
	}
	c.goes = []string{c.file(out("cc", 9), "x", tooOld)}
	c.check(t, report.Pass)
}

// TestGoCacheKeepsOutputsItCannotJudge: when a file that stays cannot say which
// output it names, every output stays and only old -a files go.
func TestGoCacheKeepsOutputsItCannotJudge(t *testing.T) {
	good := index(goID("aa", 1), goID("00", 1))
	cases := map[string]func(c *goCacheCase) string{
		"empty":           func(c *goCacheCase) string { return c.file(idx("aa", 1), "", young) },
		"too short":       func(c *goCacheCase) string { return c.file(idx("aa", 1), good[:174], young) },
		"too long":        func(c *goCacheCase) string { return c.file(idx("aa", 1), good+"\n", young) },
		"another version": func(c *goCacheCase) string { return c.file(idx("aa", 1), "v2"+good[2:], young) },
		"another entry's": func(c *goCacheCase) string { return c.file(idx("aa", 1), index(goID("aa", 2), goID("00", 1)), young) },
		"an output in capitals": func(c *goCacheCase) string {
			return c.file(idx("aa", 1), index(goID("aa", 1), strings.ToUpper(goID("ab", 1))), young)
		},
		"no size": func(c *goCacheCase) string {
			return c.file(idx("aa", 1), strings.Replace(good, " 5 ", " x ", 1), young)
		},
		"a folder": func(c *goCacheCase) string {
			return c.program(idx("aa", 1), tooOld, map[string]time.Duration{"x": tooOld})
		},
		"a link": func(c *goCacheCase) string { return c.link(idx("aa", 1), c.write("elsewhere", good, tooOld)) },
		"in a subfolder by a link": func(c *goCacheCase) string {
			p := c.write("elsewhere/"+goID("bb", 1)+"-a", good, tooOld)
			c.link("bb", filepath.Dir(p))
			return p
		},
		"without permission to read": func(c *goCacheCase) string {
			p := c.file(idx("aa", 1), good, young)
			if err := os.Chmod(p, 0); err != nil {
				c.t.Fatal(err)
			}
			return p
		},
	}
	for name, odd := range cases {
		t.Run(name, func(t *testing.T) {
			if name == "without permission to read" && os.Geteuid() == 0 {
				t.Fatal("root can read every file: run the tests as a user")
			}
			c := newGoCacheCase(t)
			c.stays = []string{odd(c), c.file(out("00", 9), "x", 1000*time.Hour)}
			c.goes = []string{c.file(idx("cc", 9), index(goID("cc", 9), goID("00", 9)), tooOld)}
			if data := c.check(t, report.Pass); data.OutputsKept == "" {
				t.Error("the report does not say why the outputs stayed")
			}
		})
	}
}

// TestGoCacheOrder: each output goes before each file that names one, and an
// entry that a build renewed after the reading stays.
func TestGoCacheOrder(t *testing.T) {
	c := newGoCacheCase(t)
	for n := range 3 {
		c.file(idx("00", n), index(goID("00", n), goID("ff", n)), tooOld)
		c.file(out("ff", n), "x", tooOld)
	}
	renewed := []string{c.file(out("ee", 1), "x", tooOld), c.file(idx("ee", 2), index(goID("ee", 2), goID("ff", 1)), tooOld)}
	program := c.program(out("ee", 3), tooOld, map[string]time.Duration{"tool": tooOld})
	o := c.options()
	o.afterRead = func() {
		c.age(filepath.Join(goCacheRel, out("ee", 1)), 0)
		c.age(filepath.Join(goCacheRel, idx("ee", 2)), 0)
		c.age(filepath.Join(goCacheRel, out("ee", 3), "tool"), 0)
	}
	var order []string
	o.removed = func(rel string) { order = append(order, rel) }
	rep, data := runCaches(t, o)
	if rep.Result != report.Pass || data.Entries != 6 {
		t.Fatalf("got %+v", rep)
	}
	for _, p := range append(renewed, program, program+"/tool") {
		if !exists(p) {
			t.Errorf("%s was renewed and is gone", p)
		}
	}
	firstIndex := slices.IndexFunc(order, func(rel string) bool { return strings.HasSuffix(rel, "-a") })
	if len(order) != 6 || firstIndex != 3 || slices.ContainsFunc(order[firstIndex:], func(rel string) bool { return strings.HasSuffix(rel, "-d") }) {
		t.Errorf("removed in the order %q", order)
	}
}

// TestGoCacheRemovalFailure: one entry that cannot go fails the run, and the
// others still go.
func TestGoCacheRemovalFailure(t *testing.T) {
	if os.Geteuid() == 0 {
		t.Fatal("root can remove every file: run the tests as a user")
	}
	c := newGoCacheCase(t)
	c.stays = []string{c.file(out("00", 1), "x", tooOld)}
	c.goes = []string{c.file(out("ff", 1), "x", tooOld)}
	if err := os.Chmod(c.path("00"), 0o500); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = os.Chmod(c.path("00"), 0o700) })
	rep, data := runCaches(t, c.options())
	if rep.Result != report.Fail || !slices.Equal(codes(rep), []string{report.CodeRemovalFailed}) || data.Entries != 1 || data.FreedBytes == 0 {
		t.Fatalf("got %+v", rep)
	}
	if !exists(c.stays[0]) || exists(c.goes[0]) {
		t.Error("the wrong entry went")
	}
}
