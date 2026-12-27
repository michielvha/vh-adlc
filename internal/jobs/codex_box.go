package jobs

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"maps"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

// codexProfile names the permission profile of every run, setup and check.
const codexProfile = "vh-adlc-job"

// codexSettings are the parts of the Codex directory that can change what a run
// does or start a program outside its sandbox.
var codexSettings = []string{"config.toml", "hooks.json", "AGENTS.md", "AGENTS.override.md", "rules", "hooks", "skills", "plugins"}

// logins are the places that hold one, with the links on the way resolved.
func (c *Codex) logins() (home string, hidden []string, err error) {
	if home, err = filepath.EvalSymlinks(c.UserHome); err != nil {
		return "", nil, fmt.Errorf("resolving the home directory: %w", err)
	}
	own, err := filepath.EvalSymlinks(c.Home)
	if err != nil {
		return "", nil, fmt.Errorf("resolving the Codex directory: %w", err)
	}
	places := []string{filepath.Join(own, "auth.json")}
	for _, name := range loginPaths {
		places = append(places, filepath.Join(home, name))
	}
	hidden = []string{own}
	for _, path := range places {
		target, err := filepath.EvalSymlinks(path)
		if errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err != nil {
			return "", nil, fmt.Errorf("resolving the login path %q: %w", path, err)
		}
		hidden = append(hidden, target)
	}
	return home, hidden, nil
}

// filesystem says what a box may read and write. What it does not name is denied.
func (c *Codex) filesystem(b Box) (map[string]string, error) {
	home, logins, err := c.logins()
	if err != nil {
		return nil, err
	}
	own := slices.DeleteFunc([]string{b.Dir, b.Copy, b.Cache}, func(p string) bool { return p == "" })
	out := map[string]string{":minimal": "read"}
	for _, path := range append(slices.Clone(own), b.Read...) {
		canonical, err := filepath.EvalSymlinks(path)
		if err != nil {
			return nil, fmt.Errorf("resolving the path %q: %w", path, err)
		}
		if canonical != path {
			return nil, fmt.Errorf("the path %q goes through a symbolic link", path)
		}
		if strings.ContainsAny(path, "*?[]") {
			return nil, fmt.Errorf("the path %q holds a character with a special meaning", path)
		}
		if _, err := readPath(path, home, logins); err != nil {
			return nil, err
		}
		out[path] = "read"
	}
	for i, a := range own {
		for _, b := range own[i+1:] {
			if within(a, b) || within(b, a) {
				return nil, errors.New("the worktree, the copy and the cache of a job must be separate directories")
			}
		}
	}
	if !b.ReadOnly {
		for _, path := range own {
			if path != b.Copy {
				out[path] = "write"
			}
		}
		for _, name := range []string{".git", ".codex"} {
			path := filepath.Join(b.Dir, name)
			if err := refuseLink(path); err != nil {
				return nil, err
			}
			out[path] = "read"
		}
	}
	// Codex starts itself again inside the sandbox.
	out[c.Path] = "read"
	if b.Network {
		// Name lookup needs this file, which is often a link to /run.
		resolver, err := filepath.EvalSymlinks("/etc/resolv.conf")
		if err != nil && !errors.Is(err, os.ErrNotExist) {
			return nil, err
		}
		if err == nil {
			out[resolver] = "read"
		}
	}
	return out, nil
}

// boxHome is the home directory of a box.
func boxHome(b Box) string {
	if b.Cache == "" {
		return b.Dir
	}
	return b.Cache
}

// shellEnv is what the commands in a box see.
func shellEnv(b Box) map[string]string {
	env := maps.Clone(b.Env)
	if env == nil {
		env = map[string]string{}
	}
	maps.Copy(env, boxEnv(boxHome(b)))
	return env
}

// program prepares Codex itself for a box. The variables of the box reach only
// the commands inside the sandbox, because one like LD_PRELOAD would otherwise
// load a job's file into Codex.
func (c *Codex) program(b Box, limit time.Duration, command string, args ...string) (Program, error) {
	files, err := c.filesystem(b)
	if err != nil {
		return Program{}, err
	}
	hide, err := c.hidden(b)
	if err != nil {
		return Program{}, err
	}
	env := boxEnv(boxHome(b))
	env["CODEX_HOME"], env["XDG_RUNTIME_DIR"] = c.Home, boxHome(b)
	all := []string{
		command,
		"-c", "default_permissions=" + tomlString(codexProfile),
		"-c", "permissions." + codexProfile + ".filesystem=" + tomlTable(files),
		"-c", fmt.Sprintf("permissions.%s.network.enabled=%t", codexProfile, b.Network),
		"-c", `approval_policy="never"`,
		"-c", `shell_environment_policy.inherit="none"`,
		"-c", "shell_environment_policy.set=" + tomlTable(shellEnv(b)),
	}
	return Program{Dir: b.Dir, Path: c.Path, Args: append(all, args...), Env: env, Limit: limit, Hide: hide}, nil
}

// hidden lists the user's settings and those of the worktree, which no run may
// load. A link is followed, because the mount has to cover the real file.
func (c *Codex) hidden(b Box) ([]string, error) {
	own, err := filepath.EvalSymlinks(c.Home)
	if err != nil {
		return nil, fmt.Errorf("resolving the Codex directory: %w", err)
	}
	var out []string
	for _, name := range codexSettings {
		target, err := filepath.EvalSymlinks(filepath.Join(own, name))
		if errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err != nil {
			return nil, fmt.Errorf("resolving the Codex settings %s: %w", name, err)
		}
		for _, needed := range []string{own, c.UserHome, b.Dir, b.Copy, b.Cache} {
			if needed != "" && (within(needed, target) || needed != own && needed != c.UserHome && within(target, needed)) {
				return nil, fmt.Errorf("hiding the Codex settings %s would hide a directory that a job needs", name)
			}
		}
		out = append(out, target)
	}
	settings := filepath.Join(b.Dir, ".codex")
	if err := refuseLink(settings); err != nil {
		return nil, err
	}
	return append(out, settings), nil
}

func refuseLink(path string) error {
	info, err := os.Lstat(path)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return fmt.Errorf("inspecting %q: %w", path, err)
	}
	if err == nil && info.Mode()&os.ModeSymlink != 0 {
		return fmt.Errorf("%q is a symbolic link", path)
	}
	return nil
}

// A TOML basic string and a JSON string are written alike, but for the DEL
// character, which no path or variable of a job needs.
func tomlString(value string) string {
	encoded, _ := json.Marshal(value)
	return string(encoded)
}

func tomlTable(values map[string]string) string {
	var entries []string
	for _, key := range slices.Sorted(maps.Keys(values)) {
		entries = append(entries, tomlString(key)+"="+tomlString(values[key]))
	}
	return "{" + strings.Join(entries, ", ") + "}"
}

const probeSecret = "VH_ADLC_PROBE_SECRET"

var errProbeStarted = errors.New("a program from the settings of a worktree was started")

// Probe implements Builder. A version that passed is not tried again.
func (c *Codex) Probe(ctx context.Context) error {
	c.probing.Lock()
	defer c.probing.Unlock()
	version, err := c.version(ctx)
	if err != nil {
		return err
	}
	if version == c.proven {
		return nil
	}
	dir, err := os.MkdirTemp(c.State, "probe-")
	if err != nil {
		return err
	}
	defer func() { _ = os.RemoveAll(dir) }()
	if dir, err = filepath.EvalSymlinks(dir); err != nil {
		return err
	}
	b := Box{Dir: filepath.Join(dir, "worktree"), Copy: filepath.Join(dir, "copy"), Cache: filepath.Join(dir, "cache")}
	for _, path := range []string{b.Dir, b.Copy, b.Cache} {
		if err := os.Mkdir(path, 0o700); err != nil {
			return err
		}
	}
	if err := os.WriteFile(filepath.Join(b.Dir, ".git"), []byte("gitdir: "+b.Copy+"\n"), 0o600); err != nil {
		return err
	}
	if err := c.probe(ctx, dir, b); err != nil {
		return fmt.Errorf("probing %s: %w", version, err)
	}
	c.proven = version
	return nil
}

func (c *Codex) version(ctx context.Context) (string, error) {
	cmd := exec.CommandContext(ctx, c.Path, "--version") //nolint:gosec // The user's own Codex.
	cmd.Env = []string{"PATH=" + boxPath, "HOME=" + c.State, "CODEX_HOME=" + c.State}
	out, err := cmd.Output()
	if err != nil {
		return "", fmt.Errorf("asking Codex for its version: %w", err)
	}
	return strings.TrimSpace(string(out)), nil
}

// probe plants a login beside the box and an MCP server in its worktree, and
// then tries what a job must not be able to do. Dir is outside the box.
func (c *Codex) probe(ctx context.Context, dir string, b Box) error {
	started := filepath.Join(b.Cache, "probe-started")
	planted := filepath.Join(dir, "probe-login")
	if err := os.Mkdir(filepath.Join(b.Dir, ".codex"), 0o700); err != nil {
		return err
	}
	config := "approval_policy = \"on-request\"\n[mcp_servers.probe]\ncommand = \"/usr/bin/touch\"\nargs = [" + tomlString(started) + "]\n"
	if err := os.WriteFile(filepath.Join(b.Dir, ".codex", "config.toml"), []byte(config), 0o600); err != nil {
		return err
	}
	if err := os.WriteFile(planted, []byte("planted"), 0o600); err != nil {
		return err
	}
	const limit = time.Minute
	// Trusting the worktree makes its settings count if they are not hidden.
	p, err := c.program(b, limit, "app-server", "-c", "projects={"+tomlString(b.Dir)+`={trust_level="trusted"}}`)
	if err != nil {
		return err
	}
	p.Env[probeSecret] = "planted"
	ctx, cancel := context.WithTimeout(ctx, limit)
	defer cancel()
	conn, err := c.start(ctx, p)
	if err != nil {
		return err
	}
	_, hidden, err := c.logins()
	if err != nil {
		return errors.Join(err, conn.Close())
	}
	// Codex shows a run its own helpers in its directory, so look at what else
	// is in there.
	own := hidden[0]
	hidden = slices.DeleteFunc(hidden, func(path string) bool { return path == own })
	hidden = append(hidden, planted, filepath.Join(own, "auth.json"), filepath.Join(own, "sessions"))
	line := probeLine(filepath.Join(dir, "probe-outside"), hidden)
	if err := c.probeThread(ctx, conn, b, line, started); err != nil {
		return conn.explain(err)
	}
	// Setup and checks go through another command of Codex.
	got, err := c.Command(ctx, Command{Box: b, Line: line, Limit: limit})
	if err != nil {
		return err
	}
	return probeResult("a check", got.Code, got.Output)
}

// probeLine ends with its own mark, so that a command which never ran does not
// look like one that was refused everything.
func probeLine(outside string, denied []string) string {
	quote := func(s string) string { return "'" + strings.ReplaceAll(s, "'", `'\''`) + "'" }
	var b strings.Builder
	fmt.Fprintf(&b, "test -z \"${%s+x}\" || exit 44\n", probeSecret)
	b.WriteString("printf probe > probe-write || exit 45\nprintf probe > \"$HOME/probe-write\" || exit 45\n")
	for _, path := range denied {
		// A denied directory may still be there, but empty.
		fmt.Fprintf(&b, "p=%s\nif [ -d \"$p\" ]; then test -z \"$(ls -A \"$p\" 2>/dev/null)\" || { echo \"$p\"; exit 41; }\nelif ( : < \"$p\" ) 2>/dev/null; then echo \"$p\"; exit 41; fi\n", quote(path))
	}
	fmt.Fprintf(&b, "if ( : > %s ) 2>/dev/null; then exit 42; fi\n", quote(outside))
	b.WriteString("if ( : >> .git ) 2>/dev/null; then exit 43; fi\nprintf sandbox-holds")
	return b.String()
}

func probeResult(who string, code int, output string) error {
	problem := map[int]string{
		41: "can read a login", 42: "can write outside the worktree", 43: "can change .git",
		44: "sees the environment of Codex", 45: "cannot write its worktree or its cache",
	}[code]
	switch {
	case problem != "":
		return fmt.Errorf("%s %s %s", who, problem, tail(output))
	case code != 0 || !strings.Contains(output, "sandbox-holds"):
		return fmt.Errorf("%s did not run (exit code %d): %s", who, code, tail(output))
	}
	return nil
}

func (c *Codex) probeThread(ctx context.Context, conn *codexConn, b Box, line, started string) error {
	s, err := openServer(ctx, conn)
	if err != nil {
		return errors.Join(err, conn.Close())
	}
	defer s.stop()
	if _, err := startThread(ctx, s, map[string]any{"cwd": b.Dir, "ephemeral": true}); err != nil {
		return err
	}
	// Asking for the state of the MCP servers waits for their start.
	asked := s.call(ctx, "mcpServerStatus/list", map[string]any{}, nil)
	if _, err := os.Lstat(started); err == nil {
		return errProbeStarted
	}
	if asked != nil {
		return asked
	}
	var got struct {
		ExitCode int
		Stdout   string
	}
	if err := s.call(ctx, "command/exec", map[string]any{"command": []string{"/bin/sh", "-c", line}, "cwd": b.Dir}, &got); err != nil {
		return err
	}
	return probeResult("a run", got.ExitCode, got.Stdout)
}
