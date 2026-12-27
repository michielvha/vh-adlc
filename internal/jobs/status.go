package jobs

import (
	"cmp"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

// Status is what `vh-adlc jobs status` prints. It holds no text of an issue, a
// prompt, a report or a finding.
type Status struct {
	SchemaVersion int         `json:"schema_version"`
	Version       string      `json:"version"`       // of the installed service, or empty
	Newer         string      `json:"newer_version"` // one that was not taken, or empty
	NewerReason   string      `json:"newer_reason"`
	Jobs          []JobStatus `json:"jobs"`
}

// JobStatus is the newest job of one issue on this host.
type JobStatus struct {
	Repository   string    `json:"repository"`
	Issue        int       `json:"issue"`
	Worker       string    `json:"worker"`
	Request      string    `json:"request"`
	State        string    `json:"state"`
	Step         int       `json:"step"`
	Reason       string    `json:"reason"`
	Branch       string    `json:"branch"`
	Commit       string    `json:"commit"`
	Builder      string    `json:"builder"`
	BuilderModel string    `json:"builder_model"`
	ReviewModel  string    `json:"review_model"`
	Review       string    `json:"review"`
	UpdatedAt    time.Time `json:"updated_at"`
}

// ReadStatus reads the job folders and changes nothing. The status holds every
// folder that could be read, also together with an error about others.
func ReadStatus(dir string) (Status, error) {
	s := Status{SchemaVersion: 1, Jobs: []JobStatus{}}
	entries, err := os.ReadDir(dir)
	if errors.Is(err, fs.ErrNotExist) {
		return s, nil // nothing was ever taken
	}
	if err != nil {
		return s, err
	}
	var bad []error
	for _, e := range entries {
		folder := filepath.Join(dir, e.Name())
		info, err := os.Stat(filepath.Join(folder, jobFile))
		if errors.Is(err, fs.ErrNotExist) {
			continue // a folder that is just being made
		}
		var j *Job
		if err == nil {
			j, err = loadJob(folder)
		}
		if err != nil {
			bad = append(bad, fmt.Errorf("reading %s: %w", e.Name(), err))
			continue
		}
		s.Jobs = append(s.Jobs, j.status(info.ModTime().UTC()))
	}
	slices.SortFunc(s.Jobs, func(a, b JobStatus) int {
		return cmp.Or(cmp.Compare(a.Repository, b.Repository), cmp.Compare(a.Issue, b.Issue))
	})
	return s, errors.Join(bad...)
}

func (j *Job) status(updated time.Time) JobStatus {
	out := JobStatus{
		Repository: j.Repo, Issue: j.Number, Worker: j.Worker, Request: j.Request, Step: j.Steps + j.Rounds,
		Branch: j.Delivery.Branch, Commit: j.Delivery.Commit, Builder: j.Builder.Harness, BuilderModel: j.BuiltBy, ReviewModel: j.ReviewedBy,
		Review: "none", UpdatedAt: updated,
	}
	if j.Stage == stageBuild || j.Stage == stageFix {
		out.Step++
	}
	if j.Reviewed != "" && j.Reviewed == j.Delivery.Commit {
		out.Review = "clean"
		if len(j.Findings) > 0 {
			out.Review = "findings"
		}
	}
	switch {
	case j.Stage == stageDone && j.Ready:
		out.State = "ready"
	case j.Stage == stageDone:
		// What follows the first line is the output of a command.
		out.State = "needs_person"
		out.Reason, _, _ = strings.Cut(j.Reason, "\n")
	case j.Waiting != "":
		out.State = "waiting"
		out.Reason, _, _ = strings.Cut(j.Waiting, "\n")
	case j.Stage == stageReview && !j.Started:
		out.State, out.Reason = "waiting", "for the reviewer"
	case j.Stage == stageReview:
		out.State = "reviewing"
	case j.Stage == stageCheck:
		out.State = "checking"
	default:
		out.State = "building"
	}
	return out
}
