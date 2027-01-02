package jobs

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// maxRounds is how often a result may be fixed before a person decides.
const maxRounds = 2

// maxUnusable is how often a review may end without a verdict.
const maxUnusable = 3

// maxOutput is how much of a command's output, in characters, a prompt or a
// comment holds. The end is kept, because that is where failures are.
const maxOutput = 4000

// stage is what a job does next.
type stage string

const (
	stageTake    stage = "take"
	stageSetup   stage = "setup"
	stageBuild   stage = "build"
	stageCheck   stage = "check"
	stageReview  stage = "review"
	stageFix     stage = "fix"
	stageDeliver stage = "deliver"
	stageFinish  stage = "finish"
	stageDone    stage = "done"
)

// ErrUnreachable marks a failure to reach `origin`. It says nothing about the
// job, so the same step runs again later.
var ErrUnreachable = errors.New("origin cannot be reached")

// Tree is the worktree and the branch of one job. An error other than
// ErrUnreachable is for a person.
type Tree interface {
	// Open makes the worktree, or finds the one that is already there. It is
	// fresh when the branch holds nothing but the default branch.
	Open(ctx context.Context) (p Place, fresh bool, err error)
	// Commit commits everything that changed, if anything did, and returns the
	// branch's last commit.
	Commit(ctx context.Context, message string) (commit string, err error)
	// Dirty reports whether a file that Git tracks or would add has changed.
	Dirty(ctx context.Context) (bool, error)
	// Changed reports whether the branch differs from the default branch.
	Changed(ctx context.Context) (bool, error)
	// Export writes the committed result to the directory "result" and its change
	// to the file "change.diff" beside it, and returns where both are.
	Export(ctx context.Context) (dir string, err error)
	// Deliver puts the branch where the settings say.
	Deliver(ctx context.Context) (Delivery, error)
	// Close removes the worktree, or says where it stays.
	Close(ctx context.Context) (left string, err error)
}

// Place is where a job works on its host.
type Place struct {
	Dir   string `json:"dir"`   // the worktree
	Copy  string `json:"copy"`  // the service's copy of the repository
	Cache string `json:"cache"` // for the tools of the worker's jobs
	Temp  string `json:"temp"`  // a directory of this job in the cache
}

// Delivery is where a result is. It is filled in as far as it is known, also
// together with an error.
type Delivery struct {
	Branch      string `json:"branch"`
	Commit      string `json:"commit"`
	PullRequest string `json:"pull_request"`
}

// Finding is one thing a reviewer found.
type Finding struct {
	Where   string `json:"where"`
	Problem string `json:"problem"`
}

// ReviewBrief is what one review gets.
type ReviewBrief struct {
	Dir    string // the export
	Prompt string
	Limit  time.Duration
}

// Reviewed is the outcome of a review.
type Reviewed struct {
	Findings []Finding
	Model    string // the model that ran
}

// Reviewer reviews a result. An error says nothing about the result, so the
// review runs again later.
type Reviewer interface {
	Review(ctx context.Context, b ReviewBrief) (Reviewed, error)
}

// Check is the outcome of one of the repository's checks.
type Check struct {
	Line    string `json:"line"`
	Problem string `json:"problem"` // empty when it passed
	NotRun  bool   `json:"not_run"` // the host could not start it, which no builder can fix
	Output  string `json:"output"`
}

// Job is one request with everything needed to go on after a restart. The
// settings and the texts are those of its start, so nothing can change them
// while it runs.
type Job struct {
	Repo               string          `json:"repo"`
	Number             int             `json:"number"`
	Request            string          `json:"request"`
	Worker             string          `json:"worker"`
	Title              string          `json:"title"`
	Body               string          `json:"body"`
	Settings           Settings        `json:"settings"`
	Builder            BuilderSettings `json:"builder"`
	Picked             bool            `json:"picked"` // the service chose the issue itself
	Instructions       string          `json:"instructions"`
	ReviewInstructions string          `json:"review_instructions"`

	Stage       stage `json:"stage"`
	Started     bool  `json:"started"`     // the stage was started and has not ended
	Interrupted int   `json:"interrupted"` // how often that happened in this stage
	Place
	Base       string    `json:"base"`  // the default branch's commit at the start
	Fresh      bool      `json:"fresh"` // the branch was new then
	Steps      int       `json:"steps"`
	Rounds     int       `json:"rounds"`
	Reports    []string  `json:"reports"`
	Checks     []Check   `json:"checks"`
	Findings   []Finding `json:"findings"`
	BuiltBy    string    `json:"built_by"`
	ReviewedBy string    `json:"reviewed_by"`
	Reviewed   string    `json:"reviewed"` // the commit of the last review
	Unusable   int       `json:"unusable"` // reviews in a row that ended without a verdict
	Waiting    string    `json:"waiting"`  // why the stage has to run again later

	Ready    bool     `json:"ready"`
	Reason   string   `json:"reason"` // why a person must look
	Delivery Delivery `json:"delivery"`
	Left     string   `json:"left"`  // the worktree that could not be removed
	Chats    []string `json:"chats"` // of its runs, until they are archived

	// Before is the finished job whose folder this one took over. It is kept
	// until the claim stands, because the folder is its again when it does not.
	Before *Job `json:"before,omitempty"`
	// Earlier is what that job left, for a job that never gets as far as
	// having a builder and a worktree itself.
	Earlier Earlier `json:"earlier"`
}

// Earlier names what an earlier job on the same issue left. Its chats are among
// the job's own.
type Earlier struct {
	Harness string `json:"harness"` // the builder of the chats
	Dir     string `json:"dir"`     // the worktree
}

// leaves reports whether something is still there that only the job's folder names.
func (j *Job) leaves() (bool, error) {
	if len(j.Chats) > 0 {
		return true, nil
	}
	for _, dir := range []string{j.Dir, j.Earlier.Dir} {
		if dir == "" {
			continue
		}
		if _, err := os.Lstat(dir); !errors.Is(err, fs.ErrNotExist) {
			return err == nil, err
		}
	}
	return false, nil
}

const jobFile = "job.json"

func loadJob(dir string) (*Job, error) {
	b, err := os.ReadFile(filepath.Join(dir, jobFile)) //nolint:gosec // The service's own state directory.
	if err != nil {
		return nil, err
	}
	var j Job
	if err := json.Unmarshal(b, &j); err != nil {
		return nil, fmt.Errorf("reading %s: %w", dir, err)
	}
	return &j, nil
}

func (j *Job) save(dir string) error {
	b, err := json.MarshalIndent(j, "", "  ")
	if err != nil {
		return err
	}
	return writeFile(filepath.Join(dir, jobFile), b)
}

// writeFile replaces a file as a whole, so a crash leaves the old one or the
// new one.
func writeFile(path string, b []byte) error {
	f, err := os.CreateTemp(filepath.Dir(path), ".new-*")
	if err != nil {
		return err
	}
	_, err = f.Write(b)
	if err == nil {
		err = f.Sync()
	}
	if closed := f.Close(); err == nil {
		err = closed
	}
	if err == nil {
		err = os.Rename(f.Name(), path)
	}
	if err != nil {
		_ = os.Remove(f.Name())
	}
	return err
}

// workerID is the worker's name without the code of its host.
func (j *Job) workerID() string { return j.Worker[strings.LastIndex(j.Worker, "-")+1:] }

func (j *Job) box(network bool) Box {
	return Box{Dir: j.Dir, Copy: j.Copy, Cache: j.Cache, Temp: j.Temp, Read: j.Settings.Read, Env: j.Settings.EnvFor(j.workerID()), Network: network}
}

func (j *Job) limit() time.Duration { return time.Duration(j.Settings.TimeLimitMinutes) * time.Minute }

// next moves the job to another stage.
func (j *Job) next(s stage) { j.Stage, j.Started, j.Interrupted = s, false, 0 }

// person ends the work: what there is gets delivered, and a person decides.
func (j *Job) person(reason string) {
	j.Ready, j.Reason = false, reason
	j.next(stageDeliver)
}

// runner takes one job from stage to stage.
type runner struct {
	dir      string // the job's folder
	job      *Job
	tree     Tree
	builder  Builder
	reviewer Reviewer
	// finish tells GitHub. It may be called again after an error.
	finish func(ctx context.Context, j *Job, report string) error
}

// step does one stage. An error means that the job did not move and the same
// stage has to run again later; whatever is wrong with the job itself ends in a
// comment instead.
func (r *runner) step(ctx context.Context) error {
	j := r.job
	j.Waiting = ""
	// Only these run a model or the repository's commands, so only these can
	// bring the host down.
	risky := j.Stage == stageSetup || j.Stage == stageBuild || j.Stage == stageCheck || j.Stage == stageReview || j.Stage == stageFix
	if risky {
		if j.Started {
			j.Interrupted++
		}
		if j.Interrupted >= 2 {
			j.person(fmt.Sprintf("The job was interrupted twice in the same step (%s).", j.Stage))
			return j.save(r.dir)
		}
		j.Started = true
		if err := j.save(r.dir); err != nil {
			return err
		}
	}
	var err error
	switch j.Stage {
	case stageSetup:
		err = r.setup(ctx)
	case stageBuild:
		err = r.build(ctx)
	case stageCheck:
		err = r.check(ctx)
	case stageReview:
		err = r.review(ctx)
	case stageFix:
		err = r.fix(ctx)
	case stageDeliver:
		err = r.deliver(ctx)
	case stageFinish:
		if err = r.finish(ctx, j, j.report()); err == nil {
			j.next(stageDone)
		}
	case stageDone:
	default:
		return fmt.Errorf("unknown stage %q", j.Stage)
	}
	// The service is stopping. Whatever the stage made of that is not about the
	// job, so the folder keeps what it said before.
	if ctx.Err() != nil {
		return ctx.Err()
	}
	if err != nil {
		j.Started, j.Waiting = false, err.Error()
	}
	return errors.Join(err, j.save(r.dir))
}

// note keeps a prompt or an answer for people. Nothing reads it back.
func (r *runner) note(name, text string) error {
	return os.WriteFile(filepath.Join(r.dir, name), []byte(text), 0o600)
}

func (r *runner) setup(ctx context.Context) error {
	j := r.job
	place, fresh, err := r.tree.Open(ctx)
	if errors.Is(err, ErrUnreachable) {
		return err
	}
	if err != nil {
		j.person("Making the worktree failed: " + err.Error())
		return nil
	}
	j.Place, j.Delivery.Branch = place, fmt.Sprintf("%s%d", j.Settings.BranchPrefix, j.Number)
	for _, c := range r.commands(ctx, j.Settings.Setup, j.Settings.Network || fresh) {
		if c.Problem != "" {
			j.person(fmt.Sprintf("The setup command `%s` failed: %s\n\n%s", c.Line, c.Problem, fence(c.Output)))
			return nil
		}
	}
	j.next(stageBuild)
	return nil
}

// commands runs lines one after another within one time limit.
func (r *runner) commands(ctx context.Context, lines []string, network bool) []Check {
	j := r.job
	var out []Check
	end := time.Now().Add(j.limit())
	for _, line := range lines {
		c := Check{Line: line}
		left := time.Until(end)
		if left <= 0 {
			c.Problem = "not run, because the time limit was reached before"
			out = append(out, c)
			continue
		}
		res, err := r.builder.Command(ctx, Command{Box: j.box(network), Line: line, Limit: left})
		c.Output = tail(res.Output)
		switch {
		case err != nil:
			c.Problem, c.NotRun = err.Error(), !errors.Is(err, ErrTimeLimit)
		case res.Code == 126 || res.Code == 127: // what a shell says for a program it cannot start
			c.Problem, c.NotRun = fmt.Sprintf("a program could not be started (exit code %d)", res.Code), true
		case res.Code != 0:
			c.Problem = fmt.Sprintf("exit code %d", res.Code)
		}
		if errors.Is(err, ErrTimeLimit) {
			end = time.Now()
		}
		out = append(out, c)
	}
	return out
}

// answer is what a builder says at the end of a run.
type answer struct {
	Answer string `json:"answer"`
	Commit string `json:"commit"`
	Report string `json:"report"`
}

func answerSchema(answers ...string) json.RawMessage {
	b, _ := json.Marshal(map[string]any{
		"type": "object", "additionalProperties": false, "required": []string{"answer", "commit", "report"},
		"properties": map[string]any{
			"answer": map[string]any{"type": "string", "enum": answers},
			"commit": map[string]string{"type": "string"},
			"report": map[string]string{"type": "string"},
		},
	})
	return b
}

// run does one run and commits what it changed. It reports false when the job
// went to a person.
func (r *runner) run(ctx context.Context, title, name, prompt string, answers ...string) (answer, bool, error) {
	j := r.job
	b := Brief{
		Box: j.box(j.Settings.Network), Title: fmt.Sprintf("%s #%d, %s", j.Repo, j.Number, title), Prompt: prompt, Model: j.Builder.Model, Effort: j.Builder.ReasoningEffort,
		Schema: answerSchema(answers...), Limit: j.limit(),
		// Saved at once, so that a restart does not lose it. If that fails, the
		// end of the stage saves it.
		Opened: func(chat string) {
			j.Chats = append(j.Chats, chat)
			_ = j.save(r.dir)
		},
	}
	if err := r.note(name+"-prompt.txt", prompt); err != nil {
		return answer{}, false, err
	}
	got, err := r.builder.Run(ctx, b)
	if err != nil {
		if wait := r.wait(ctx, err); wait != nil {
			return answer{}, false, wait
		}
		j.person("The run failed: " + err.Error())
		return answer{}, false, nil
	}
	j.BuiltBy = got.Model
	if err := r.note(name+"-answer.txt", got.Text); err != nil {
		return answer{}, false, err
	}
	var a answer
	if err := json.Unmarshal([]byte(got.Text), &a); err != nil {
		j.person("The run gave no answer in the agreed form.")
		return answer{}, false, nil
	}
	known := false
	for _, x := range answers {
		known = known || a.Answer == x
	}
	j.Reports = append(j.Reports, a.Report)
	switch {
	case !known:
		j.person(fmt.Sprintf("The run gave the unknown answer %q.", a.Answer))
		return answer{}, false, nil
	case a.Answer == "cannot":
		j.person("The builder says it cannot do this. Its report says why.")
		return answer{}, false, nil
	}
	message := strings.TrimSpace(a.Commit)
	if message == "" {
		message = j.Title
	}
	commit, err := r.tree.Commit(ctx, message)
	if err != nil {
		j.person("Committing the work failed: " + err.Error())
		return answer{}, false, nil
	}
	j.Delivery.Commit = commit
	return a, true, nil
}

// wait returns an error when a failed run says nothing about the job: the
// allowance is used up, or nobody can tell now whether it is.
func (r *runner) wait(ctx context.Context, failed error) error {
	if errors.Is(failed, ErrAllowance) {
		return failed
	}
	if errors.Is(failed, ErrTimeLimit) {
		return nil
	}
	a, err := r.builder.Allowance(ctx)
	if errors.Is(err, ErrNoAllowance) {
		return nil
	}
	if err != nil {
		return fmt.Errorf("reading the allowance after a failed run: %w", err)
	}
	// The whole allowance, not the share: above the share a run still works.
	room, _, err := a.Room(100)
	if err != nil {
		return fmt.Errorf("reading the allowance after a failed run: %w", err)
	}
	if !room {
		return fmt.Errorf("%w: %w", ErrAllowance, failed)
	}
	return nil
}

func (r *runner) build(ctx context.Context) error {
	j := r.job
	n := j.Steps + 1
	a, ok, err := r.run(ctx, fmt.Sprintf("step %d", n), fmt.Sprintf("%d-build", n), j.buildPrompt(), "done", "continue", "cannot")
	if err != nil || !ok {
		return err
	}
	j.Steps = n
	if a.Answer == "continue" {
		if n >= j.Settings.MaxSteps {
			j.person(fmt.Sprintf("The work was not done after %d steps, the most this repository allows.", n))
			return nil
		}
		j.next(stageBuild)
		return nil
	}
	j.next(stageCheck)
	return nil
}

func (r *runner) check(ctx context.Context) error {
	j := r.job
	// Also after a fix round, which may have undone everything.
	if changed, err := r.tree.Changed(ctx); err != nil {
		j.person("Reading the change failed: " + err.Error())
		return nil
	} else if !changed {
		j.person("The builder says it is done but changed nothing.")
		return nil
	}
	j.Checks = r.commands(ctx, j.Settings.Checks, j.Settings.Network)
	for _, c := range j.Checks {
		if c.NotRun {
			j.person(fmt.Sprintf("The check `%s` cannot run on this host: %s. Install what it needs there, or name its directory in the setting `read`.", c.Line, c.Problem))
			return nil
		}
	}
	dirty, err := r.tree.Dirty(ctx)
	if err != nil {
		j.person("Looking for changed files after the checks failed: " + err.Error())
		return nil
	}
	if dirty {
		j.Checks = append(j.Checks, Check{Line: "no changed files after the checks", Problem: "a check changed files that are not in the commit"})
	}
	j.next(stageReview)
	return nil
}

func (r *runner) review(ctx context.Context) error {
	j := r.job
	dir, err := r.tree.Export(ctx)
	if err != nil {
		j.person("Exporting the result for the review failed: " + err.Error())
		return nil
	}
	prompt := j.reviewPrompt()
	name := fmt.Sprintf("%d-review", j.Rounds+1)
	if err := r.note(name+"-prompt.txt", prompt); err != nil {
		return err
	}
	got, err := r.reviewer.Review(ctx, ReviewBrief{Dir: dir, Prompt: prompt, Limit: j.limit()})
	if errors.Is(err, ErrNoVerdict) || errors.Is(err, ErrOtherModel) || errors.Is(err, ErrTimeLimit) {
		// Unlike a reviewer that is away, this one used its allowance.
		if j.Unusable++; j.Unusable >= maxUnusable {
			j.person(fmt.Sprintf("The review failed %d times: %v", j.Unusable, err))
			return nil
		}
	}
	if err != nil {
		return fmt.Errorf("reviewing %s #%d: %w", j.Repo, j.Number, err)
	}
	j.Unusable = 0
	j.Findings, j.ReviewedBy, j.Reviewed = got.Findings, got.Model, j.Delivery.Commit
	failed := j.failedChecks()
	switch {
	case len(got.Findings) == 0 && len(failed) == 0:
		j.Ready = true
		j.next(stageDeliver)
	case j.Rounds >= maxRounds:
		j.person(fmt.Sprintf("After %d fix rounds, %d findings and %d failed checks are left.", j.Rounds, len(got.Findings), len(failed)))
	default:
		j.next(stageFix)
	}
	return nil
}

func (r *runner) fix(ctx context.Context) error {
	j := r.job
	n := j.Rounds + 1
	_, ok, err := r.run(ctx, fmt.Sprintf("fix %d", n), fmt.Sprintf("%d-fix", n), j.fixPrompt(), "done", "cannot")
	if err != nil || !ok {
		return err
	}
	j.Rounds = n
	j.next(stageCheck)
	return nil
}

func (r *runner) deliver(ctx context.Context) error {
	j := r.job
	problem := func(what string, err error) {
		j.Ready = false
		j.Reason = strings.TrimSpace(j.Reason + "\n\n" + what + ": " + err.Error())
	}
	// Without a worktree there is nothing to deliver.
	if j.Dir != "" {
		if !j.Ready {
			if _, err := r.tree.Commit(ctx, "Unfinished: "+j.Title); err != nil {
				problem("Committing the unfinished work failed", err)
			}
		}
		d, err := r.tree.Deliver(ctx)
		if errors.Is(err, ErrUnreachable) {
			return err
		}
		j.Delivery = d
		if err != nil {
			problem("Delivering the result failed", err)
		}
		if j.Left, err = r.tree.Close(ctx); err != nil {
			problem("Removing the worktree failed", err)
		}
	}
	if len(j.Chats) > 0 && r.builder != nil {
		j.Chats = r.builder.Archive(ctx, j.Chats)
	}
	j.next(stageFinish)
	return nil
}

func (j *Job) failedChecks() []Check {
	var out []Check
	for _, c := range j.Checks {
		if c.Problem != "" {
			out = append(out, c)
		}
	}
	return out
}

// tail keeps the end of a long output.
func tail(s string) string {
	r := []rune(strings.TrimSpace(strings.ToValidUTF8(s, "?")))
	if len(r) <= maxOutput {
		return string(r)
	}
	return "(the start was cut off)\n" + string(r[len(r)-maxOutput:])
}

// fence quotes text in a code block that the text itself cannot close.
func fence(s string) string {
	if s == "" {
		return ""
	}
	mark := "```"
	for strings.Contains(s, mark) {
		mark += "`"
	}
	return mark + "\n" + s + "\n" + mark
}
