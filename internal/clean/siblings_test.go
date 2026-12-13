package clean

import (
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/michielvha/vh-adlc/internal/gitcmd"
	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/testrepo"
)

// gitIn runs git in dir with a fixture HOME and fails the test on an error.
func gitIn(t *testing.T, home, dir string, args ...string) {
	t.Helper()
	cmd := exec.Command("git", args...)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), testrepo.Env(home)...)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git %s: %v\n%s", strings.Join(args, " "), err, out)
	}
}

// initRepo makes a repository with one committed file at dir, with any extra
// init arguments, and returns dir.
func initRepo(t *testing.T, home, dir string, initArgs ...string) string {
	t.Helper()
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	gitIn(t, home, dir, append([]string{"init", "-q", "-b", "main"}, initArgs...)...)
	if err := os.WriteFile(filepath.Join(dir, "README.md"), []byte("fixture\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	gitIn(t, home, dir, "add", "README.md")
	gitIn(t, home, dir, "-c", "user.name=f", "-c", "user.email=f@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "fixture")
	return dir
}

// TestSiblingDirectory covers where siblings are (AC-06): the main checkout's
// parent, from the main checkout, a linked worktree or a separate Git
// directory, and no sibling directory for a bare repository, a repository
// directly in the scanned /tmp or one inside the temp base.
func TestSiblingDirectory(t *testing.T) {
	home := t.TempDir()
	outer := t.TempDir()
	tmp := filepath.Join(outer, "tmp")
	base := filepath.Join(tmp, "vh-adlc-1000")
	parent := filepath.Join(outer, "code")

	main := initRepo(t, home, filepath.Join(parent, "example"))
	linked := filepath.Join(outer, "elsewhere", "example-wt")
	gitIn(t, home, main, "worktree", "add", "-q", linked)
	if err := os.MkdirAll(filepath.Join(outer, "git-data"), 0o755); err != nil {
		t.Fatal(err)
	}
	separate := initRepo(t, home, filepath.Join(parent, "separate"), "--separate-git-dir", filepath.Join(outer, "git-data", ".git"))
	separateLinked := filepath.Join(outer, "elsewhere", "separate-wt")
	gitIn(t, home, separate, "worktree", "add", "-q", separateLinked)
	// A checkout holding only its .git still counts; a separate Git folder holding another file does not
	// pass for a checkout.
	gitOnly := filepath.Join(parent, "git-only")
	if err := os.MkdirAll(gitOnly, 0o755); err != nil {
		t.Fatal(err)
	}
	gitIn(t, home, gitOnly, "init", "-q", "-b", "main")
	if err := os.WriteFile(filepath.Join(outer, "git-data", "notes.txt"), []byte("x\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	bare := filepath.Join(parent, "bare.git")
	if err := os.MkdirAll(bare, 0o755); err != nil {
		t.Fatal(err)
	}
	gitIn(t, home, bare, "init", "-q", "--bare")
	inTmp := initRepo(t, home, filepath.Join(tmp, "example"))
	inBase := initRepo(t, home, filepath.Join(base, "example", "checkout"))

	cases := []struct {
		name, repo, dir string
		unavailable     string
	}{
		{"main checkout", main, parent, ""},
		{"linked worktree", linked, parent, ""},
		{"separate Git directory", separate, parent, ""},
		{"bare repository", bare, "", "bare"},
		{"linked worktree of a separate Git directory", separateLinked, "", "cannot be located"},
		{"checkout holding only .git", gitOnly, parent, ""},
		{"repository directly in /tmp", inTmp, "", "/tmp"},
		{"repository inside the temp base", inBase, "", "temp base"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			g := gitcmd.Git{Dir: tc.repo, Env: testrepo.Env(home)}
			got, reason, err := siblingDirectory(t.Context(), g, tmp, base)
			if err != nil {
				t.Fatal(err)
			}
			if tc.unavailable != "" {
				if got.Dir != "" || !strings.Contains(reason, tc.unavailable) {
					t.Fatalf("got %+v, reason %q; want no sibling directory, the reason naming %q", got, reason, tc.unavailable)
				}
				return
			}
			if reason != "" || !samePath(got.Dir, tc.dir) {
				t.Fatalf("got %+v, reason %q; want %s", got, reason, tc.dir)
			}
			if tc.name == "linked worktree" && !containsPath(got.Worktrees, linked) {
				t.Fatalf("worktrees %q do not name %s", got.Worktrees, linked)
			}
		})
	}
}

func samePath(a, b string) bool {
	ra, errA := filepath.EvalSymlinks(a)
	rb, errB := filepath.EvalSymlinks(b)
	return errA == nil && errB == nil && ra == rb
}

func containsPath(paths []string, p string) bool {
	for _, q := range paths {
		if samePath(q, p) {
			return true
		}
	}
	return false
}

const siblingManifest = `schema_version: 1
project: example
siblings:
  - {glob: "example-maintenance-*", max_age: 72h}
  - {glob: ".example-review-archive", max_age: 336h, entries: true}
`

// siblingFixture is a clean fixture whose repository's parent holds
// siblings, aged against the fake host's clock.
type siblingFixture struct {
	*cleanFixture
	parent string
}

func newSiblingFixture(t *testing.T) *siblingFixture {
	t.Helper()
	c := newCleanFixture(t, siblingManifest)
	return &siblingFixture{cleanFixture: c, parent: filepath.Dir(c.repo.Dir)}
}

// sibling creates a directory in the parent holding one aged file.
func (f *siblingFixture) sibling(rel string, age time.Duration) string {
	f.t.Helper()
	dir := filepath.Join(f.parent, rel)
	f.host.write(filepath.Join(dir, "data"), strings.Repeat("x", 5000), age)
	f.host.age(dir, age)
	return dir
}

func (f *siblingFixture) run(dry, flag bool) (*report.Report, Data) {
	f.t.Helper()
	o := f.options()
	o.DryRun, o.Siblings = dry, flag
	return runClean(f.t, o)
}

func itemNamed(items []Item, name string) (Item, bool) {
	for _, it := range items {
		if it.Name == name {
			return it, true
		}
	}
	return Item{}, false
}

func exists(path string) bool {
	_, err := os.Lstat(path)
	return err == nil
}

// TestSiblingsFlag covers AC-02: an abandoned sibling waits under needs_flag
// without --siblings, is planned and removed with it, and a plain run leaves it.
func TestSiblingsFlag(t *testing.T) {
	f := newSiblingFixture(t)
	old := f.sibling("example-maintenance-20261020.Ab12", 100*time.Hour)
	young := f.sibling("example-maintenance-20261103.Cd34", time.Hour)
	other := f.sibling("unrelated-folder", 1000*time.Hour)

	rep, data := f.run(true, false)
	if rep.Result != report.Answered {
		t.Fatalf("dry run: %+v", rep)
	}
	waiting, ok := itemNamed(data.NeedsFlag, old)
	if !ok || waiting.Reason != ReasonNeedsSiblings || waiting.Kind != KindSibling {
		t.Fatalf("needs_flag %+v does not hold %s for --siblings", data.NeedsFlag, old)
	}
	if _, ok := itemNamed(data.Removed, old); ok || data.FreedBytes != 0 {
		t.Fatalf("a plain dry run plans the sibling: %+v, %d bytes", data.Removed, data.FreedBytes)
	}
	if kept, ok := itemNamed(data.Kept, young); !ok || kept.Reason != ReasonYounger {
		t.Fatalf("kept %+v does not keep %s as younger", data.Kept, young)
	}

	_, data = f.run(true, true)
	planned, ok := itemNamed(data.Removed, old)
	if !ok || planned.Bytes <= 0 || data.FreedBytes < planned.Bytes {
		t.Fatalf("--siblings dry run: removed %+v, %d bytes", data.Removed, data.FreedBytes)
	}
	if !exists(old) {
		t.Fatal("a dry run removed the sibling")
	}

	rep, _ = f.run(false, false)
	if rep.Result != report.Pass || !exists(old) {
		t.Fatalf("a plain run: %+v, sibling still there %v", rep, exists(old))
	}

	rep, data = f.run(false, true)
	if rep.Result != report.Pass || exists(old) {
		t.Fatalf("--siblings run: %+v, sibling still there %v", rep, exists(old))
	}
	if _, ok := itemNamed(data.Removed, old); !ok {
		t.Fatalf("removed %+v does not name %s", data.Removed, old)
	}
	for _, kept := range []string{young, other, f.repo.Dir} {
		if !exists(kept) {
			t.Fatalf("%s was removed", kept)
		}
	}
}

// TestSiblingsEntries covers AC-03: an archive keeps its folder and its
// younger entries, and a mount or a process at the archive keeps them all.
func TestSiblingsEntries(t *testing.T) {
	f := newSiblingFixture(t)
	archive := filepath.Join(f.parent, ".example-review-archive")
	oldEntry := f.sibling(".example-review-archive/review-20261001", 400*time.Hour)
	youngEntry := f.sibling(".example-review-archive/review-20261102", 24*time.Hour)
	f.host.age(archive, 400*time.Hour)

	f.host.write(f.host.mountinfo, "22 1 0:21 / / rw - ext4 /dev/sda3 rw\n40 22 0:40 / "+archive+" rw - tmpfs tmpfs rw\n", 0)
	_, data := f.run(true, true)
	for _, entry := range []string{oldEntry, youngEntry} {
		if kept, ok := itemNamed(data.Kept, entry); !ok || kept.Reason != ReasonMountPoint {
			t.Fatalf("with the archive mounted, kept %+v does not keep %s as a mount point", data.Kept, entry)
		}
	}
	f.host.write(f.host.mountinfo, "22 1 0:21 / / rw - ext4 /dev/sda3 rw\n", 0)

	proc := f.host.process("4242", map[string]string{"cwd": archive}, "")
	_, data = f.run(true, true)
	if kept, ok := itemNamed(data.Kept, oldEntry); !ok || kept.Reason != ReasonInUse {
		t.Fatalf("with a process in the archive, kept %+v does not keep %s as in use", data.Kept, oldEntry)
	}
	if err := os.RemoveAll(proc); err != nil {
		t.Fatal(err)
	}

	rep, data := f.run(false, true)
	if rep.Result != report.Pass || exists(oldEntry) || !exists(youngEntry) || !exists(archive) {
		t.Fatalf("run %+v: old entry gone %v, young entry kept %v, archive kept %v", rep, !exists(oldEntry), exists(youngEntry), exists(archive))
	}
	if removed, ok := itemNamed(data.Removed, oldEntry); !ok || removed.Kind != KindSiblingEntry {
		t.Fatalf("removed %+v does not name %s as a sibling entry", data.Removed, oldEntry)
	}
}

// TestSiblingsKeep covers AC-04: each protected candidate is kept with its
// reason, and nothing outside the removed candidates changes.
func TestSiblingsKeep(t *testing.T) {
	f := newSiblingFixture(t)
	nested := f.sibling("example-maintenance-clone", 100*time.Hour)
	if err := os.MkdirAll(filepath.Join(nested, ".git"), 0o755); err != nil {
		t.Fatal(err)
	}
	bare := f.sibling("example-maintenance-bare.git", 100*time.Hour)
	for _, d := range []string{"objects", "refs"} {
		if err := os.MkdirAll(filepath.Join(bare, d), 0o755); err != nil {
			t.Fatal(err)
		}
	}
	f.host.write(filepath.Join(bare, "HEAD"), "ref: refs/heads/main\n", 100*time.Hour)
	worktree := filepath.Join(f.parent, "example-maintenance-wt")
	f.repo.Git("worktree", "add", "-q", worktree)
	target := f.sibling("example-target-folder", 100*time.Hour)
	link := filepath.Join(f.parent, "example-maintenance-link")
	if err := os.Symlink(target, link); err != nil {
		t.Fatal(err)
	}
	held := f.sibling("example-maintenance-held", 100*time.Hour)
	f.host.process("4243", map[string]string{"cwd": filepath.Join(held, "data")}, "")
	young := f.sibling("example-maintenance-young", time.Hour)
	for _, p := range []string{nested, bare, worktree, held, young} {
		f.host.age(p, 100*time.Hour)
	}
	f.host.age(young, time.Hour)
	gone := f.sibling("example-maintenance-gone", 100*time.Hour)

	before := snapshot(t, f.parent)
	rep, data := f.run(false, true)
	if rep.Result != report.Pass {
		t.Fatalf("run: %+v", rep)
	}
	want := map[string]string{
		nested: ReasonGitRepository, bare: ReasonGitRepository, worktree: ReasonWorktree,
		link: ReasonSymlink, held: ReasonInUse, young: ReasonYounger,
	}
	for path, reason := range want {
		if kept, ok := itemNamed(data.Kept, path); !ok || kept.Reason != reason {
			t.Errorf("%s: kept %+v, want reason %s", filepath.Base(path), kept, reason)
		}
	}
	if exists(gone) {
		t.Fatal("the abandoned sibling stayed")
	}
	after := snapshot(t, f.parent)
	var lost []string
	for line := range strings.SplitSeq(before, "\n") {
		// The parent's own line changes when an entry in it goes.
		if line != "" && !strings.HasPrefix(line, ". ") && !strings.Contains(after, line) && !strings.HasPrefix(line, "example-maintenance-gone") {
			lost = append(lost, line)
		}
	}
	if len(lost) > 0 {
		t.Fatalf("paths outside the removed candidate changed:\n%s", strings.Join(lost, "\n"))
	}

	// The repository itself: a candidate that is or holds the main checkout.
	use, err := scanUsage(f.host.files())
	if err != nil {
		t.Fatal(err)
	}
	holder := f.sibling("example-maintenance-holder", 100*time.Hour)
	plan := planSiblings(f.host.files(), use, Siblings{Dir: f.parent, Main: filepath.Join(holder, "checkout")},
		[]SiblingRule{{Glob: "example-maintenance-*", MaxAge: 72 * time.Hour}}, 0)
	if kept, ok := itemNamed(plan.Keep, holder); !ok || kept.Reason != ReasonRepository {
		t.Fatalf("a sibling holding the main checkout: kept %+v", plan.Keep)
	}
}

// TestSiblingsUnremovable covers AC-05: an unreadable candidate is kept and
// not counted, a removal that fails partway fails the run, and the rest of the
// plan is still decided.
func TestSiblingsUnremovable(t *testing.T) {
	if os.Geteuid() == 0 {
		t.Skip("root can read and remove anything")
	}
	f := newSiblingFixture(t)
	unreadable := f.sibling("example-maintenance-unreadable", 100*time.Hour)
	locked := filepath.Join(unreadable, "locked")
	f.host.write(filepath.Join(locked, "secret"), "x", 100*time.Hour)
	stuck := f.sibling("example-maintenance-stuck", 100*time.Hour)
	readOnly := filepath.Join(stuck, "read-only")
	f.host.write(filepath.Join(readOnly, "file"), "x", 100*time.Hour)
	fine := f.sibling("example-maintenance-fine", 100*time.Hour)
	for _, p := range []string{unreadable, locked, stuck, readOnly, fine} {
		f.host.age(p, 100*time.Hour)
	}
	if err := os.Chmod(locked, 0o000); err != nil {
		t.Fatal(err)
	}
	if err := os.Chmod(readOnly, 0o500); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = os.Chmod(locked, 0o755); _ = os.Chmod(readOnly, 0o755) })

	rep, data := f.run(false, true)
	if rep.Result != report.Fail || !slices.Contains(codes(rep), report.CodeRemovalFailed) {
		t.Fatalf("run: %+v", rep)
	}
	if kept, ok := itemNamed(data.Kept, unreadable); !ok || kept.Reason != ReasonUnreadable || kept.Bytes != 0 {
		t.Fatalf("unreadable: kept %+v", kept)
	}
	if kept, ok := itemNamed(data.Kept, stuck); !ok || kept.Reason != ReasonRemovalFailed {
		t.Fatalf("stuck: kept %+v", kept)
	}
	if _, ok := itemNamed(data.Removed, fine); !ok || exists(fine) {
		t.Fatalf("the removable sibling: removed %+v, still there %v", data.Removed, exists(fine))
	}
}

// TestSiblingsChanged covers AC-09: a candidate replaced between the plan and
// its removal is kept as changed, and the replacement stays.
func TestSiblingsChanged(t *testing.T) {
	f := newSiblingFixture(t)
	old := f.sibling("example-maintenance-swapped", 100*time.Hour)
	beforeSiblingRemoval = func(it Item) {
		if it.Name != old {
			return
		}
		if err := os.Rename(old, old+".moved"); err != nil {
			t.Fatal(err)
		}
		f.host.write(filepath.Join(old, "new"), "replacement", 0)
	}
	t.Cleanup(func() { beforeSiblingRemoval = nil })
	_, data := f.run(false, true)
	if kept, ok := itemNamed(data.Kept, old); !ok || kept.Reason != ReasonChanged {
		t.Fatalf("kept %+v, want %s kept as changed", data.Kept, old)
	}
	if b, err := os.ReadFile(filepath.Join(old, "new")); err != nil || string(b) != "replacement" {
		t.Fatalf("the replacement is gone: %v", err)
	}
}

// TestSiblingsUnavailableStillCleans covers AC-06's last part: with no sibling
// directory, clean reports siblings-unavailable and the /tmp rules still run.
func TestSiblingsUnavailableStillCleans(t *testing.T) {
	f := newSiblingFixture(t)
	o := f.options()
	// The repository's parent is the /tmp clean scans, so no siblings rule runs.
	o.Files.Tmp = f.parent
	build := filepath.Join(f.parent, "go-build123")
	f.host.write(filepath.Join(build, "data"), "x", 48*time.Hour)
	f.host.age(build, 48*time.Hour)
	maintenance := f.sibling("example-maintenance-old", 100*time.Hour)
	o.Siblings = true
	rep, data := runClean(t, o)
	if !slices.Contains(codes(rep), report.CodeSiblingsUnavailable) {
		t.Fatalf("findings %v lack siblings-unavailable", codes(rep))
	}
	if _, ok := itemNamed(data.Removed, build); !ok || exists(build) {
		t.Fatalf("the /tmp rule did not run: removed %+v", data.Removed)
	}
	if !exists(maintenance) {
		t.Fatal("a sibling went although no siblings rule ran")
	}
}

// TestSiblingsProtectArchiveAndTempBase covers R-2 F-01 and F-02: an entries
// rule that matches the main checkout keeps it whole, and a temp base beside
// the checkout, and anything holding it, is never a sibling.
func TestSiblingsProtectArchiveAndTempBase(t *testing.T) {
	f := newSiblingFixture(t)
	name := filepath.Base(f.repo.Dir)
	f.host.age(filepath.Join(f.repo.Dir, "README.md"), 1000*time.Hour)
	use, err := scanUsage(f.host.files())
	if err != nil {
		t.Fatal(err)
	}
	sib := Siblings{Dir: f.parent, Main: f.repo.Dir, Worktrees: []string{f.repo.Dir}}
	plan := planSiblings(f.host.files(), use, sib, []SiblingRule{{Glob: name + "*", MaxAge: time.Hour, Entries: true}}, 0)
	if kept, ok := itemNamed(plan.Keep, f.repo.Dir); !ok || kept.Reason != ReasonRepository || len(plan.Remove) != 0 {
		t.Fatalf("an entries rule matching the checkout: kept %+v, removed %+v", plan.Keep, plan.Remove)
	}

	holder := f.sibling("example-maintenance-holder", 100*time.Hour)
	base := filepath.Join(holder, "vh-tmp")
	run := filepath.Join(base, "example", "run-1")
	f.host.write(filepath.Join(run, "data"), "x", 100*time.Hour)
	for _, p := range []string{run, filepath.Join(base, "example"), base, holder} {
		f.host.age(p, 100*time.Hour)
	}
	in := fileInputs{
		Rules: builtinRules(), TempBase: base, Siblings: sib,
		SiblingRules: []SiblingRule{{Glob: "example-maintenance-*", MaxAge: 72 * time.Hour}},
	}
	files, err := planFiles(f.host.files(), in)
	if err != nil {
		t.Fatal(err)
	}
	for _, it := range files.Remove {
		if within(base, it.Name) || within(it.Name, base) {
			t.Fatalf("the plan removes %s, which holds or sits in the temp base %s", it.Name, base)
		}
	}
}

// TestSiblingsTempBaseThroughSymlink covers R-3 F-01: a temp base named
// through a symlinked ancestor still protects the folder that holds it.
func TestSiblingsTempBaseThroughSymlink(t *testing.T) {
	f := newSiblingFixture(t)
	holder := f.sibling("example-maintenance-holder", 100*time.Hour)
	run := filepath.Join(holder, "vh-tmp", "example", "run-1")
	f.host.write(filepath.Join(run, "data"), "x", 100*time.Hour)
	for _, p := range []string{run, filepath.Dir(run), filepath.Join(holder, "vh-tmp"), holder} {
		f.host.age(p, 100*time.Hour)
	}
	link := filepath.Join(t.TempDir(), "base-link")
	if err := os.Symlink(holder, link); err != nil {
		t.Fatal(err)
	}
	use, err := scanUsage(f.host.files())
	if err != nil {
		t.Fatal(err)
	}
	sib := Siblings{Dir: f.parent, Main: f.repo.Dir, TempBase: filepath.Join(link, "vh-tmp")}
	plan := planSiblings(f.host.files(), use, sib, []SiblingRule{{Glob: "example-maintenance-*", MaxAge: 72 * time.Hour}}, 0)
	if _, ok := itemNamed(plan.Remove, holder); ok {
		t.Fatalf("the plan removes %s, which holds the temp base reached through %s", holder, link)
	}
}

// TestSiblingsSymlinkToTempBase covers R-4 on AC-04: a matching symlink that
// points at the temp base is kept and reported as a symlink.
func TestSiblingsSymlinkToTempBase(t *testing.T) {
	f := newSiblingFixture(t)
	base := filepath.Join(t.TempDir(), "vh-tmp")
	f.host.write(filepath.Join(base, "example", "data"), "x", 100*time.Hour)
	link := filepath.Join(f.parent, "example-maintenance-link-to-base")
	if err := os.Symlink(base, link); err != nil {
		t.Fatal(err)
	}
	use, err := scanUsage(f.host.files())
	if err != nil {
		t.Fatal(err)
	}
	sib := Siblings{Dir: f.parent, Main: f.repo.Dir, TempBase: base}
	plan := planSiblings(f.host.files(), use, sib, []SiblingRule{{Glob: "example-maintenance-*", MaxAge: 72 * time.Hour}}, 0)
	if kept, ok := itemNamed(plan.Keep, link); !ok || kept.Reason != ReasonSymlink {
		t.Fatalf("kept %+v, removed %+v: want the link kept as a symlink", plan.Keep, plan.Remove)
	}
}

// TestSiblingsUnreadableFile covers R-5 and R-6 on Design: a sibling holding a
// file the user cannot read is kept whole as unreadable and not counted.
func TestSiblingsUnreadableFile(t *testing.T) {
	if os.Geteuid() == 0 {
		t.Skip("root can read anything")
	}
	f := newSiblingFixture(t)
	dir := f.sibling("example-maintenance-secret", 100*time.Hour)
	secret := filepath.Join(dir, "secret")
	f.host.write(secret, "x", 100*time.Hour)
	f.host.age(dir, 100*time.Hour)
	if err := os.Chmod(secret, 0o000); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = os.Chmod(secret, 0o600) })
	_, data := f.run(false, true)
	if kept, ok := itemNamed(data.Kept, dir); !ok || kept.Reason != ReasonUnreadable || kept.Bytes != 0 || !exists(secret) {
		t.Fatalf("kept %+v, removed %+v, file still there %v", data.Kept, data.Removed, exists(secret))
	}
}

// TestSiblingsHeldBeforeUnreadable covers R-7 on AC-04: a held or mounted
// sibling keeps its in-use or mount-point reason even when it also holds a
// file the user cannot read.
func TestSiblingsHeldBeforeUnreadable(t *testing.T) {
	if os.Geteuid() == 0 {
		t.Skip("root can read anything")
	}
	f := newSiblingFixture(t)
	held := f.sibling("example-maintenance-held", 100*time.Hour)
	mounted := f.sibling("example-maintenance-mounted", 100*time.Hour)
	for _, dir := range []string{held, mounted} {
		secret := filepath.Join(dir, "secret")
		f.host.write(secret, "x", 100*time.Hour)
		f.host.age(dir, 100*time.Hour)
		if err := os.Chmod(secret, 0o000); err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { _ = os.Chmod(secret, 0o600) })
	}
	f.host.process("4244", map[string]string{"cwd": held}, "")
	f.host.write(f.host.mountinfo, "22 1 0:21 / / rw - ext4 /dev/sda3 rw\n41 22 0:41 / "+mounted+" rw - tmpfs tmpfs rw\n", 0)
	_, data := f.run(true, true)
	for path, reason := range map[string]string{held: ReasonInUse, mounted: ReasonMountPoint} {
		if kept, ok := itemNamed(data.Kept, path); !ok || kept.Reason != reason {
			t.Errorf("%s: kept %+v, want %s", filepath.Base(path), kept, reason)
		}
	}
}
