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
	return Labels{
		Job: "agent-job", Priority: "agent-job-priority", Running: "agent-job-running",
		Ready: "agent-job-ready", NeedsPerson: "agent-job-needs-person",
	}
}

func (l Labels) all() []string {
	return []string{l.Job, l.Priority, l.Running, l.Ready, l.NeedsPerson}
}

// builder is the label that gives a job to one builder.
func (l Labels) builder(harness string) string { return l.Job + ":" + harness }

// Pick lets the service choose an open issue itself when no job is left.
type Pick struct {
	Labels  []string `json:"labels"` // in order of preference
	Exclude []string `json:"exclude"`
}

// The harnesses the service knows. Only codex may build.
const (
	HarnessCodex   = "codex"
	HarnessCopilot = "copilot"
	HarnessClaude  = "claude"
)

// BuilderSettings is one entry of the builders a repository uses.
type BuilderSettings struct {
	Harness            string `json:"harness"`
	Model              string `json:"model"`
	ReasoningEffort    string `json:"reasoning_effort"`
	WeeklyLimitPercent *int   `json:"weekly_limit_percent"`
}

// Share is the part of the weekly allowance, in percent, that jobs may use.
func (b BuilderSettings) Share() int {
	if b.WeeklyLimitPercent == nil {
		return 100
	}
	return *b.WeeklyLimitPercent
}

// Review names the harness and the model that review every result.
type Review struct {
	Harness string `json:"harness"`
	Model   string `json:"model"`
}

// Settings is one repository's .vh-adlc/jobs.yaml.
type Settings struct {
	SchemaVersion      int               `json:"schema_version"`
	Builders           []BuilderSettings `json:"builders"` // the first is the default
	Review             Review            `json:"review"`
	Labels             Labels            `json:"labels"`
	BranchPrefix       string            `json:"branch_prefix"`
	TimeLimitMinutes   int               `json:"time_limit_minutes"`
	MaxSteps           int               `json:"max_steps"`
	MinFreeGB          int               `json:"min_free_gb"`
	Instructions       string            `json:"instructions"`
	ReviewInstructions string            `json:"review_instructions"`
	Setup              []string          `json:"setup"`
	Checks             []string          `json:"checks"`
	Env                map[string]string `json:"env"`
	Read               []string          `json:"read"`
	Network            bool              `json:"network"`
	Deliver            string            `json:"deliver"`
	WritersOnly        bool              `json:"writers_only"`
	Pick               *Pick             `json:"pick"`
}

// loginPaths are the places under a home directory that hold logins.
var loginPaths = []string{".ssh", ".aws", ".kube", ".docker", ".copilot", ".claude", ".config/gh", ".config/gcloud", ".netrc", ".git-credentials", ".codex"}

// socketPaths hold local sockets and process environments, which reach the
// host's services and the user's logins.
var socketPaths = []string{"/run", "/var/run", "/proc"}

var (
	branchPrefix = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9._-]*(/[A-Za-z0-9][A-Za-z0-9._-]*)*/$`)
	envName      = regexp.MustCompile(`^[A-Za-z_][A-Za-z0-9_]*$`)
	// Families other than the builder's. Codex, the only builder so far, uses
	// OpenAI models. A name that matches none of these is refused, so a new one is
	// added here on purpose.
	claudeModel = regexp.MustCompile(`(?i)^(claude-(fable|opus|sonnet|haiku)-[a-z0-9.-]+|fable|opus|sonnet|haiku)$`)
	otherModel  = regexp.MustCompile(`(?i)^gemini-[a-z0-9.-]+$`)
	loginName   = regexp.MustCompile(`(?i)(TOKEN|SECRET|PASSWORD|CREDENTIAL|API_?KEY|PRIVATE_KEY)`)
)

// reservedEnv are the variables the service sets itself.
var reservedEnv = map[string]bool{
	"HOME": true, "PATH": true, "LANG": true, "TMPDIR": true, "XDG_CACHE_HOME": true,
	"CODEX_HOME": true, "XDG_RUNTIME_DIR": true, "SSH_AUTH_SOCK": true, "DBUS_SESSION_BUS_ADDRESS": true,
}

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
		MaxSteps: 10, MinFreeGB: 20, Deliver: DeliverBranch,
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
	if err := validateBuilders(s.Builders); err != nil {
		return err
	}
	if err := s.Review.validate(); err != nil {
		return err
	}
	seen := map[string]bool{}
	for _, l := range s.Labels.all() {
		if strings.TrimSpace(l) == "" || strings.Contains(l, ",") {
			return fmt.Errorf("label %q is empty or holds a comma", l)
		}
		if seen[strings.ToLower(l)] {
			return fmt.Errorf("label %q is used twice", l)
		}
		if strings.HasPrefix(strings.ToLower(l), strings.ToLower(s.Labels.builder(""))) {
			return fmt.Errorf("label %q would name a builder", l)
		}
		seen[strings.ToLower(l)] = true
	}
	switch {
	case !branchPrefix.MatchString(s.BranchPrefix):
		return fmt.Errorf("branch_prefix %q is not a plain path that ends in /", s.BranchPrefix)
	case s.TimeLimitMinutes < 1:
		return errors.New("time_limit_minutes must be at least 1")
	case s.MaxSteps < 1:
		return errors.New("max_steps must be at least 1")
	case s.MinFreeGB < 0:
		return errors.New("min_free_gb must not be negative")
	case s.Deliver != DeliverBranch && s.Deliver != DeliverPush && s.Deliver != DeliverPullRequest:
		return fmt.Errorf("deliver %q is not branch, push or pull_request", s.Deliver)
	case s.Pick != nil && len(s.Pick.Labels) == 0:
		return errors.New("pick needs labels")
	}
	for _, p := range []string{s.Instructions, s.ReviewInstructions} {
		if p != "" && !filepath.IsLocal(p) {
			return fmt.Errorf("instructions %q is not a path in the repository", p)
		}
	}
	if s.Pick != nil {
		for _, l := range s.Pick.Labels {
			if strings.TrimSpace(l) == "" || seen[strings.ToLower(l)] {
				return fmt.Errorf("pick may not use the label %q", l)
			}
		}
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

func validateBuilders(builders []BuilderSettings) error {
	if len(builders) == 0 {
		return errors.New("builders needs at least one entry")
	}
	seen := map[string]bool{}
	for _, b := range builders {
		switch {
		case b.Harness != HarnessCodex:
			return fmt.Errorf("%q is not proven as a builder; only %s is", b.Harness, HarnessCodex)
		case seen[b.Harness]:
			return fmt.Errorf("builder %s is listed twice", b.Harness)
		case b.Share() < 1 || b.Share() > 100:
			return errors.New("weekly_limit_percent must be between 1 and 100")
		}
		seen[b.Harness] = true
	}
	return nil
}

func (r Review) validate() error {
	switch r.Harness {
	case HarnessCopilot:
		if !claudeModel.MatchString(r.Model) && !otherModel.MatchString(r.Model) {
			return fmt.Errorf("review model %q is not from a known family other than the builder's", r.Model)
		}
	case HarnessClaude:
		if !claudeModel.MatchString(r.Model) {
			return fmt.Errorf("review model %q is not a model claude runs", r.Model)
		}
	default:
		return fmt.Errorf("review needs the harness %s or %s", HarnessCopilot, HarnessClaude)
	}
	return nil
}

// EnvFor returns the variables for one worker, with {worker} filled in by its ID.
func (s *Settings) EnvFor(worker string) map[string]string {
	out := make(map[string]string, len(s.Env))
	for name, v := range s.Env {
		out[name] = strings.ReplaceAll(v, "{worker}", worker)
	}
	return out
}
