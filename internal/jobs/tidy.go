package jobs

import (
	"context"
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

const (
	tidyEvery   = time.Hour           // how often finished jobs are looked at
	cutOffAfter = time.Hour           // when something half made is a leftover
	keepFolders = 30 * 24 * time.Hour // for a job of a repository that is no longer served
)

// tidy takes away the folders of finished jobs whose issue is closed. A job
// clears everything else away itself, so for that this is only a second try.
func (s *Service) tidy(ctx context.Context) {
	entries, err := os.ReadDir(s.Dir)
	if err != nil {
		return // open says so
	}
	for _, e := range entries {
		dir := filepath.Join(s.Dir, e.Name())
		if ctx.Err() != nil || strings.HasSuffix(dir, pickSuffix) || !s.lock(dir) {
			continue
		}
		err := s.tidyJob(ctx, dir)
		s.unlock(dir)
		if ctx.Err() == nil {
			s.trouble("tidy "+dir, "clearing "+e.Name()+" away", err)
		}
	}
}

func (s *Service) tidyJob(ctx context.Context, dir string) error {
	info, err := os.Stat(filepath.Join(dir, jobFile))
	if errors.Is(err, fs.ErrNotExist) {
		if info, err = os.Stat(dir); err == nil && time.Since(info.ModTime()) > cutOffAfter {
			return os.RemoveAll(dir)
		}
	}
	if err != nil {
		return err
	}
	j, err := loadJob(dir)
	if err != nil || j.Stage != stageDone {
		return nil //nolint:nilerr // open names a folder that cannot be read.
	}
	if b := s.Builders[j.Builder.Harness]; b != nil && len(j.Chats) > 0 {
		if left := b.Archive(ctx, j.Chats); len(left) < len(j.Chats) {
			j.Chats = left
			if err := j.save(dir); err != nil {
				return err
			}
		}
	}
	// Nothing else knows about these.
	if len(j.Chats) > 0 {
		return nil
	}
	if _, err := os.Lstat(j.Dir); j.Dir != "" && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	over := time.Since(info.ModTime()) > keepFolders
	if slices.Contains(s.Repos, j.Repo) {
		if over, err = s.Queue(j.Repo, &j.Settings).Closed(ctx, j.Number); err != nil {
			return err
		}
	}
	if !over {
		return nil
	}
	return os.RemoveAll(dir)
}

// clearCaches removes the caches that neither a worker nor an unfinished job
// uses. They can be filled again.
func (a *App) clearCaches(repos []served, workers []string) error {
	var used []string
	for _, r := range repos {
		for _, w := range workers {
			used = append(used, a.dir("cache", r.folder()+"-"+w))
		}
	}
	jobs, err := os.ReadDir(a.dir("jobs"))
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	for _, e := range jobs {
		j, err := loadJob(a.dir("jobs", e.Name()))
		if errors.Is(err, fs.ErrNotExist) {
			continue
		}
		if err != nil {
			return err // it may be using one
		}
		if j.Stage != stageDone {
			used = append(used, j.Cache)
		}
	}
	caches, err := os.ReadDir(a.dir("cache"))
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	var problems []error
	for _, e := range caches {
		if path := a.dir("cache", e.Name()); !slices.Contains(used, path) {
			problems = append(problems, discardWorktreeFiles(path))
		}
	}
	return errors.Join(problems...)
}

// clearCutOff removes temporary files that a crash left behind. Other commands
// on this host may be using a new one.
func (a *App) clearCutOff() error {
	patterns := []string{"prove-*", ".new-*", "bin/.new-*", "jobs/*/.new-*", "repos/.repo-*"}
	for name := range a.NewBuilder {
		patterns = append(patterns, name+"/probe-*")
	}
	var problems []error
	for _, pattern := range patterns {
		found, err := filepath.Glob(a.dir(pattern))
		problems = append(problems, err)
		for _, path := range found {
			if info, err := os.Lstat(path); err == nil && time.Since(info.ModTime()) > cutOffAfter {
				problems = append(problems, discardWorktreeFiles(path))
			}
		}
	}
	return errors.Join(problems...)
}
