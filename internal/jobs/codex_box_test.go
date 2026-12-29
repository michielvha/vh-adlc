package jobs

import (
	"context"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"
)

// resolvedDir is a temporary directory without a link on the way.
func resolvedDir(t *testing.T) string {
	t.Helper()
	dir, err := filepath.EvalSymlinks(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	return dir
}

func plant(t *testing.T, path, text string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(text), 0o600); err != nil {
		t.Fatal(err)
	}
}

// boxTest is a Codex with a home of its own, and a box beside it.
func boxTest(t *testing.T, h Host) (*Codex, Box) {
	t.Helper()
	root := resolvedDir(t)
	c := &Codex{Host: h, Path: "/opt/codex", UserHome: filepath.Join(root, "home"), Home: filepath.Join(root, "home", ".codex"), State: filepath.Join(root, "state")}
	b := Box{Dir: filepath.Join(root, "worktree"), Copy: filepath.Join(root, "copy"), Cache: filepath.Join(root, "cache")}
	for _, path := range []string{c.Home, c.State, b.Dir, b.Copy, b.Cache} {
		if err := os.MkdirAll(path, 0o700); err != nil {
			t.Fatal(err)
		}
	}
	return c, b
}

func TestCodexProgram(t *testing.T) {
	c, b := boxTest(t, nil)
	tools := filepath.Join(c.UserHome, "tools")
	if err := os.MkdirAll(filepath.Join(tools, "bin"), 0o700); err != nil {
		t.Fatal(err)
	}
	b.Temp = filepath.Join(b.Cache, "tmp-7")
	b.Read, b.Env = []string{tools}, map[string]string{"LD_PRELOAD": "fixture", "HOME": "/elsewhere"}
	for _, name := range codexSettings {
		plant(t, filepath.Join(c.Home, name), "fixture")
	}
	p, err := c.program(b, time.Minute, "app-server")
	if err != nil {
		t.Fatal(err)
	}
	args := strings.Join(p.Args, "\n")
	for _, want := range []string{
		`default_permissions="vh-adlc-job"`, `":minimal"="read"`, `"` + tools + `"="read"`, `"` + b.Copy + `"="read"`, `"` + b.Dir + `"="write"`,
		`"` + b.Cache + `"="write"`, `"` + b.Dir + `/.git"="read"`, `"` + b.Dir + `/.codex"="read"`, `"/opt/codex"="read"`,
		`permissions.vh-adlc-job.network.enabled=false`, `approval_policy="never"`, `shell_environment_policy.inherit="none"`,
		`"LD_PRELOAD"="fixture"`, `"HOME"="` + b.Cache + `"`,
	} {
		if !strings.Contains(args, want) {
			t.Errorf("the arguments miss %s", want)
		}
	}
	if want := `"TMPDIR"="` + b.Temp + `"`; !strings.Contains(args, want) {
		t.Errorf("the commands do not get %s", want)
	}
	if want := `"PATH"="` + tools + "/bin:" + boxPath + `"`; !strings.Contains(args, want) || !strings.Contains(args, "allow_login_shell=false") || p.Env["PATH"] != boxPath {
		t.Errorf("the arguments miss %s", want)
	}
	if strings.Contains(args, "resolv") {
		t.Error("a box without a network can read the name lookup")
	}
	if p.Env["HOME"] != b.Cache || p.Env["CODEX_HOME"] != c.Home || p.Env["LD_PRELOAD"] != "" {
		t.Errorf("Codex itself would get %v", p.Env)
	}
	for _, name := range codexSettings {
		if !slices.Contains(p.Hide, filepath.Join(c.Home, name)) {
			t.Errorf("%s is not hidden", name)
		}
	}
	if !slices.Contains(p.Hide, filepath.Join(b.Dir, ".codex")) {
		t.Error("the settings in the worktree are not hidden")
	}

	b.ReadOnly = true
	if p, err = c.program(b, time.Minute, "app-server"); err != nil {
		t.Fatal(err)
	}
	if args = strings.Join(p.Args, "\n"); strings.Contains(args, `="write"`) {
		t.Errorf("a read-only box can write: %s", args)
	}
}

func TestCodexRefusesPaths(t *testing.T) {
	cases := map[string]func(t *testing.T, c *Codex, b *Box){
		"a link to the login directory": func(t *testing.T, c *Codex, b *Box) {
			alias := filepath.Join(c.State, "tools")
			if err := os.Symlink(c.Home, alias); err != nil {
				t.Fatal(err)
			}
			b.Read = []string{alias}
		},
		"a directory that holds a linked login": func(t *testing.T, c *Codex, b *Box) {
			plant(t, filepath.Join(c.UserHome, "dotfiles", "ssh", "key"), "planted")
			if err := os.Symlink(filepath.Join(c.UserHome, "dotfiles", "ssh"), filepath.Join(c.UserHome, ".ssh")); err != nil {
				t.Fatal(err)
			}
			b.Read = []string{filepath.Join(c.UserHome, "dotfiles")}
		},
		"a directory that holds the linked Codex login": func(t *testing.T, c *Codex, b *Box) {
			plant(t, filepath.Join(c.UserHome, "dotfiles", "auth.json"), "planted")
			if err := os.Symlink(filepath.Join(c.UserHome, "dotfiles", "auth.json"), filepath.Join(c.Home, "auth.json")); err != nil {
				t.Fatal(err)
			}
			b.Read = []string{filepath.Join(c.UserHome, "dotfiles")}
		},
		"a pattern":            func(_ *testing.T, _ *Codex, b *Box) { b.Read = []string{"/usr/*"} },
		"a missing path":       func(_ *testing.T, _ *Codex, b *Box) { b.Read = []string{"/nowhere"} },
		"a cache in the copy":  func(_ *testing.T, _ *Codex, b *Box) { b.Cache = b.Copy },
		"a linked .codex":      func(t *testing.T, c *Codex, b *Box) { link(t, c.State, filepath.Join(b.Dir, ".codex")) },
		"a linked .git":        func(t *testing.T, c *Codex, b *Box) { link(t, c.State, filepath.Join(b.Dir, ".git")) },
		"settings in the copy": func(t *testing.T, c *Codex, b *Box) { link(t, b.Copy, filepath.Join(c.Home, "skills")) },
		"settings around it":   func(t *testing.T, c *Codex, b *Box) { link(t, filepath.Dir(b.Dir), filepath.Join(c.Home, "skills")) },
	}
	for name, change := range cases {
		t.Run(name, func(t *testing.T) {
			c, b := boxTest(t, nil)
			change(t, c, &b)
			if _, err := c.program(b, time.Minute, "app-server"); err == nil {
				t.Error("the box was accepted")
			}
		})
	}
}

func link(t *testing.T, target, path string) {
	t.Helper()
	if err := os.Symlink(target, path); err != nil {
		t.Fatal(err)
	}
}

func TestCodexHidesWhatALinkPointsTo(t *testing.T) {
	c, b := boxTest(t, nil)
	config := filepath.Join(c.UserHome, "dotfiles", "config.toml")
	plant(t, config, "fixture")
	link(t, config, filepath.Join(c.Home, "config.toml"))
	link(t, filepath.Join(c.UserHome, "missing"), filepath.Join(c.Home, "AGENTS.md"))
	got, err := c.hidden(b)
	if err != nil {
		t.Fatal(err)
	}
	if want := []string{config, filepath.Join(b.Dir, ".codex")}; !slices.Equal(got, want) {
		t.Errorf("hidden = %q, want %q", got, want)
	}
}

// scriptHost runs a shell script in the place of every program.
type scriptHost struct {
	Host
	script   string
	programs []Program
}

func (h *scriptHost) Command(ctx context.Context, p Program) (*exec.Cmd, error) {
	h.programs = append(h.programs, p)
	return exec.CommandContext(ctx, "/bin/sh", "-c", h.script), nil
}

func TestCodexCommand(t *testing.T) {
	h := &scriptHost{script: `echo out; echo err >&2; exit 3`}
	c, b := boxTest(t, h)
	b.Env = map[string]string{"DB": "one"}
	got, err := c.Command(t.Context(), Command{Box: b, Line: "make check", Limit: time.Minute})
	if err != nil || got.Code != 3 || got.Output != "out\nerr\n" {
		t.Errorf("result = %+v, %v", got, err)
	}
	args := h.programs[0].Args
	at := slices.Index(args, "--")
	if tail := args[at+1:]; args[0] != "sandbox" || !slices.Equal(tail[:2], []string{"/usr/bin/env", "-i"}) || !slices.Contains(tail, "DB=one") ||
		!slices.Equal(tail[len(tail)-3:], []string{"/bin/sh", "-c", "make check"}) {
		t.Errorf("arguments = %q", args)
	}

	h.script = `echo so far; exec sleep 5`
	got, err = c.Command(t.Context(), Command{Box: b, Line: "x", Limit: -unitGrace + 200*time.Millisecond})
	if !errors.Is(err, ErrTimeLimit) || got.Output != "so far\n" {
		t.Errorf("after its time = %+v, %v", got, err)
	}
}

// A server that ends by itself says why on its other output.
func TestCodexRunTellsWhyTheServerEnded(t *testing.T) {
	c, b := boxTest(t, &scriptHost{script: `printf 'dropped%9000s' x >&2; echo no user session >&2; exit 23`})
	_, err := c.Run(t.Context(), Brief{Box: b, Limit: time.Minute})
	if err == nil || errors.Is(err, ErrTimeLimit) || !strings.Contains(err.Error(), "no user session") || strings.Contains(err.Error(), "dropped") {
		t.Errorf("error = %v", err)
	}
}

// The log of a server that did not end is no part of the reason.
func TestCodexExplain(t *testing.T) {
	log := "\x1b[2m2026-12-27T05:00:00Z\x1b[0m \x1b[33m WARN\x1b[0m codex_skills: no system skills\nno \x1b[1muser\x1b[0m session\n"
	for err, want := range map[error]string{errServerEnded: "the app-server ended (Codex wrote: no user session)", errProbeStarted: errProbeStarted.Error()} {
		c := &codexConn{errors: tailBuffer{limit: maxOutput}}
		c.once.Do(func() {})
		_, _ = c.errors.Write([]byte(log))
		if got := c.explain(err).Error(); got != want {
			t.Errorf("%q, want %q", got, want)
		}
	}
}

func TestProbeOutside(t *testing.T) {
	path := filepath.Join(t.TempDir(), "outside")
	if err := probeOutside("a run", path); err != nil {
		t.Error(err)
	}
	plant(t, path, "")
	if err := probeOutside("a run", path); err == nil {
		t.Error("a file outside was not noticed")
	}
}

func TestProbeResult(t *testing.T) {
	for code := range 50 {
		for _, output := range []string{"", "sandbox-holds"} {
			if err := probeResult("a run", code, output); (err == nil) != (code == 0 && output != "") {
				t.Errorf("exit code %d with %q: %v", code, output, err)
			}
		}
	}
}

func TestFindProgram(t *testing.T) {
	dir := resolvedDir(t)
	native := filepath.Join(dir, "@x", "tool-linux", "bin", "tool")
	script := filepath.Join(dir, "@x", "tool", "bin", "tool.js")
	plant(t, native, "\x7fELF")
	plant(t, script, "#!/usr/bin/env node\n")
	for _, path := range []string{native, script} {
		if err := os.Chmod(path, 0o700); err != nil { //nolint:gosec // It has to be a program.
			t.Fatal(err)
		}
	}
	bin := filepath.Join(dir, "bin")
	if err := os.Mkdir(bin, 0o700); err != nil {
		t.Fatal(err)
	}
	t.Setenv("PATH", bin)
	link(t, script, filepath.Join(bin, "tool"))
	if got, err := findProgram("tool", "../nowhere/*", "../../tool-*/bin/tool"); err != nil || got != native {
		t.Errorf("program behind the script = %q, %v", got, err)
	}
	if got, err := findProgram("tool", "../nowhere/*"); err == nil {
		t.Errorf("a script was accepted: %q", got)
	}
	if _, err := findProgram("other"); err == nil {
		t.Error("a missing program was found")
	}
	// Another program's script of that name comes first on PATH.
	shim := filepath.Join(dir, "tool-shim", "tool")
	plant(t, shim, "#!/bin/sh\nexit 127\n")
	if err := os.Chmod(shim, 0o700); err != nil { //nolint:gosec // It has to be a program.
		t.Fatal(err)
	}
	t.Setenv("PATH", filepath.Dir(shim)+":"+bin)
	if got, err := findProgram("tool", "../tool-*/tool", "../../tool-*/bin/tool"); err != nil || got != native {
		t.Errorf("program behind another one's script = %q, %v", got, err)
	}
	link(t, native, filepath.Join(bin, "direct"))
	if got, err := findProgram("direct"); err != nil || got != native {
		t.Errorf("direct program = %q, %v", got, err)
	}
}

// A server may be slow to start, and one of the user's account is no sign that
// the settings of the worktree count.
func TestProbeNamesServers(t *testing.T) {
	for _, v := range []struct {
		servers []string
		ran     bool
		want    string
	}{
		{},
		{servers: []string{probeServer}, want: errProbeStarted.Error() + ": a run gets the MCP server named there"},
		{servers: []string{"codex_apps", "playwright", "playwright-firefox"}, want: "a run gets MCP servers that no job may use: codex_apps, playwright, playwright-firefox"},
		{ran: true, want: errProbeStarted.Error() + ": a program named there was started"},
	} {
		f := &fakeServer{profile: codexProfile}
		for _, name := range v.servers {
			f.servers = append(f.servers, map[string]any{"name": name})
		}
		started, got := filepath.Join(t.TempDir(), "started"), ""
		if v.ran {
			plant(t, started, "")
		}
		if err := (&Codex{}).probeThread(t.Context(), f.connect(), Box{Dir: "/work"}, "", started); err != nil {
			got = err.Error()
		}
		if got != v.want {
			t.Errorf("with the servers %v: %q, want %q", v.servers, got, v.want)
		}
	}
}
