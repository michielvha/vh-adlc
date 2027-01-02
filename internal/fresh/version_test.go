package fresh

import (
	"encoding/json"
	"os"
	"path/filepath"
	"slices"
	"testing"

	"github.com/michielvha/vh-adlc/internal/report"
)

// The tests for version-only freshness (docs/specs/version-only-freshness.md).

const manifest = `{
  "name": "p",
  "version": "1.0.0",
  "description": "d"
}
`

const lock = `{
  "version": "1.0.0",
  "assets": {
    "linux": {
      "name": "p_1.0.0.tgz",
      "asset_sha256": "aaa"
    }
  }
}
`

// packages holds a member named like the version key below the top level.
const packages = `{
  "version": "1.0.0",
  "packages": {
    "dep": {
      "version": "2.0.0"
    }
  }
}
`

const fixtureDeclaration = `schema_version: 1
version_only:
  - path: src/m.json
    version: version
  - path: src/new.json
    version: version
  - path: src/lock.json
    version: version
    with: [name, asset_sha256]
  - path: src/packages.json
    version: version
`

const declarationPath = ".vh-adlc/fresh.yaml"

// versionOnly reads a state's version_only list as the JSON output carries it.
func versionOnly(t *testing.T, s State) []string {
	t.Helper()
	raw, err := json.Marshal(s)
	if err != nil {
		t.Fatal(err)
	}
	var out struct {
		VersionOnly *[]string `json:"version_only"`
	}
	if err := json.Unmarshal(raw, &out); err != nil {
		t.Fatal(err)
	}
	if out.VersionOnly == nil {
		t.Fatalf("state %s has no version_only field", raw)
	}
	return *out.VersionOnly
}

func hasFinding(findings []report.Finding, code, path string) bool {
	return slices.ContainsFunc(findings, func(f report.Finding) bool { return f.Code == code && (path == "" || f.Path == path) })
}

// versionFixture commits the manifest, the lock and, when decl is not empty,
// the fixtureDeclaration, then records both reviews.
func versionFixture(t *testing.T, decl string) *fixture {
	t.Helper()
	f := newFixture(t, true)
	f.repo.Write("src/m.json", manifest)
	f.repo.Write("src/lock.json", lock)
	f.repo.Write("src/packages.json", packages)
	if decl != "" {
		f.repo.Write(declarationPath, decl)
	}
	f.repo.Commit("manifests")
	f.reviewed()
	return f
}

func TestVersionOnlyImplementationReview(t *testing.T) {
	bumped := `{
  "name": "p",
  "version": "1.0.1",
  "description": "d"
}
`
	cases := []struct {
		name  string
		path  string
		after string // "" deletes the file
		fresh bool
	}{
		{"version string changed", "src/m.json", bumped, true},
		{"another field changed", "src/m.json", `{
  "name": "p",
  "version": "1.0.1",
  "description": "e"
}
`, false},
		{"file reformatted", "src/m.json", `{"name": "p", "version": "1.0.1", "description": "d"}` + "\n", false},
		{"version removed", "src/m.json", `{
  "name": "p",
  "description": "d"
}
`, false},
		{"version replaced by null", "src/m.json", `{
  "name": "p",
  "version": null,
  "description": "d"
}
`, false},
		{"file deleted", "src/m.json", "", false},
		{"file added", "src/new.json", bumped, false},
		{"lock moved with its version", "src/lock.json", `{
  "version": "1.0.1",
  "assets": {
    "linux": {
      "name": "p_1.0.1.tgz",
      "asset_sha256": "bbb"
    }
  }
}
`, true},
		{"lock digest changed under the same version", "src/lock.json", `{
  "version": "1.0.0",
  "assets": {
    "linux": {
      "name": "p_1.0.0.tgz",
      "asset_sha256": "bbb"
    }
  }
}
`, false},
		{"lock gained a platform", "src/lock.json", `{
  "version": "1.0.1",
  "assets": {
    "linux": {
      "name": "p_1.0.1.tgz",
      "asset_sha256": "bbb"
    },
    "darwin": {
      "name": "p_1.0.1.tgz",
      "asset_sha256": "ccc"
    }
  }
}
`, false},
		// The version key is the one at the top level. A member of the same
		// name further down is content like any other.
		{"only the top-level version changed beside a nested one", "src/packages.json", `{
  "version": "1.0.1",
  "packages": {
    "dep": {
      "version": "2.0.0"
    }
  }
}
`, true},
		{"a nested member named like the version key changed too", "src/packages.json", `{
  "version": "1.0.1",
  "packages": {
    "dep": {
      "version": "9.9.9"
    }
  }
}
`, false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			f := versionFixture(t, fixtureDeclaration)
			if c.after == "" {
				f.repo.Remove(c.path)
			} else {
				f.repo.Write(c.path, c.after)
			}
			f.repo.Commit("release")
			res, findings := f.compute()
			got := versionOnly(t, res.ImplementationReview)
			if c.fresh {
				want(t, res.ImplementationReview, false)
				if !slices.Equal(got, []string{c.path}) {
					t.Fatalf("version_only = %q, want %q", got, c.path)
				}
				return
			}
			want(t, res.ImplementationReview, true, report.CodeCoveredChanged)
			if len(got) != 0 || !hasFinding(findings, report.CodeCoveredChanged, c.path) {
				t.Fatalf("version_only = %q, findings = %+v", got, findings)
			}
		})
	}
}

func TestVersionOnlyNeedsBothDeclarations(t *testing.T) {
	bump := func(f *fixture) {
		f.repo.Write("src/m.json", `{
  "name": "p",
  "version": "1.0.1",
  "description": "d"
}
`)
	}
	t.Run("an entry added after the review", func(t *testing.T) {
		f := versionFixture(t, "")
		f.repo.Write(declarationPath, fixtureDeclaration)
		bump(f)
		f.repo.Commit("declare and release")
		res, _ := f.compute()
		want(t, res.ImplementationReview, true, report.CodeCoveredChanged)
	})
	t.Run("an entry removed after the review", func(t *testing.T) {
		f := versionFixture(t, fixtureDeclaration)
		f.repo.Write(declarationPath, "schema_version: 1\nversion_only:\n  - path: src/lock.json\n    version: version\n")
		bump(f)
		f.repo.Commit("withdraw and release")
		res, _ := f.compute()
		want(t, res.ImplementationReview, true, report.CodeCoveredChanged)
	})
	t.Run("a with key removed after the review", func(t *testing.T) {
		f := versionFixture(t, fixtureDeclaration)
		f.repo.Write(declarationPath, "schema_version: 1\nversion_only:\n  - path: src/lock.json\n    version: version\n    with: [name]\n")
		f.repo.Write("src/lock.json", `{
  "version": "1.0.1",
  "assets": {
    "linux": {
      "name": "p_1.0.1.tgz",
      "asset_sha256": "bbb"
    }
  }
}
`)
		f.repo.Commit("narrow and release")
		res, _ := f.compute()
		want(t, res.ImplementationReview, true, report.CodeCoveredChanged)
	})
}

func TestVersionOnlyInvalidDeclaration(t *testing.T) {
	for name, decl := range map[string]string{
		"unknown field":    "schema_version: 1\nversion_only:\n  - path: src/m.json\n    version: version\n    extra: x\n",
		"wrong schema":     "schema_version: 2\nversion_only: []\n",
		"glob path":        "schema_version: 1\nversion_only:\n  - path: src/*.json\n    version: version\n",
		"dot-dot path":     "schema_version: 1\nversion_only:\n  - path: src/../m.json\n    version: version\n",
		"duplicate path":   "schema_version: 1\nversion_only:\n  - path: src/m.json\n    version: version\n  - path: src/m.json\n    version: version\n",
		"missing version":  "schema_version: 1\nversion_only:\n  - path: src/m.json\n",
		"not YAML mapping": "- a\n",
		"number in with":   "schema_version: 1\nversion_only:\n  - path: src/m.json\n    version: version\n    with: [12]\n",
		"number version":   "schema_version: 1\nversion_only:\n  - path: src/m.json\n    version: 1\n",
		"null list":        "schema_version: 1\nversion_only: null\n",
		"null in with":     "schema_version: 1\nversion_only:\n  - path: src/m.json\n    version: version\n    with: [null]\n",
		"null entry":       "schema_version: 1\nversion_only:\n  - null\n",
		"null with":        "schema_version: 1\nversion_only:\n  - path: src/m.json\n    version: version\n    with: null\n",
	} {
		t.Run(name, func(t *testing.T) {
			f := versionFixture(t, decl)
			f.repo.Write("src/m.json", `{
  "name": "p",
  "version": "1.0.1",
  "description": "d"
}
`)
			f.repo.Commit("release")
			res, findings := f.compute()
			want(t, res.ImplementationReview, true, report.CodeCoveredChanged)
			n := 0
			for _, x := range findings {
				if x.Code == "fresh-settings-invalid" {
					n++
				}
			}
			if n == 0 {
				t.Fatalf("findings = %+v, want fresh-settings-invalid", findings)
			}
		})
	}
}

func TestVersionOnlySpecDriftOnDivergedBranch(t *testing.T) {
	f := newFixture(t, true)
	f.repo.Write("src/m.json", manifest)
	f.repo.Write(declarationPath, fixtureDeclaration)
	f.repo.Commit("manifests")
	f.repo.Git("push", "-q", "origin", "main")
	// The feature branch changes the manifest before its review, so the merge
	// base and the reviewed commit hold different manifests.
	f.repo.Git("switch", "-q", "-c", "feat")
	f.repo.Write("src/m.json", `{
  "name": "p",
  "version": "1.0.0",
  "description": "feature"
}
`)
	f.repo.Commit("feature work")
	f.reviewed()
	f.repo.Git("switch", "-q", "main")
	f.repo.Write("src/m.json", `{
  "name": "p",
  "version": "1.0.1",
  "description": "d"
}
`)
	f.repo.Commit("release")
	f.repo.Git("push", "-q", "origin", "main")
	f.repo.Git("switch", "-q", "feat")
	res, _ := f.compute()
	want(t, res.SpecReview, false)
	if got := versionOnly(t, res.SpecReview); !slices.Equal(got, []string{"src/m.json"}) {
		t.Fatalf("version_only = %q", got)
	}

	f.repo.Git("switch", "-q", "main")
	f.repo.Write("src/m.json", `{
  "name": "p",
  "version": "1.0.1",
  "description": "changed on main"
}
`)
	f.repo.Commit("other work")
	f.repo.Git("push", "-q", "origin", "main")
	f.repo.Git("switch", "-q", "feat")
	res, findings := f.compute()
	want(t, res.SpecReview, true, report.CodeCoveredDrift)
	if !hasFinding(findings, report.CodeCoveredDrift, "src/m.json") {
		t.Fatalf("findings = %+v", findings)
	}
}

func TestVersionOnlyEmptyWithoutDeclaration(t *testing.T) {
	f := versionFixture(t, "")
	res, _ := f.compute()
	if got := versionOnly(t, res.ImplementationReview); len(got) != 0 {
		t.Fatalf("version_only = %q", got)
	}
}

// A version bump that also changes the file's mode is not version-only
// (implementation review R-2 F-01).
func TestVersionOnlyModeChangeCounts(t *testing.T) {
	f := versionFixture(t, fixtureDeclaration)
	f.repo.Write("src/m.json", `{
  "name": "p",
  "version": "1.0.1",
  "description": "d"
}
`)
	if err := os.Chmod(filepath.Join(f.repo.Dir, "src/m.json"), 0o755); err != nil {
		t.Fatal(err)
	}
	f.repo.Commit("release and chmod")
	res, findings := f.compute()
	want(t, res.ImplementationReview, true, report.CodeCoveredChanged)
	if !hasFinding(findings, report.CodeCoveredChanged, "src/m.json") {
		t.Fatalf("findings = %+v", findings)
	}
}

// The version key names one member: the declaration cannot also list it
// under with, and a file that repeats it at the top level is not compared.
func TestVersionKeyIsOneMember(t *testing.T) {
	if _, err := parseDeclaration([]byte("schema_version: 1\nversion_only:\n  - path: src/m.json\n    version: version\n    with: [version]\n")); err == nil {
		t.Error("a with entry equal to the version key was accepted")
	}
	e := entry{version: "version"}
	if e.versionOnly([]byte(`{"version":"a","version":"1"}`), []byte(`{"version":"b","version":"2"}`)) {
		t.Error("a file that repeats the version key at the top level counted as version-only")
	}
	if !e.versionOnly([]byte(`{"version":"1","n":{"version":"x"}}`), []byte(`{"version":"2","n":{"version":"x"}}`)) {
		t.Error("a nested member of the same name stopped a version-only change")
	}
}
