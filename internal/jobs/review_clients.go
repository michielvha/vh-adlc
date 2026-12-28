package jobs

import (
	"bytes"
	"cmp"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

var gitHubToken = regexp.MustCompile(`\b(gh[a-z]_|github_pat_)`)

// modelSuffix is what may follow the name of the same model: the date of its
// release and the size of its context.
var modelSuffix = regexp.MustCompile(`^(-\d{8})?(\[\w+\])?$`)

// sameModel compares names as clients write them: one has claude-opus-5.6 where
// another has claude-opus-5-6. A bare "opus" is any Opus.
func sameModel(configured, served string) bool {
	plain := strings.NewReplacer(".", "-")
	want, got := plain.Replace(strings.ToLower(configured)), plain.Replace(strings.ToLower(served))
	if !strings.Contains(want, "-") {
		return strings.HasPrefix(got, "claude-"+want+"-")
	}
	rest, ok := strings.CutPrefix(got, want)
	return ok && modelSuffix.MatchString(rest)
}

func newCopilot(h Host, path, home, model string) *reviewClient {
	return &reviewClient{
		host: h, path: path,
		args: []string{
			"--model", model, "--available-tools=view,grep,glob", "--no-ask-user", "--no-custom-instructions", "--disable-builtin-mcps",
			"--disallow-temp-dir", "--no-auto-update", "--no-color", "--output-format", "json",
		},
		env:   map[string]string{"COPILOT_AUTO_UPDATE": "false"},
		known: regexp.MustCompile(`GitHub Copilot CLI v?\d`),
		login: func() (Login, error) {
			// This file names the account. The token is in it only on a host
			// without a keyring.
			state := filepath.Join(home, "config.json")
			b, err := os.ReadFile(state) //nolint:gosec // The user's own login.
			if errors.Is(err, os.ErrNotExist) {
				return Login{Bus: true}, nil
			}
			if err != nil {
				return Login{}, err
			}
			if state, err = filepath.EvalSymlinks(state); err != nil {
				return Login{}, err
			}
			return Login{File: state, Path: ".copilot/config.json", Bus: !gitHubToken.Match(b)}, nil
		},
		read:  readCopilot,
		model: model,
	}
}

// readCopilot finds the last message among the events, one on each line, and the
// model that this message names. Not every message names one, and what an
// earlier message names says nothing about the last.
func readCopilot(out []byte) (string, string, error) {
	var text, id, model string
	for line := range bytes.Lines(out) {
		var e struct {
			Type string
			Data struct {
				MessageID    string
				ChunkIndex   int
				Content      string
				Model        string
				ToolRequests []json.RawMessage
			}
		}
		if json.Unmarshal(line, &e) != nil || e.Type != "assistant.message" {
			continue
		}
		if e.Data.MessageID != id {
			model = ""
		}
		model = cmp.Or(e.Data.Model, model)
		switch {
		case e.Data.ChunkIndex > 0 && e.Data.MessageID == id:
			text += e.Data.Content
		case len(e.Data.ToolRequests) > 0:
			text = "" // it goes on, so this was not the answer
		default:
			text = e.Data.Content
		}
		id = e.Data.MessageID
	}
	if text == "" {
		return "", "", fmt.Errorf("%w: no last message", ErrNoVerdict)
	}
	return text, model, nil
}

func newClaude(h Host, path, home, model string) *reviewClient {
	return &reviewClient{
		host: h, path: path,
		args: []string{
			"--print", "--restricted", "--model", model, "--tools", "Read,Grep,Glob", "--strict-mcp-config", "--disable-slash-commands",
			"--no-session-persistence", "--output-format", "stream-json", "--verbose", "--json-schema", string(reviewSchema),
		},
		known: regexp.MustCompile(`\d \(Claude Code\)`),
		env:   map[string]string{"DISABLE_AUTOUPDATER": "1", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"},
		login: func() (Login, error) {
			file, err := filepath.EvalSymlinks(filepath.Join(home, ".credentials.json"))
			if err != nil {
				return Login{}, fmt.Errorf("looking for the review login: %w", err)
			}
			if err := claudeLoginHolds(file, time.Now().Add(time.Hour)); err != nil {
				return Login{}, err
			}
			return Login{File: file, Path: ".claude/.credentials.json"}, nil
		},
		read:  readClaude,
		model: model,
	}
}

// claudeLoginHolds refuses a login that ends soon. The client would renew it,
// but it cannot save the new one from its unit, and the old one may be gone then.
func claudeLoginHolds(file string, until time.Time) error {
	b, err := os.ReadFile(file) //nolint:gosec // The user's own login.
	if err != nil {
		return err
	}
	var got struct {
		OAuth struct {
			ExpiresAt int64 `json:"expiresAt"` // milliseconds
		} `json:"claudeAiOauth"`
	}
	if err := json.Unmarshal(b, &got); err != nil {
		return errors.New("the review login cannot be read") // without the content
	}
	if end := time.UnixMilli(got.OAuth.ExpiresAt); end.Before(until) {
		return fmt.Errorf("the review login ends at %s; using claude once on this host renews it", end.Format(time.RFC3339))
	}
	return nil
}

// readClaude finds the result among the events, one on each line, and the model
// that wrote it. The totals in the result do not tell: they count everything
// for the model that was asked for, also when another one answered.
func readClaude(out []byte) (string, string, error) {
	type result struct {
		IsError    bool            `json:"is_error"`
		Result     string          `json:"result"`
		Structured json.RawMessage `json:"structured_output"`
	}
	var got *result
	var model string
	for line := range bytes.Lines(out) {
		var e struct {
			Type    string  `json:"type"`
			Parent  *string `json:"parent_tool_use_id"` // set for an agent that the reviewer started
			Message struct {
				Model   string `json:"model"`
				Content []struct{ Type, Name string }
			} `json:"message"`
			result
		}
		// An event of another kind can have other fields under these names.
		if json.Unmarshal(line, &e) != nil {
			continue
		}
		switch {
		case e.Type == "result":
			got = &e.result
		case e.Type == "assistant" && e.Parent == nil:
			for _, c := range e.Message.Content {
				if c.Type == "tool_use" && c.Name == "StructuredOutput" {
					model = e.Message.Model
				}
			}
		}
	}
	switch {
	case got == nil:
		return "", "", fmt.Errorf("reading the review: the client gave no result: %s", tail(string(out)))
	case got.IsError:
		return "", "", fmt.Errorf("the review client failed: %s", tail(got.Result))
	case len(got.Structured) == 0:
		return "", "", fmt.Errorf("%w: %s", ErrNoVerdict, tail(got.Result))
	}
	return string(got.Structured), model, nil
}
