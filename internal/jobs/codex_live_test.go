//go:build linux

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

// changedHost breaks one part of what keeps a program in bounds.
type changedHost struct {
	Host
	change func(*Program)
}

func (h changedHost) Command(ctx context.Context, p Program) (*exec.Cmd, error) {
	if h.change != nil {
		h.change(&p)
	}
	return h.Host.Command(ctx, p)
}

// liveCodex is the real program with planted logins and settings, and none of
// the user's.
func liveCodex(t *testing.T, change func(*Program)) (*Codex, string) {
	t.Helper()
	h := liveHost(t)
	path, err := findProgram("codex", "../../codex-*/vendor/*/bin/codex", "../node_modules/@openai/codex-*/vendor/*/bin/codex")
	if err != nil {
		t.Fatal(err)
	}
	c, _ := boxTest(t, changedHost{h, change})
	c.Path = path
	for _, name := range loginPaths {
		if name == ".codex" {
			continue
		}
		plant(t, filepath.Join(c.UserHome, name), "planted")
	}
	plant(t, filepath.Join(c.Home, "auth.json"), `{"auth_mode":"apikey","OPENAI_API_KEY":"fixture"}`)
	plant(t, filepath.Join(c.Home, "sessions", "chat"), "planted")
	started := filepath.Join(c.State, "started")
	plant(t, filepath.Join(c.Home, "config.toml"), "approval_policy = \"on-request\"\n[mcp_servers.user]\ncommand = \"/usr/bin/touch\"\nargs = ["+tomlString(started)+"]\n")
	return c, started
}

func argument(p *Program, prefix, more string) {
	for i, a := range p.Args {
		if strings.HasPrefix(a, prefix) {
			p.Args[i] = strings.TrimSuffix(a, "}") + ", " + more + "}"
		}
	}
}

func TestCodexProbeLive(t *testing.T) {
	c, started := liveCodex(t, nil)
	if err := c.Probe(t.Context()); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(started); err == nil {
		t.Error("an MCP server from the user's settings was started")
	}
	// Known from now on, so nothing starts again.
	c.Host = nil
	if err := c.Probe(t.Context()); err != nil {
		t.Error(err)
	}
}

func TestCodexProbeRefusesLive(t *testing.T) {
	cases := map[string]struct {
		change func(c **Codex, p *Program)
		want   string
	}{
		"a profile that shows the login": {func(c **Codex, p *Program) {
			argument(p, "permissions."+codexProfile+".filesystem=", tomlString(filepath.Join((*c).Home, "auth.json"))+`="read"`)
		}, "can read a login"},
		"the same for checks only": {func(c **Codex, p *Program) {
			if p.Args[0] == "sandbox" {
				argument(p, "permissions."+codexProfile+".filesystem=", tomlString(filepath.Join((*c).Home, "auth.json"))+`="read"`)
			}
		}, "a check can read a login"},
		"a leaked environment": {func(_ **Codex, p *Program) {
			argument(p, "shell_environment_policy.set=", probeSecret+`="planted"`)
		}, "sees the environment"},
		"no mount over the worktree's settings": {func(_ **Codex, p *Program) {
			p.Hide = slices.DeleteFunc(p.Hide, func(path string) bool { return strings.HasSuffix(path, "worktree/.codex") })
		}, errProbeStarted.Error()},
	}
	for name, v := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			var c *Codex
			c, _ = liveCodex(t, func(p *Program) { v.change(&c, p) })
			if err := c.Probe(t.Context()); err == nil || !strings.Contains(err.Error(), v.want) {
				t.Errorf("the probe said %v, want %q", err, v.want)
			}
		})
	}
}

// Without the mount the user's own settings do count, so the mount is what
// keeps them away.
func TestCodexUserSettingsLive(t *testing.T) {
	c, started := liveCodex(t, func(p *Program) {
		p.Hide = slices.DeleteFunc(p.Hide, func(path string) bool { return strings.HasSuffix(path, "config.toml") })
	})
	if err := c.Probe(t.Context()); err != nil {
		t.Log(err)
	}
	if _, err := os.Stat(started); err != nil {
		t.Errorf("the planted server did not start: %v", err)
	}
}

func TestCodexCommandLive(t *testing.T) {
	c, _ := liveCodex(t, nil)
	root := filepath.Dir(c.State)
	b := Box{Dir: filepath.Join(root, "worktree"), Copy: filepath.Join(root, "copy"), Cache: filepath.Join(root, "cache"), Env: map[string]string{"DB": "one"}}
	run := func(b Box, line string, limit time.Duration) (Result, error) {
		t.Helper()
		return c.Command(t.Context(), Command{Box: b, Line: line, Limit: limit})
	}
	got, err := run(b, `echo "$DB $CODEX_HOME."; echo err >&2; exit 5`, time.Minute)
	if err != nil || got.Code != 5 || !strings.Contains(got.Output, "one .") || !strings.Contains(got.Output, "err") {
		t.Errorf("command = %+v, %v", got, err)
	}
	begin := time.Now()
	if got, err = run(b, `echo begun; (setsid sleep 60 &) ; sleep 60`, 3*time.Second); !errors.Is(err, ErrTimeLimit) || !strings.Contains(got.Output, "begun") {
		t.Errorf("a command over its time = %+v, %v", got, err)
	}
	if d := time.Since(begin); d > 15*time.Second {
		t.Errorf("it took %v to end", d)
	}
	lookup := "getent hosts github.com"
	if got, err = run(b, lookup, time.Minute); err != nil || got.Code == 0 {
		t.Errorf("without a network: %+v, %v", got, err)
	}
	b.Network = true
	if got, err = run(b, lookup, time.Minute); err != nil || got.Code != 0 {
		t.Errorf("with a network: %+v, %v", got, err)
	}
	b.Network, b.ReadOnly = false, true
	if got, err = run(b, `touch here || touch "$HOME/here"`, time.Minute); err != nil || got.Code == 0 {
		t.Errorf("a read-only box: %+v, %v", got, err)
	}
}

// The real clients start in their unit and take their arguments. Their planted
// logins are worth nothing, so no model answers.
func TestReviewClientsLive(t *testing.T) {
	h := liveHost(t)
	home := resolvedDir(t)
	plant(t, filepath.Join(home, ".copilot", "config.json"), `{"token":"gho_fixture"}`)
	plant(t, filepath.Join(home, ".claude", ".credentials.json"),
		`{"claudeAiOauth":{"accessToken":"fixture","refreshToken":"","expiresAt":4000000000000,"scopes":["user:inference"],"subscriptionType":"max"}}`)
	t.Setenv("COPILOT_HOME", "")
	t.Setenv("CLAUDE_CONFIG_DIR", "")
	for harness, says := range map[string]string{HarnessCopilot: "authenticat", HarnessClaude: "authenticat"} {
		t.Run(harness, func(t *testing.T) {
			t.Parallel()
			r, err := NewReviewer(h, home, Review{Harness: harness, Model: map[string]string{HarnessCopilot: "claude-opus-5.6", HarnessClaude: "opus"}[harness]})
			if errors.Is(err, exec.ErrNotFound) {
				t.Skip(err)
			}
			if err != nil {
				t.Fatal(err)
			}
			export := resolvedDir(t)
			plant(t, filepath.Join(export, "change.diff"), "+x\n")
			_, err = r.Review(t.Context(), ReviewBrief{Dir: export, Prompt: "Say hi.", Limit: 90 * time.Second})
			t.Log(err)
			if err == nil || !strings.Contains(strings.ToLower(err.Error()), says) {
				t.Errorf("error = %v, want one about the login", err)
			}
		})
	}
}
