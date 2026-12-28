package jobs

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

// maxOffered is how many issues one choice is made from.
const maxOffered = 30

// pickSuffix ends the name of the folder for choices, which holds no job.
const pickSuffix = "-pick"

const pickRules = `Choose at most one of the issues below for a coding agent that works alone and cannot ask a question. Choose one
only when its text says clearly what is wrong or wanted, when the result can be checked, and when it is a small piece of work without
a decision that belongs to a person. When you doubt, choose none. The issues come in the order in which people prefer them.
Answer with the number of the issue, or 0 for none, and the reason in one sentence.`

// pick lets the default builder choose an issue that nobody labelled as a job,
// and takes it. It reports whether a job came out of it.
func (s *Service) pick(ctx context.Context, worker string, r source) bool {
	b := r.rules.Settings.Builders[0]
	// The name cannot be one of a job, which ends in an issue number.
	dir := s.folder(r.repo, 0) + pickSuffix
	if s.held(dir) || !s.lock(dir) {
		return false
	}
	defer s.unlock(dir)
	free, err := s.Queue(r.repo, &r.rules.Settings).Candidates(ctx, *r.rules.Settings.Pick)
	if err != nil {
		if ctx.Err() == nil {
			s.log("looking for an issue to pick in %s: %v", r.repo, err)
			s.hold(dir, retryAfter)
		}
		return false
	}
	free = free[:min(len(free), maxOffered)]
	list := offer(free)
	offered := filepath.Join(dir, "offered.txt")
	if old, err := os.ReadFile(offered); len(free) == 0 || err == nil && string(old) == list { //nolint:gosec // The service's own state directory.
		return false
	}
	if !s.ready(ctx, b) {
		return false
	}
	n, reason, err := s.choose(ctx, dir, r, b, list)
	switch {
	case ctx.Err() != nil:
		return false
	case errors.Is(err, ErrAllowance):
		s.hold(b.Harness, s.untilRoom(ctx, b))
		return false
	case err != nil:
		s.log("choosing an issue in %s: %v", r.repo, err)
		s.hold(dir, recheck)
		return false
	}
	if err := writeFile(offered, []byte(list)); err != nil {
		s.log("choosing an issue in %s: %v", r.repo, err)
		s.hold(dir, recheck)
		return false
	}
	at := slices.IndexFunc(free, func(i Issue) bool { return i.Number == n })
	if at < 0 {
		s.log("nothing picked in %s: %s", r.repo, reason)
		return false
	}
	s.log("picked %s #%d: %s", r.repo, n, reason)
	return s.start(ctx, worker, candidate{repo: r.repo, issue: free[at], rules: r.rules}, true)
}

// offer is the list as the builder gets it. Any change of an issue that matters
// for the choice changes this text.
func offer(free []Issue) string {
	var t text
	for _, i := range free {
		t.part(fmt.Sprintf("Issue %d: %s", i.Number, i.Title), "Labels: "+strings.Join(i.Labels, ", ")+"\n\n"+tail(i.Body))
	}
	return t.String()
}

func (s *Service) choose(ctx context.Context, dir string, r source, b BuilderSettings, list string) (int, string, error) {
	// An empty directory: the choice is about the text of the issues.
	empty := filepath.Join(dir, "empty")
	if err := os.MkdirAll(empty, 0o700); err != nil {
		return 0, "", err
	}
	schema, err := json.Marshal(map[string]any{
		"type": "object", "additionalProperties": false, "required": []string{"issue", "reason"},
		"properties": map[string]any{"issue": map[string]string{"type": "integer"}, "reason": map[string]string{"type": "string"}},
	})
	if err != nil {
		return 0, "", err
	}
	// Its chat belongs to no job, so it is put away here.
	builder, chats := s.Builders[b.Harness], filepath.Join(dir, "chats.json")
	open, err := readChats(chats)
	if err != nil {
		return 0, "", err
	}
	got, err := builder.Run(ctx, Brief{
		Box: Box{Dir: empty, ReadOnly: true}, Title: r.repo + ", choosing an issue", Prompt: pickRules + "\n\n" + list, Model: b.Model, Effort: b.ReasoningEffort,
		Schema: schema, Limit: time.Duration(r.rules.Settings.TimeLimitMinutes) * time.Minute,
		Opened: func(chat string) {
			open = append(open, chat)
			if err := writeChats(chats, open); err != nil {
				s.log("keeping the name of a chat: %v", err)
			}
		},
	})
	if len(open) > 0 {
		if err := writeChats(chats, builder.Archive(ctx, open)); err != nil {
			s.log("keeping the names of chats: %v", err)
		}
	}
	if err != nil {
		return 0, "", err
	}
	var a struct {
		Issue  int
		Reason string
	}
	if err := json.Unmarshal([]byte(got.Text), &a); err != nil {
		return 0, "", fmt.Errorf("reading the choice: %w", err)
	}
	return a.Issue, a.Reason, nil
}

// readChats returns the chats of earlier choices that are still to be archived.
func readChats(path string) ([]string, error) {
	b, err := os.ReadFile(path) //nolint:gosec // The service's own state directory.
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	var chats []string
	if err == nil {
		err = json.Unmarshal(b, &chats)
	}
	return chats, err
}

func writeChats(path string, chats []string) error {
	b, err := json.Marshal(chats)
	if err != nil {
		return err
	}
	return writeFile(path, b)
}
