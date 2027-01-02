package jobs

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"regexp"
	"runtime"
	"slices"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"

	"github.com/michielvha/vh-adlc/internal/report"
)

const (
	serviceFile = "service.json"
	checkLimit  = 10 * time.Minute // for a start check of another version
	trialTime   = time.Minute      // after which a new version has shown that it works
	rescuePause = 10 * time.Minute // before a service that keeps failing starts again
)

const jobsUsage = "jobs needs one of install, update, uninstall, status and serve"

// Config is what the service was installed with.
type Config struct {
	Checkouts []string `json:"checkouts"`
	Workers   []string `json:"workers"`
	NoUpdate  bool     `json:"no_auto_update"`
}

func (c Config) args() []string {
	var out []string
	for _, r := range c.Checkouts {
		out = append(out, "--repo", r)
	}
	for _, w := range c.Workers {
		out = append(out, "--worker", w)
	}
	if c.NoUpdate {
		out = append(out, "--no-auto-update")
	}
	return out
}

// App is one start of `vh-adlc jobs`.
type App struct {
	Home    string // the user's
	Version string
	Unit    string // the service's own unit, empty in a terminal
	Log     func(string)

	NewHost     func(ctx context.Context, state, instance, unit string) (Host, error)
	NewBuilder  map[string]func(h Host, userHome, state string, log func(string)) (Builder, error)
	NewReviewer func(h Host, userHome string, r Review) (Reviewer, error)
	NewGitHub   func(repo string, l Labels) *GitHub
	Binary      func() (string, error) // the program that runs this

	mu       sync.Mutex
	prepared map[string]bool // repositories with their settings that are ready for jobs
	reviews  string          // the review client that was logged last
}

// Run answers `vh-adlc jobs` and returns the exit code.
func Run(ctx context.Context, args []string, stdout io.Writer, version string) int {
	ctx, stop := signal.NotifyContext(ctx, syscall.SIGTERM)
	defer stop()
	home, err := os.UserHomeDir()
	if err == nil {
		home, err = filepath.EvalSymlinks(home)
	}
	if err != nil {
		return say(stdout, report.Error, nil, err)
	}
	a := &App{
		Home: home, Version: version, Unit: os.Getenv("VH_ADLC_JOBS_UNIT"),
		// systemd adds the time.
		Log:     func(line string) { _, _ = fmt.Fprintln(os.Stderr, line) },
		NewHost: NewHost, NewBuilder: builders, NewReviewer: NewReviewer, NewGitHub: NewGitHub, Binary: os.Executable,
	}
	return a.Run(ctx, args, stdout)
}

func say(w io.Writer, result report.Result, data any, err error) int {
	rep := report.New("jobs", result)
	rep.Data = data
	if err != nil {
		code := "jobs"
		if result == report.Usage {
			code = report.CodeUsage
		}
		rep.Add(report.Finding{Code: code, Message: err.Error()})
	}
	if err := rep.Write(w); err != nil {
		return report.Error.ExitCode()
	}
	return result.ExitCode()
}

// Run answers one subcommand.
func (a *App) Run(ctx context.Context, args []string, stdout io.Writer) int {
	if len(args) == 0 {
		return say(stdout, report.Usage, nil, errors.New(jobsUsage))
	}
	name, c, err := args[0], Config{}, error(nil)
	switch name {
	case "install", "serve", "check":
		c, err = parseConfig(args[1:])
	case "update", "uninstall", "status", "format", "rescue":
		if len(args) > 1 {
			err = fmt.Errorf("%s takes no arguments", name)
		}
	default:
		err = errors.New(jobsUsage)
	}
	if err != nil {
		return say(stdout, report.Usage, nil, err)
	}
	var data any
	switch name {
	case "install":
		err = a.install(ctx, c)
	case "update":
		if c, err = a.installed(); err == nil {
			err = a.install(ctx, c)
		}
	case "uninstall":
		err = a.uninstall(ctx)
	case "status":
		return a.status(ctx, stdout)
	case "serve":
		err = a.serve(ctx, c)
	case "check":
		err = a.check(ctx, c)
	case "rescue":
		err = a.rescue(ctx)
	case "format":
		data = map[string]int{"format": Format}
	}
	if err != nil {
		return say(stdout, report.Error, nil, err)
	}
	return say(stdout, report.Answered, data, nil)
}

type list []string

func (l *list) String() string { return strings.Join(*l, ",") }

func (l *list) Set(v string) error {
	*l = append(*l, v)
	return nil
}

var workerName = regexp.MustCompile(`^[A-Za-z0-9_]{1,20}$`)

func parseConfig(args []string) (Config, error) {
	var c Config
	fs := flag.NewFlagSet("jobs", flag.ContinueOnError)
	fs.SetOutput(io.Discard)
	fs.Var((*list)(&c.Checkouts), "repo", "a checkout of a repository to serve (repeatable)")
	fs.Var((*list)(&c.Workers), "worker", "the ID of a worker (repeatable)")
	fs.BoolVar(&c.NoUpdate, "no-auto-update", false, "stay on this version")
	if err := fs.Parse(args); err != nil {
		return c, err
	}
	if fs.NArg() > 0 {
		return c, fmt.Errorf("unexpected argument %q", fs.Arg(0))
	}
	if len(c.Checkouts) == 0 {
		return c, errors.New("--repo is needed, with a checkout of a repository to serve")
	}
	for i, r := range c.Checkouts {
		abs, err := filepath.Abs(r)
		if err != nil {
			return c, err
		}
		c.Checkouts[i] = abs
	}
	if len(c.Workers) == 0 {
		c.Workers = []string{"1"}
	}
	for i, w := range c.Workers {
		if !workerName.MatchString(w) {
			return c, fmt.Errorf("the worker ID %q may only have letters, digits and _", w)
		}
		if slices.Contains(c.Workers[:i], w) {
			return c, fmt.Errorf("the worker ID %q is given twice", w)
		}
	}
	return c, nil
}

func (a *App) dir(parts ...string) string {
	return filepath.Join(append([]string{a.Home, ".local", "state", "vh-adlc", "jobs"}, parts...)...)
}

// code is the random name of this host, which its workers have in front.
func (a *App) code() (string, error) {
	path := a.dir("host")
	b, err := os.ReadFile(path) //nolint:gosec // The service's own state.
	if err == nil {
		if code := strings.TrimSpace(string(b)); workerName.MatchString(code) {
			return code, nil
		}
		return "", fmt.Errorf("%s does not hold the code of this host", path)
	}
	if !errors.Is(err, fs.ErrNotExist) {
		return "", err
	}
	random := make([]byte, 4)
	if _, err := rand.Read(random); err != nil {
		return "", err
	}
	code := hex.EncodeToString(random)
	return code, writeFile(path, []byte(code+"\n"))
}

func (a *App) installed() (Config, error) {
	var c Config
	b, err := os.ReadFile(a.dir(serviceFile))
	if errors.Is(err, fs.ErrNotExist) {
		return c, errors.New("the service is not installed on this host")
	}
	if err != nil {
		return c, err
	}
	return c, json.Unmarshal(b, &c)
}

// host makes the state directory and shows that this system keeps a job in
// bounds. It asks GitHub nothing.
func (a *App) host(ctx context.Context) (Host, string, error) {
	if err := os.MkdirAll(a.dir(), 0o700); err != nil {
		return nil, "", err
	}
	if real, err := filepath.EvalSymlinks(a.dir()); err != nil || real != a.dir() {
		return nil, "", errors.Join(err, fmt.Errorf("the state directory %s goes through a symbolic link", a.dir()))
	}
	code, err := a.code()
	if err != nil {
		return nil, "", err
	}
	h, err := a.NewHost(ctx, a.dir(), code, a.Unit)
	if err != nil {
		return nil, "", err
	}
	return h, code, nil
}

func (a *App) prove(ctx context.Context, h Host) error {
	if err := Prove(ctx, h, a.dir()); err != nil {
		return fmt.Errorf("this host does not end a job with everything it started: %w", err)
	}
	return nil
}

// served is one repository of the service.
type served struct {
	name string // owner/name
	repo *Repo
}

func (s served) folder() string { return strings.ReplaceAll(s.name, "/", "--") }

var originName = regexp.MustCompile(`[/:]([A-Za-z0-9][A-Za-z0-9-]*)/([A-Za-z0-9_.-]+?)(\.git)?/?$`)

func (a *App) repos(ctx context.Context, c Config) ([]served, error) {
	var out []served
	for _, checkout := range c.Checkouts {
		url, err := repoOutput(ctx, checkout, false, "remote", "get-url", "origin")
		if err != nil {
			return nil, fmt.Errorf("reading the origin of %s: %w", checkout, err)
		}
		m := originName.FindStringSubmatch(url)
		if m == nil {
			return nil, fmt.Errorf("the origin of %s is not a repository on GitHub", checkout)
		}
		s := served{name: m[1] + "/" + m[2]}
		if slices.ContainsFunc(out, func(o served) bool { return strings.EqualFold(o.name, s.name) }) {
			return nil, fmt.Errorf("%s is given twice", s.name)
		}
		if s.repo, err = OpenRepo(ctx, a.dir("repos", s.folder()+".git"), checkout); err != nil {
			return nil, fmt.Errorf("opening %s: %w", s.name, err)
		}
		out = append(out, s)
	}
	return out, nil
}

// rules reads what a repository's default branch says now.
func (a *App) rules(ctx context.Context, s served) (Rules, error) {
	commit, err := s.repo.Refresh(ctx)
	if err != nil {
		return Rules{}, err
	}
	b, err := s.repo.ReadFile(ctx, commit, SettingsPath)
	if err != nil {
		return Rules{}, fmt.Errorf("reading %s of the default branch: %w", SettingsPath, err)
	}
	set, err := ParseSettings(b, a.Home, append(loginDirs(a.Home), a.dir())...)
	if err != nil {
		return Rules{}, fmt.Errorf("%s: %w", SettingsPath, err)
	}
	r := Rules{Settings: *set}
	for path, into := range map[string]*string{set.Instructions: &r.Instructions, set.ReviewInstructions: &r.ReviewInstructions} {
		if path == "" {
			continue
		}
		b, err := s.repo.ReadFile(ctx, commit, path)
		if err != nil {
			return Rules{}, fmt.Errorf("reading the instructions %s: %w", path, err)
		}
		*into = string(b)
	}
	return r, nil
}

func (a *App) builders(h Host) (map[string]Builder, map[string]error) {
	found, missing := map[string]Builder{}, map[string]error{}
	for name, make := range a.NewBuilder {
		b, err := make(h, a.Home, a.dir(name), a.Log)
		if err != nil {
			missing[name] = err
			continue
		}
		found[name] = b
	}
	return found, missing
}

func (a *App) gitHub(repo string, s *Settings) *GitHub {
	g := a.NewGitHub(repo, s.Labels)
	g.WritersOnly = s.WritersOnly
	return g
}

// check does the whole start without taking a job.
func (a *App) check(ctx context.Context, c Config) error {
	h, _, err := a.host(ctx)
	if err != nil {
		return err
	}
	if err := a.prove(ctx, h); err != nil {
		return err
	}
	repos, err := a.repos(ctx, c)
	if err != nil {
		return err
	}
	found, missing := a.builders(h)
	probed := map[string]bool{}
	for _, s := range repos {
		r, err := a.rules(ctx, s)
		if err != nil {
			return fmt.Errorf("%s: %w", s.name, err)
		}
		if err := a.gitHub(s.name, &r.Settings).MayWrite(ctx); err != nil {
			return fmt.Errorf("%s: %w", s.name, err)
		}
		var why []error
		usable := false
		for _, b := range r.Settings.Builders {
			if found[b.Harness] == nil {
				why = append(why, fmt.Errorf("%s: %w", b.Harness, missing[b.Harness]))
				continue
			}
			if !probed[b.Harness] {
				if err := found[b.Harness].Probe(ctx); err != nil {
					return fmt.Errorf("%s: %w", b.Harness, err)
				}
				probed[b.Harness] = true
			}
			usable = true
		}
		if !usable {
			return fmt.Errorf("%s: no builder of its settings is installed on this host: %w", s.name, errors.Join(why...))
		}
		review, err := a.NewReviewer(h, a.Home, r.Settings.Review)
		if err != nil {
			return fmt.Errorf("%s: the reviewer: %w", s.name, err)
		}
		if l, ok := review.(interface{ SignedIn() error }); ok {
			if err := l.SignedIn(); err != nil {
				return fmt.Errorf("%s: the reviewer: %w", s.name, err)
			}
		}
		if err := a.clientWorks(ctx, review); err != nil {
			return fmt.Errorf("%s: the reviewer: %w", s.name, err)
		}
	}
	return nil
}

// clientWorks returns an error when the review client is not a working one. A
// missing login or allowance is no reason to stop building.
func (a *App) clientWorks(ctx context.Context, r Reviewer) error {
	c, ok := r.(interface {
		Installed(context.Context) (string, error)
	})
	if !ok {
		return nil
	}
	client, err := c.Installed(ctx)
	if err == nil && client != a.reviews {
		a.reviews = client
		a.Log("reviews use " + client)
	}
	return err
}

// prepare does what a repository needs once before its first job: its labels
// exist, and there is a client that can review.
func (a *App) prepare(ctx context.Context, h Host, repo string, s *Settings) error {
	key, err := json.Marshal([]any{repo, s.Labels, s.Builders, s.Review})
	if err != nil {
		return err
	}
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.prepared[string(key)] {
		return nil
	}
	r, err := a.NewReviewer(h, a.Home, s.Review)
	if err == nil {
		err = a.clientWorks(ctx, r)
	}
	if err != nil {
		return fmt.Errorf("the reviewer: %w", err)
	}
	if err := a.gitHub(repo, s).MakeLabels(ctx, s.Builders); err != nil {
		return fmt.Errorf("making the labels: %w", err)
	}
	if a.prepared == nil {
		a.prepared = map[string]bool{}
	}
	a.prepared[string(key)] = true
	return nil
}

func (a *App) updater(c Config) *Updater {
	cache := os.Getenv("XDG_CACHE_HOME")
	if !filepath.IsAbs(cache) {
		cache = filepath.Join(a.Home, ".cache")
	}
	run := func(ctx context.Context, binary string, args ...string) ([]byte, error) {
		ctx, cancel := context.WithTimeout(ctx, checkLimit)
		defer cancel()
		out, err := exec.CommandContext(ctx, binary, append([]string{"jobs"}, args...)...).Output() //nolint:gosec // Only a verified binary gets here.
		if err != nil {
			return nil, fmt.Errorf("%w: %s", err, tail(string(out)))
		}
		return out, nil
	}
	return &Updater{
		Dir: a.dir("bin"), Version: a.Version, Locks: pluginLocks(a.Home), Cache: filepath.Join(cache, "vh-adlc", "bin"), Platform: runtime.GOOS + "_" + runtime.GOARCH,
		Format: func(ctx context.Context, binary string) (int, error) {
			out, err := run(ctx, binary, "format")
			if err != nil {
				return 0, err
			}
			var got struct{ Data struct{ Format int } }
			if err := json.Unmarshal(out, &got); err != nil {
				return 0, err
			}
			return got.Data.Format, nil
		},
		Check: func(ctx context.Context, binary string) error {
			_, err := run(ctx, binary, append([]string{"check"}, c.args()...)...)
			return err
		},
	}
}

func (a *App) install(ctx context.Context, c Config) error {
	if err := a.check(ctx, c); err != nil {
		return err
	}
	h, _, err := a.host(ctx)
	if err != nil {
		return err
	}
	binary, err := a.Binary()
	if err != nil {
		return err
	}
	if err := os.MkdirAll(a.dir("bin"), 0o700); err != nil {
		return err
	}
	if err := a.updater(c).Put(binary); err != nil {
		return fmt.Errorf("copying the binary: %w", err)
	}
	b, err := json.MarshalIndent(c, "", "  ")
	if err != nil {
		return err
	}
	if err := writeFile(a.dir(serviceFile), b); err != nil {
		return err
	}
	env := map[string]string{}
	for _, name := range serviceEnv {
		if v := os.Getenv(name); v != "" {
			env[name] = v
		}
	}
	return h.Install(ctx, Daemon{
		Path: a.dir("bin", currentBinary), Args: append([]string{"jobs", "serve"}, c.args()...), Env: env,
		Rescue: []string{a.dir("bin", previousBinary), "jobs", "rescue"},
	})
}

func (a *App) uninstall(ctx context.Context) error {
	h, _, err := a.host(ctx)
	if err != nil {
		return err
	}
	if err := h.Remove(ctx); err != nil {
		return err
	}
	if err := os.Remove(a.dir(serviceFile)); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	// Unless one runs in a terminal.
	if lockFile(a.dir("lock")) != nil {
		return nil
	}
	return a.clearCaches(nil, nil)
}

// rescue runs in the previous binary, after the service failed several times.
func (a *App) rescue(ctx context.Context) error {
	h, _, err := a.host(ctx)
	if err != nil {
		return err
	}
	restored, err := a.updater(Config{}).Restore()
	if err != nil {
		a.Log("bringing the previous version back: " + err.Error())
	}
	if !restored {
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(rescuePause):
		}
	}
	return h.Start(ctx)
}

func (a *App) status(ctx context.Context, stdout io.Writer) int {
	st, err := ReadStatus(a.dir("jobs"))
	if err != nil {
		a.Log(err.Error())
	}
	u := a.updater(Config{})
	if out, err := exec.CommandContext(ctx, a.dir("bin", currentBinary), "--version").Output(); err == nil { //nolint:gosec // The service's own binary.
		st.Version = strings.TrimSpace(strings.TrimPrefix(string(out), "vh-adlc "))
	}
	if up, err := u.State(); err != nil {
		a.Log(err.Error())
	} else {
		st.Newer, st.NewerReason = up.Version, up.Reason
	}
	enc := json.NewEncoder(stdout)
	enc.SetEscapeHTML(false)
	if err := enc.Encode(st); err != nil {
		return report.Error.ExitCode()
	}
	return 0
}

func (a *App) serve(ctx context.Context, c Config) error {
	h, code, err := a.host(ctx)
	if err != nil {
		return err
	}
	if err := lockFile(a.dir("lock")); err != nil {
		return err
	}
	if err := h.Stop(ctx); err != nil {
		return err
	}
	if err := a.prove(ctx, h); err != nil {
		return err
	}
	repos, err := a.repos(ctx, c)
	if err != nil {
		return err
	}
	if err := errors.Join(a.clearCaches(repos, c.Workers), a.clearCutOff()); err != nil {
		a.Log("clearing leftovers away: " + err.Error())
	}
	u := a.updater(c)
	s := a.service(h, code, c, repos, u)
	if a.Unit != "" {
		go func() {
			select {
			case <-ctx.Done():
			case <-time.After(trialTime):
				if err := u.Confirm(); err != nil {
					a.Log(err.Error())
				}
			}
		}()
	}
	a.Log(fmt.Sprintf("version %s serves %s with %d workers", a.Version, strings.Join(s.Repos, ", "), len(s.Workers)))
	for {
		err := s.Run(ctx)
		if !errors.Is(err, ErrUpdate) {
			return err
		}
		switched, err := u.Switch(ctx)
		if err != nil {
			a.Log("switching to a new version: " + err.Error())
		}
		if switched {
			a.Log("a new version takes over")
			return nil // and the host starts it
		}
	}
}

func (a *App) service(h Host, code string, c Config, repos []served, u *Updater) *Service {
	byName := map[string]served{}
	s := &Service{
		Dir: a.dir("jobs"), Log: a.Log,
		FreeGB: func() (int, error) { return freeGB(a.dir()) },
		Rules: func(ctx context.Context, repo string) (Rules, error) {
			r, err := a.rules(ctx, byName[repo])
			if err == nil {
				err = a.prepare(ctx, h, repo, &r.Settings)
			}
			return r, err
		},
		Queue: func(repo string, set *Settings) Queue { return a.gitHub(repo, set) },
		Tree: func(dir string, j *Job) Tree {
			r := byName[j.Repo]
			return &jobTree{
				repo: r.repo, job: j, dir: dir,
				place: Place{
					Dir: a.dir("worktrees", r.folder()+"-"+strconv.Itoa(j.Number)), Copy: r.repo.dir,
					Cache: a.dir("cache", r.folder()+"-"+j.workerID()),
					Temp:  a.dir("cache", r.folder()+"-"+j.workerID(), "tmp-"+strconv.Itoa(j.Number)),
				},
				propose: func(ctx context.Context, j *Job, branch string) (string, error) {
					return a.gitHub(j.Repo, &j.Settings).Propose(ctx, j.Number, j.Title, branch)
				},
			}
		},
		Reviewer: func(r Review) Reviewer {
			found, err := a.NewReviewer(h, a.Home, r)
			if err != nil {
				return noReviewer{err}
			}
			return found
		},
	}
	for _, r := range repos {
		byName[r.name] = r
		s.Repos = append(s.Repos, r.name)
	}
	for _, w := range c.Workers {
		s.Workers = append(s.Workers, code+"-"+w)
	}
	var missing map[string]error
	s.Builders, missing = a.builders(h)
	for name, err := range missing {
		a.Log(fmt.Sprintf("the builder %s is not used: %v", name, err))
	}
	if a.Unit != "" && !c.NoUpdate {
		s.Update = func(ctx context.Context) bool {
			ok, err := u.Find(ctx)
			if err != nil && ctx.Err() == nil {
				a.Log("looking for a new version: " + err.Error())
			}
			return ok
		}
	}
	return s
}

// noReviewer is a reviewer that is not there now.
type noReviewer struct{ err error }

func (n noReviewer) Review(context.Context, ReviewBrief) (Reviewed, error) {
	return Reviewed{}, n.err
}
