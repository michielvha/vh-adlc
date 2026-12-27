package jobs

import (
	"strings"
	"testing"
)

func TestParseSettingsDefaults(t *testing.T) {
	s, err := ParseSettings([]byte("schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\n"), "/home/u")
	if err != nil {
		t.Fatal(err)
	}
	want := Labels{Job: "codex", Priority: "codex-priority", Running: "codex-running", Ready: "codex-ready", NeedsPerson: "codex-needs-person"}
	if s.Labels != want {
		t.Errorf("labels = %+v, want %+v", s.Labels, want)
	}
	if s.BranchPrefix != "job/" || s.TimeLimitMinutes != 90 || s.WeeklyLimitPercent != 100 || s.MaxSteps != 10 || s.MinFreeGB != 20 {
		t.Errorf("defaults = %+v", s)
	}
	if s.Deliver != DeliverBranch || s.Network || s.Pick != nil {
		t.Errorf("a default publishes, opens the network or picks: %+v", s)
	}
}

func TestParseSettingsKeepsGivenValues(t *testing.T) {
	s, err := ParseSettings([]byte(`schema_version: 1
review: {client: claude, model: claude-opus-5-6}
labels:
  job: agent
weekly_limit_percent: 50
network: true
checks:
  - go test ./...
env:
  GOFLAGS: -mod=readonly
read:
  - ~/go/bin
  - /opt/tool
deliver: pull_request
pick:
  labels: [bug, accepted]
  exclude: [security]
`), "/home/u")
	if err != nil {
		t.Fatal(err)
	}
	if s.Labels.Job != "agent" || s.Labels.Ready != "codex-ready" {
		t.Errorf("a given label replaced the other defaults: %+v", s.Labels)
	}
	if s.WeeklyLimitPercent != 50 || !s.Network || s.Deliver != DeliverPullRequest || s.Env["GOFLAGS"] != "-mod=readonly" {
		t.Errorf("settings = %+v", s)
	}
	if got := strings.Join(s.Read, " "); got != "/home/u/go/bin /opt/tool" {
		t.Errorf("read = %q", got)
	}
	if s.Pick == nil || len(s.Pick.Labels) != 2 || len(s.Pick.Exclude) != 1 {
		t.Errorf("pick = %+v", s.Pick)
	}
}

func TestParseSettingsRefuses(t *testing.T) {
	cases := map[string]string{
		"no version":             "review: {client: copilot, model: claude-opus-5.6}\n",
		"another version":        "schema_version: 2\nreview: {client: copilot, model: claude-opus-5.6}\n",
		"an unknown field":       "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nnetwrok: true\n",
		"an unknown label field": "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nlabels: {jobs: x}\n",
		"a wrong type":           "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nnetwork: yes please\n",
		"merging":                "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\ndeliver: merge\n",
		"two equal labels":       "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nlabels: {ready: codex}\n",
		"equal but for case":     "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nlabels: {ready: Codex}\n",
		"an empty label":         "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nlabels: {job: ''}\n",
		"no review":              "schema_version: 1\n",
		"an unknown client":      "schema_version: 1\nreview: {client: codex, model: claude-opus-5.6}\n",
		"no steps":               "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nmax_steps: 0\n",
		"a pick of a state":      "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\npick: {labels: [Codex-Ready]}\n",
		"review rules outside":   "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nreview_instructions: /etc/x\n",
		"no time limit":          "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\ntime_limit_minutes: 0\n",
		"more than the week":     "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nweekly_limit_percent: 101\n",
		"a branch option":        "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nbranch_prefix: --force\n",
		"a branch space":         "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nbranch_prefix: 'a b/'\n",
		"a pick without label":   "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\npick: {exclude: [x]}\n",
		"env that sets HOME":     "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nenv: {HOME: /home/u}\n",
		"env that sets a token":  "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nenv: {GH_TOKEN: x}\n",
		"an env name":            "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nenv: {'A=B': x}\n",
		"instructions outside":   "schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\ninstructions: ../rules.md\n",
	}
	for name, in := range cases {
		t.Run(name, func(t *testing.T) {
			if s, err := ParseSettings([]byte(in), "/home/u"); err == nil {
				t.Errorf("accepted as %+v", s)
			}
		})
	}
}

// Every read path that would show a command a login is refused, however it is
// spelled.
func TestParseSettingsRefusesLoginPaths(t *testing.T) {
	refused := []string{
		"/", "/home", "/home/u", "~", "~/", "~/.", "~/x/..", "~/.ssh", "~/.ssh/id_ed25519", "~/.aws", "~/.kube/config",
		"~/.docker", "~/.config", "~/.config/gh", "~/.config/gcloud/x", "~/.netrc", "~/.git-credentials", "~/.codex",
		"~/.codex/auth.json", "~/.copilot", "~/.claude/x", "/srv/codex", "/srv/codex/auth.json", "/srv", "relative", "/run", "/run/user/1000", "/proc", "~other/x",
	}
	for _, p := range refused {
		if _, err := ParseSettings([]byte("schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nread: ['"+p+"']\n"), "/home/u", "/srv/codex"); err == nil {
			t.Errorf("read path %q was accepted", p)
		}
	}
	for _, p := range []string{"~/go", "~/.cargo/bin", "~/.sshx", "/opt/tool", "~/.config/tool"} {
		if _, err := ParseSettings([]byte("schema_version: 1\nreview: {client: copilot, model: claude-opus-5.6}\nread: ['"+p+"']\n"), "/home/u", "/srv/codex"); err != nil {
			t.Errorf("read path %q was refused: %v", p, err)
		}
	}
}

// Codex builds with OpenAI models, so none of them may review, and neither may
// a model whose family is not known.
func TestParseSettingsReviewModel(t *testing.T) {
	parse := func(client, model string) error {
		_, err := ParseSettings([]byte("schema_version: 1\nreview: {client: "+client+", model: '"+model+"'}\n"), "/home/u")
		return err
	}
	for _, m := range []string{"claude-opus-5.6", "claude-sonnet-5-6", "Claude-Opus-5.6", "gemini-3-pro", "opus"} {
		if err := parse("copilot", m); err != nil {
			t.Errorf("model %q was refused: %v", m, err)
		}
	}
	for _, m := range []string{"", "auto", "gpt-6.2-sol", "GPT-6", "o5", "codex-mini", "openai/claude-like", "claude", "mystery-1", "--model", "claude-opus-5.6 --allow-all"} {
		if err := parse("copilot", m); err == nil {
			t.Errorf("model %q was accepted", m)
		}
	}
	if err := parse("claude", "gemini-3-pro"); err == nil {
		t.Error("the claude client was given a model it cannot run")
	}
}

func TestEnvFor(t *testing.T) {
	s := Settings{Env: map[string]string{"DB": "test_{worker}", "MODE": "fast"}}
	got := s.EnvFor("13")
	if got["DB"] != "test_13" || got["MODE"] != "fast" || s.Env["DB"] != "test_{worker}" {
		t.Errorf("env = %v, settings = %v", got, s.Env)
	}
}
