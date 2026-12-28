package jobs

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"time"
)

const (
	pollEvery  = time.Minute      // how often a free worker looks at GitHub
	retryAfter = time.Minute      // after GitHub or origin could not be reached
	recheck    = 10 * time.Minute // for a builder without room and a failed review
	blindWait  = time.Hour        // for a builder that cannot tell its reset
)

// Queue is the list of one repository. GitHub is the real one.
type Queue interface {
	Paused(ctx context.Context) (bool, error)
	Issues(ctx context.Context, labels ...string) ([]Issue, error)
	Candidates(ctx context.Context, p Pick) ([]Issue, error)
	Take(ctx context.Context, number int, worker string, pick *Pick) (Taken, error)
	Finish(ctx context.Context, number int, request string, ready bool, report string) error
	Closed(ctx context.Context, number int) (bool, error)
}

// Rules are what a repository's default branch says about its jobs.
type Rules struct {
	Settings           Settings
	Instructions       string
	ReviewInstructions string
}

// Service runs the workers and the reviewer of one host.
type Service struct {
	Dir     string   // the job folders
	Repos   []string // in the order that settles a tie
	Workers []string // names that no other host uses

	Rules    func(ctx context.Context, repo string) (Rules, error)
	Queue    func(repo string, s *Settings) Queue
	Tree     func(dir string, j *Job) Tree // dir is the job folder
	Builders map[string]Builder            // those installed on this host
	Reviewer func(r Review) Reviewer
	FreeGB   func() (int, error)
	Log      func(string)
	// Update reports whether a new version waits to take over. Nil means that
	// nobody looks for one.
	Update func(ctx context.Context) bool

	mu    sync.Mutex
	drain bool                 // take nothing new, because a new version waits
	busy  map[string]bool      // folders somebody is working on
	later map[string]time.Time // when a folder or a builder is worth another try
	wake  []chan struct{}
	said  map[string]string // the last trouble logged for a repository or folder
}

// trouble logs why something waits, once for as long as the reason is the same.
// A nil error ends it.
func (s *Service) trouble(key, what string, err error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if err == nil {
		delete(s.said, key)
		return
	}
	line := fmt.Sprintf("%s: %v", what, err)
	if s.said[key] == line {
		return
	}
	if s.said == nil {
		s.said = map[string]string{}
	}
	s.said[key] = line
	s.log("%s", line)
}

func (s *Service) log(format string, args ...any) { s.Log(fmt.Sprintf(format, args...)) }

// ErrUpdate ends Run when a new version waits and the running jobs have ended.
var ErrUpdate = errors.New("a new version is waiting")

// Run works until the context ends, or returns ErrUpdate. Jobs that are cut
// short or wait for something go on at the next start.
func (s *Service) Run(ctx context.Context) error {
	if err := os.MkdirAll(s.Dir, 0o700); err != nil {
		return err
	}
	s.busy, s.later, s.wake, s.drain = map[string]bool{}, map[string]time.Time{}, nil, false
	loop := func(turn, last func() bool) func() {
		wake := make(chan struct{}, 1)
		s.wake = append(s.wake, wake)
		return func() {
			for ctx.Err() == nil {
				if turn() {
					continue
				}
				if s.draining() && last() {
					return
				}
				select {
				case <-ctx.Done():
				case <-wake:
				case <-time.After(pollEvery):
				}
			}
		}
	}
	// The reviewer leaves last, for what the workers still hand to it.
	var workers, reviewer sync.WaitGroup
	building := len(s.Workers)
	review := loop(func() bool { return s.reviewTurn(ctx) }, func() bool {
		s.mu.Lock()
		defer s.mu.Unlock()
		return building == 0
	})
	var work []func()
	for _, w := range s.Workers {
		work = append(work, loop(func() bool { return s.workTurn(ctx, w) }, func() bool { return true }))
	}
	reviewer.Go(review)
	for _, w := range work {
		workers.Go(func() {
			w()
			s.mu.Lock()
			building--
			s.mu.Unlock()
			s.notify()
		})
	}
	watch, stop := context.WithCancel(ctx)
	defer stop()
	if s.Update != nil {
		go s.watch(watch)
	}
	var tidying sync.WaitGroup
	tidying.Go(func() {
		for watch.Err() == nil {
			s.tidy(watch)
			select {
			case <-watch.Done():
			case <-time.After(tidyEvery):
			}
		}
	})
	workers.Wait()
	reviewer.Wait()
	stop()
	tidying.Wait()
	if ctx.Err() == nil {
		return ErrUpdate
	}
	return nil
}

// watch looks for a new version until there is one.
func (s *Service) watch(ctx context.Context) {
	for ctx.Err() == nil {
		if s.Update(ctx) {
			s.mu.Lock()
			s.drain = true
			s.mu.Unlock()
			s.notify()
			return
		}
		select {
		case <-ctx.Done():
		case <-time.After(recheck):
		}
	}
}

func (s *Service) draining() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.drain
}

// notify lets everybody look at the folders again.
func (s *Service) notify() {
	for _, w := range s.wake {
		select {
		case w <- struct{}{}:
		default:
		}
	}
}

// hold keeps a folder or a builder from being tried again for a while.
func (s *Service) hold(what string, d time.Duration) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.later[what] = time.Now().Add(d)
}

func (s *Service) held(what string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return time.Now().Before(s.later[what])
}

// lock reserves a folder within this process.
func (s *Service) lock(dir string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.busy[dir] {
		return false
	}
	s.busy[dir] = true
	return true
}

func (s *Service) unlock(dir string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.busy, dir)
}

func (s *Service) folder(repo string, number int) string {
	return filepath.Join(s.Dir, fmt.Sprintf("%s-%d", strings.ReplaceAll(repo, "/", "--"), number))
}

type openJob struct {
	dir string
	job *Job
}

// open lists the jobs that have not ended, the longest waiting first.
func (s *Service) open() []openJob {
	entries, err := os.ReadDir(s.Dir)
	if err != nil {
		s.log("reading the job folders: %v", err)
		return nil
	}
	var out []openJob
	when := map[string]time.Time{}
	for _, e := range entries {
		dir := filepath.Join(s.Dir, e.Name())
		info, err := os.Stat(filepath.Join(dir, jobFile))
		if errors.Is(err, fs.ErrNotExist) {
			continue // a folder that is just being made
		}
		var j *Job
		if err == nil {
			j, err = loadJob(dir)
		}
		if errors.Is(err, fs.ErrNotExist) {
			continue // just cleared away
		}
		switch {
		case err != nil:
			s.log("%v", err)
		case j.Stage != stageDone && !slices.Contains(s.Repos, j.Repo):
			// This host does not serve the repository now; the job waits.
		case j.Stage != stageDone:
			out = append(out, openJob{dir, j})
			when[dir] = info.ModTime()
		}
	}
	slices.SortStableFunc(out, func(a, b openJob) int { return when[a.dir].Compare(when[b.dir]) })
	return out
}

// owner is the worker that goes on with a job: the one that took it, or the
// first one when the host has fewer workers now.
func (s *Service) owner(j *Job) string {
	if slices.Contains(s.Workers, j.Worker) {
		return j.Worker
	}
	return s.Workers[0]
}

// reviewTurn reviews the job that waits longest and reports whether there was
// something to do. It also delivers, so that a result does not wait for a
// worker that is building.
func (s *Service) reviewTurn(ctx context.Context) bool {
	for _, o := range s.open() {
		if o.job.Stage == stageReview && s.advance(ctx, o.dir, recheck, func(j *Job) bool {
			return j.Stage == stageReview || j.Stage == stageDeliver || j.Stage == stageFinish
		}) {
			return true
		}
	}
	return false
}

// workTurn goes on with a job of this worker, or takes a new one.
func (s *Service) workTurn(ctx context.Context, worker string) bool {
	for _, o := range s.open() {
		if s.owner(o.job) != worker || o.job.Stage == stageReview {
			continue
		}
		if s.advance(ctx, o.dir, retryAfter, func(j *Job) bool { return j.Stage != stageReview && !s.waits(j) }) {
			return true
		}
		// A job that waits for its builder leaves room for the others. One that
		// waits for GitHub or origin does not: the next would wait there too.
		if !s.waits(o.job) {
			return false
		}
	}
	return !s.draining() && s.takeNext(ctx, worker)
}

// waits reports whether the next stage needs a builder that has no allowance.
func (s *Service) waits(j *Job) bool {
	return (j.Stage == stageBuild || j.Stage == stageFix) && s.held(j.Builder.Harness)
}

// advance takes a job through its stages for as long as may says so. It
// reports false when it did nothing.
func (s *Service) advance(ctx context.Context, dir string, retry time.Duration, may func(*Job) bool) bool {
	if s.held(dir) || !s.lock(dir) {
		return false
	}
	moved := false
	defer func() {
		s.unlock(dir)
		// Only for news: a job that waits must not wake its own worker again.
		if moved {
			s.notify()
		}
	}()
	// Somebody else may have moved it since the folders were read.
	j, err := loadJob(dir)
	if err != nil {
		return false
	}
	for j.Stage != stageDone && may(j) {
		if err := s.step(ctx, dir, j); err != nil {
			if ctx.Err() != nil {
				return true
			}
			s.trouble(dir, fmt.Sprintf("%s #%d waits at %s", j.Repo, j.Number, j.Stage), err)
			if errors.Is(err, ErrAllowance) {
				s.hold(j.Builder.Harness, s.untilRoom(ctx, j.Builder))
			} else {
				s.hold(dir, retry)
			}
			return true
		}
		s.trouble(dir, "", nil)
		moved = true
	}
	return moved
}

func (s *Service) step(ctx context.Context, dir string, j *Job) error {
	q := s.Queue(j.Repo, &j.Settings)
	if j.Stage == stageTake {
		return s.take(ctx, q, dir, j)
	}
	b, ok := s.Builders[j.Builder.Harness]
	if !ok && j.Stage != stageReview && j.Stage != stageDeliver && j.Stage != stageFinish {
		return fmt.Errorf("the builder %s is not installed on this host", j.Builder.Harness)
	}
	r := runner{
		dir: dir, job: j, tree: s.Tree(dir, j), builder: b, reviewer: s.Reviewer(j.Settings.Review),
		finish: func(ctx context.Context, j *Job, report string) error {
			return q.Finish(ctx, j.Number, j.Request, j.Ready, report)
		},
	}
	return r.step(ctx)
}

// take claims the issue of a new folder, or finishes a claim that was cut off.
func (s *Service) take(ctx context.Context, q Queue, dir string, j *Job) error {
	var pick *Pick
	if j.Picked {
		pick = j.Settings.Pick
	}
	got, err := q.Take(ctx, j.Number, j.Worker, pick)
	if err != nil {
		if ctx.Err() == nil {
			j.Waiting = err.Error()
			err = errors.Join(err, j.save(dir))
		}
		return err
	}
	j.Waiting = ""
	old := j.Before
	if !got.OK {
		if old != nil {
			if leaves, err := old.leaves(); err != nil {
				return err
			} else if leaves {
				*j = *old
				return j.save(dir)
			}
		}
		j.next(stageDone)
		return os.RemoveAll(dir)
	}
	if old != nil {
		j.Before = nil
		j.Earlier = Earlier{Harness: cmp.Or(old.Builder.Harness, old.Earlier.Harness), Dir: cmp.Or(old.Dir, old.Earlier.Dir)}
	}
	j.Request, j.Title, j.Body = got.Request, got.Issue.Title, got.Issue.Body
	builder, reason := j.Settings.BuilderFor(got.Issue)
	if got.Reason != "" {
		reason = got.Reason
	}
	j.Builder = builder
	if reason != "" {
		j.Reason = "It was not started: " + reason + "."
		j.next(stageFinish)
	} else {
		j.next(stageSetup)
	}
	return j.save(dir)
}

type candidate struct {
	repo  string
	issue Issue
	first bool
	rules Rules
}

// takeNext takes the first waiting job that this host can build now.
func (s *Service) takeNext(ctx context.Context, worker string) bool {
	jobs, open := s.waiting(ctx)
	for _, c := range jobs {
		// A label that names no builder is settled by taking the job: a person
		// gets it back with the reason.
		if b, reason := c.rules.Settings.BuilderFor(c.issue); reason == "" && !s.ready(ctx, b) {
			continue
		}
		if s.start(ctx, worker, c, false) {
			return true
		}
	}
	if len(jobs) > 0 {
		return false
	}
	for _, r := range open {
		if r.rules.Settings.Pick != nil && s.pick(ctx, worker, r) {
			return true
		}
	}
	return false
}

// source is a repository that takes new jobs now.
type source struct {
	repo  string
	rules Rules
}

// waiting lists the jobs of all repositories that take new ones, in the order
// to run them, and those repositories.
func (s *Service) waiting(ctx context.Context) (out []candidate, open []source) {
	for _, repo := range s.Repos {
		if err := s.list(ctx, repo, &out, &open); ctx.Err() == nil {
			s.trouble(repo, repo+" takes no jobs now", err)
		}
	}
	slices.SortStableFunc(out, func(a, b candidate) int {
		if a.first != b.first {
			if a.first {
				return -1
			}
			return 1
		}
		return cmp.Compare(a.issue.Number, b.issue.Number)
	})
	return out, open
}

func (s *Service) list(ctx context.Context, repo string, out *[]candidate, open *[]source) error {
	rules, err := s.Rules(ctx, repo)
	if err != nil {
		return err
	}
	free, err := s.FreeGB()
	if err != nil {
		return err
	}
	if free < rules.Settings.MinFreeGB {
		return fmt.Errorf("%d GB is free and the settings ask for %d", free, rules.Settings.MinFreeGB)
	}
	q := s.Queue(repo, &rules.Settings)
	if paused, err := q.Paused(ctx); err != nil || paused {
		return err
	}
	issues, err := q.Issues(ctx, rules.Settings.Labels.Job)
	if err != nil {
		return err
	}
	*open = append(*open, source{repo, rules})
	for _, i := range Order(issues, rules.Settings.Labels) {
		*out = append(*out, candidate{repo: repo, issue: i, first: i.Has(rules.Settings.Labels.Priority), rules: rules})
	}
	return nil
}

// start makes the folder of a job and claims it. It reports false when another
// worker has it.
func (s *Service) start(ctx context.Context, worker string, c candidate, picked bool) bool {
	dir := s.folder(c.repo, c.issue.Number)
	if !s.lock(dir) {
		return false
	}
	defer s.unlock(dir)
	old, err := loadJob(dir)
	if err == nil && old.Stage != stageDone {
		return false
	}
	j := &Job{
		Repo: c.repo, Number: c.issue.Number, Worker: worker, Picked: picked, Stage: stageTake,
		Settings: c.rules.Settings, Instructions: c.rules.Instructions, ReviewInstructions: c.rules.ReviewInstructions,
	}
	if old != nil {
		j.Chats, j.Before = old.Chats, old
	}
	err = clearFolder(dir) // of an earlier job on the same issue
	if err == nil {
		err = j.save(dir)
	}
	if err == nil {
		err = s.step(ctx, dir, j)
	}
	if err != nil && ctx.Err() == nil {
		s.log("taking %s #%d: %v", c.repo, c.issue.Number, err)
		s.hold(dir, retryAfter)
	}
	return err != nil || j.Stage != stageDone
}

// clearFolder makes a job folder with nothing in it but the file of the job that
// was there. Until the new job's file takes its place, only that one names the
// chats that are not archived yet.
func clearFolder(dir string) error {
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	entries, err := os.ReadDir(dir)
	if err != nil {
		return err
	}
	for _, e := range entries {
		if e.Name() == jobFile {
			continue
		}
		if err := os.RemoveAll(filepath.Join(dir, e.Name())); err != nil {
			return err
		}
	}
	return nil
}

// ready reports whether a builder can take a new job on this host.
func (s *Service) ready(ctx context.Context, b BuilderSettings) bool {
	builder, ok := s.Builders[b.Harness]
	// Only new jobs wait for this one: a job that has begun may go on above the
	// share.
	fresh := "new jobs of " + b.Harness
	if !ok || s.held(b.Harness) || s.held(fresh) {
		return false
	}
	if err := builder.Probe(ctx); err != nil {
		s.log("%s gets no jobs: %v", b.Harness, err)
		s.hold(fresh, recheck)
		return false
	}
	a, err := builder.Allowance(ctx)
	if errors.Is(err, ErrNoAllowance) {
		return true
	}
	room := false
	if err == nil {
		room, _, err = a.Room(b.Share())
	}
	if err != nil {
		s.log("%s gets no jobs: reading its allowance: %v", b.Harness, err)
	}
	if !room {
		s.hold(fresh, recheck)
	}
	return room
}

// untilRoom is how long a builder waits after its allowance ran out during a
// run.
func (s *Service) untilRoom(ctx context.Context, b BuilderSettings) time.Duration {
	a, err := s.Builders[b.Harness].Allowance(ctx)
	if errors.Is(err, ErrNoAllowance) {
		return blindWait
	}
	if err != nil {
		return retryAfter
	}
	if room, until, err := a.Room(100); err == nil && !room {
		return min(max(time.Until(until), retryAfter), recheck)
	}
	return retryAfter
}
