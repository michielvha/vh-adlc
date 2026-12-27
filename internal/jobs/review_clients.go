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

// NewReviewer returns the reviewer that the settings name.
func NewReviewer(h Host, userHome string, r Review) (Reviewer, error) {
	switch r.Harness {
	case HarnessCopilot:
		path, err := findProgram(HarnessCopilot, "../copilot-*/copilot", "node_modules/@github/copilot-*/copilot")
		if err != nil {
			return nil, err
		}
		return newCopilot(h, path, cmp.Or(os.Getenv("COPILOT_HOME"), filepath.Join(userHome, ".copilot")), r.Model), nil
	case HarnessClaude:
		path, err := findProgram(HarnessClaude, "../claude-code-*/claude", "node_modules/@anthropic-ai/claude-code-*/claude")
		if err != nil {
			return nil, err
		}
		return newClaude(h, path, cmp.Or(os.Getenv("CLAUDE_CONFIG_DIR"), filepath.Join(userHome, ".claude")), r.Model), nil
	}
	return nil, fmt.Errorf("no reviewer is known as %q", r.Harness)
}

var gitHubToken = regexp.MustCompile(`\b(gh[a-z]_|github_pat_)`)

func newCopilot(h Host, path, home, model string) *reviewClient {
	return &reviewClient{
		host: h, path: path,
		args: []string{
			"--model", model, "--available-tools=view,grep,glob", "--no-ask-user", "--no-custom-instructions", "--disable-builtin-mcps",
			"--disallow-temp-dir", "--no-auto-update", "--no-color", "--output-format", "json",
		},
		env: map[string]string{"COPILOT_AUTO_UPDATE": "false"},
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
		read: readCopilot,
		may:  func(model string) bool { return claudeModel.MatchString(model) || otherModel.MatchString(model) },
	}
}

// readCopilot finds the last message among the events, one on each line.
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
			"--no-session-persistence", "--output-format", "json", "--json-schema", string(reviewSchema),
		},
		env: map[string]string{"DISABLE_AUTOUPDATER": "1", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"},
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
		read: readClaude,
		may:  claudeModel.MatchString,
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

func readClaude(out []byte) (string, string, error) {
	var got struct {
		IsError    bool            `json:"is_error"`
		Result     string          `json:"result"`
		Structured json.RawMessage `json:"structured_output"`
		Models     map[string]struct {
			OutputTokens int `json:"outputTokens"`
		} `json:"modelUsage"`
	}
	if err := json.Unmarshal(out, &got); err != nil {
		return "", "", fmt.Errorf("reading the review: %w", err)
	}
	if got.IsError {
		return "", "", fmt.Errorf("the review client failed: %s", tail(got.Result))
	}
	if len(got.Structured) == 0 {
		return "", "", fmt.Errorf("%w: %s", ErrNoVerdict, tail(got.Result))
	}
	// A small model may do side work, such as a title.
	model, most := "", -1
	for name, use := range got.Models {
		if use.OutputTokens > most || use.OutputTokens == most && strings.Compare(name, model) < 0 {
			model, most = name, use.OutputTokens
		}
	}
	return string(got.Structured), model, nil
}
