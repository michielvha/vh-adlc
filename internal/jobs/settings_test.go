package jobs

import (
	"strings"
	"testing"
)

func TestParseSettingsDefaults(t *testing.T) {
	s, err := ParseSettings([]byte("schema_version: 1\n"), "/home/u")
	if err != nil {
		t.Fatal(err)
	}
	want := Labels{Job: "codex", Priority: "codex-priority", Running: "codex-running", Ready: "codex-ready", NeedsPerson: "codex-needs-person"}
	if s.Labels != want {
		t.Errorf("labels = %+v, want %+v", s.Labels, want)
	}
	if s.BranchPrefix != "job/" || s.TimeLimitMinutes != 90 || s.WeeklyLimitPercent != 80 || s.MinFreeGB != 20 {
		t.Errorf("defaults = %+v", s)
	}
	if s.Deliver != DeliverBranch || s.Network || s.Pick != nil {
		t.Errorf("a default publishes, opens the network or picks: %+v", s)
	}
}

func TestParseSettingsKeepsGivenValues(t *testing.T) {
	s, err := ParseSettings([]byte(`schema_version: 1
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
  label: bug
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
	if s.Pick == nil || s.Pick.Label != "bug" || len(s.Pick.Exclude) != 1 {
		t.Errorf("pick = %+v", s.Pick)
	}
}

func TestParseSettingsRefuses(t *testing.T) {
	cases := map[string]string{
		"no version":             "network: true\n",
		"another version":        "schema_version: 2\n",
		"an unknown field":       "schema_version: 1\nnetwrok: true\n",
		"an unknown label field": "schema_version: 1\nlabels: {jobs: x}\n",
		"a wrong type":           "schema_version: 1\nnetwork: yes please\n",
		"merging":                "schema_version: 1\ndeliver: merge\n",
		"two equal labels":       "schema_version: 1\nlabels: {ready: codex}\n",
		"equal but for case":     "schema_version: 1\nlabels: {ready: Codex}\n",
		"an empty label":         "schema_version: 1\nlabels: {job: ''}\n",
		"no time limit":          "schema_version: 1\ntime_limit_minutes: 0\n",
		"more than the week":     "schema_version: 1\nweekly_limit_percent: 101\n",
		"a branch option":        "schema_version: 1\nbranch_prefix: --force\n",
		"a branch space":         "schema_version: 1\nbranch_prefix: 'a b/'\n",
		"a pick without label":   "schema_version: 1\npick: {exclude: [x]}\n",
		"env that sets HOME":     "schema_version: 1\nenv: {HOME: /home/u}\n",
		"env that sets a token":  "schema_version: 1\nenv: {GH_TOKEN: x}\n",
		"an env name":            "schema_version: 1\nenv: {'A=B': x}\n",
		"instructions outside":   "schema_version: 1\ninstructions: ../rules.md\n",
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
		"~/.codex/auth.json", "/srv/codex", "/srv/codex/auth.json", "/srv", "relative", "/run", "/run/user/1000", "/proc", "~other/x",
	}
	for _, p := range refused {
		if _, err := ParseSettings([]byte("schema_version: 1\nread: ['"+p+"']\n"), "/home/u", "/srv/codex"); err == nil {
			t.Errorf("read path %q was accepted", p)
		}
	}
	for _, p := range []string{"~/go", "~/.cargo/bin", "~/.sshx", "/opt/tool", "~/.config/tool"} {
		if _, err := ParseSettings([]byte("schema_version: 1\nread: ['"+p+"']\n"), "/home/u", "/srv/codex"); err != nil {
			t.Errorf("read path %q was refused: %v", p, err)
		}
	}
}
