package jobs

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/settings"
)

// SettingsPath is where an adopting repository keeps its settings.
const SettingsPath = ".vh-adlc/jobs.yaml"

// The values of Settings.Deliver.
const (
	DeliverBranch      = "branch"
	DeliverPush        = "push"
	DeliverPullRequest = "pull_request"
)

// Labels names the labels a repository uses for its jobs.
type Labels struct {
	Job         string `json:"job"`
	Priority    string `json:"priority"`
	Running     string `json:"running"`
	Ready       string `json:"ready"`
	NeedsPerson string `json:"needs_person"`
}

func defaultLabels() Labels {
	return Labels{Job: "codex", Priority: "codex-priority", Running: "codex-running", Ready: "codex-ready", NeedsPerson: "codex-needs-person"}
}

func (l Labels) all() []string {
	return []string{l.Job, l.Priority, l.Running, l.Ready, l.NeedsPerson}
}

// Pick lets the service choose an open issue itself when no job is left.
type Pick struct {
	Label   string   `json:"label"`
	Exclude []string `json:"exclude"`
}

// Settings is one repository's .vh-adlc/jobs.yaml.
type Settings struct {
	SchemaVersion      int               `json:"schema_version"`
	Labels             Labels            `json:"labels"`
	BranchPrefix       string            `json:"branch_prefix"`
	TimeLimitMinutes   int               `json:"time_limit_minutes"`
	WeeklyLimitPercent int               `json:"weekly_limit_percent"`
	MinFreeGB          int               `json:"min_free_gb"`
	Instructions       string            `json:"instructions"`
	Setup              []string          `json:"setup"`
	Checks             []string          `json:"checks"`
	Env                map[string]string `json:"env"`
	Read               []string          `json:"read"`
	Network            bool              `json:"network"`
	Model              string            `json:"model"`
	ReviewModel        string            `json:"review_model"`
	ReasoningEffort    string            `json:"reasoning_effort"`
	Deliver            string            `json:"deliver"`
	Pick               *Pick             `json:"pick"`
}

// loginPaths are the places under a home directory that hold logins.
var loginPaths = []string{".ssh", ".aws", ".kube", ".docker", ".config/gh", ".config/gcloud", ".netrc", ".git-credentials", ".codex"}

// socketPaths hold local sockets and process environments, which reach the
// host's services and the user's logins.
var socketPaths = []string{"/run", "/var/run", "/proc"}

var (
	branchPrefix = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9._-]*(/[A-Za-z0-9][A-Za-z0-9._-]*)*/$`)
	envName      = regexp.MustCompile(`^[A-Za-z_][A-Za-z0-9_]*$`)
	loginName    = regexp.MustCompile(`(?i)(TOKEN|SECRET|PASSWORD|CREDENTIAL|API_?KEY|PRIVATE_KEY)`)
)

// reservedEnv are the variables the service sets itself.
var reservedEnv = map[string]bool{"HOME": true, "PATH": true, "CODEX_HOME": true, "SSH_AUTH_SOCK": true, "DBUS_SESSION_BUS_ADDRESS": true, "XDG_RUNTIME_DIR": true}

// ParseSettings reads a settings file strictly. Home is the user's home
// directory and logins are further paths that hold one, such as a CODEX_HOME
// outside it. A read path that shows any of them is refused.
func ParseSettings(input []byte, home string, logins ...string) (*Settings, error) {
	rep := settings.Command(bytes.NewReader(input))
	if rep.Result != report.Answered {
		f := rep.Findings[0]
		return nil, fmt.Errorf("%s (line %d)", f.Message, f.Line)
	}
	raw, err := json.Marshal(rep.Data)
	if err != nil {
		return nil, fmt.Errorf("encoding settings: %w", err)
	}
	s := Settings{
		Labels: defaultLabels(), BranchPrefix: "job/", TimeLimitMinutes: 90,
		WeeklyLimitPercent: 80, MinFreeGB: 20, Deliver: DeliverBranch,
	}
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&struct {
		Value *Settings `json:"value"`
	}{&s}); err != nil {
		return nil, fmt.Errorf("reading fields: %w", err)
	}
	if err := s.validate(home, logins); err != nil {
		return nil, err
	}
	return &s, nil
}

func (s *Settings) validate(home string, logins []string) error {
	if s.SchemaVersion != 1 {
		return errors.New("schema_version must be 1")
	}
	seen := map[string]bool{}
	for _, l := range s.Labels.all() {
		if strings.TrimSpace(l) == "" || strings.Contains(l, ",") {
			return fmt.Errorf("label %q is empty or holds a comma", l)
		}
		if seen[strings.ToLower(l)] {
			return fmt.Errorf("label %q is used twice", l)
		}
		seen[strings.ToLower(l)] = true
	}
	switch {
	case !branchPrefix.MatchString(s.BranchPrefix):
		return fmt.Errorf("branch_prefix %q is not a plain path that ends in /", s.BranchPrefix)
	case s.TimeLimitMinutes < 1:
		return errors.New("time_limit_minutes must be at least 1")
	case s.WeeklyLimitPercent < 1 || s.WeeklyLimitPercent > 100:
		return errors.New("weekly_limit_percent must be between 1 and 100")
	case s.MinFreeGB < 0:
		return errors.New("min_free_gb must not be negative")
	case s.Instructions != "" && !filepath.IsLocal(s.Instructions):
		return fmt.Errorf("instructions %q is not a path in the repository", s.Instructions)
	case s.Deliver != DeliverBranch && s.Deliver != DeliverPush && s.Deliver != DeliverPullRequest:
		return fmt.Errorf("deliver %q is not branch, push or pull_request", s.Deliver)
	case s.Pick != nil && strings.TrimSpace(s.Pick.Label) == "":
		return errors.New("pick needs a label")
	}
	for name := range s.Env {
		if !envName.MatchString(name) || reservedEnv[name] || loginName.MatchString(name) {
			return fmt.Errorf("env may not set %q", name)
		}
	}
	for i, p := range s.Read {
		clean, err := readPath(p, home, logins)
		if err != nil {
			return err
		}
		s.Read[i] = clean
	}
	return nil
}

// readPath resolves one read entry and refuses it when it contains, or lies
// in, a place that holds a login.
func readPath(p, home string, logins []string) (string, error) {
	full := p
	if p == "~" || strings.HasPrefix(p, "~/") {
		full = home + p[1:]
	}
	if !filepath.IsAbs(full) {
		return "", fmt.Errorf("read path %q is not absolute and does not start with ~/", p)
	}
	full = filepath.Clean(full)
	hidden := append([]string{}, logins...)
	hidden = append(hidden, socketPaths...)
	for _, l := range loginPaths {
		hidden = append(hidden, filepath.Join(home, l))
	}
	if within(home, full) {
		return "", fmt.Errorf("read path %q holds the home directory", p)
	}
	for _, h := range hidden {
		if within(h, full) || within(full, h) {
			return "", fmt.Errorf("read path %q reaches %s", p, h)
		}
	}
	return full, nil
}

// within reports whether path is dir or lies below it.
func within(path, dir string) bool {
	rel, err := filepath.Rel(dir, path)
	return err == nil && (rel == "." || filepath.IsLocal(rel))
}
