package jobs

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"regexp"
	"strings"
)

// ErrNoVerdict marks a review that ran to its end without a usable answer.
var ErrNoVerdict = errors.New("the review gave no answer in the agreed form")

// ErrOtherModel marks a review by another model than the configured one. A
// client may switch by itself, to a weaker one or to the builder's family.
var ErrOtherModel = errors.New("the review ran on another model")

// reviewSchema is the form of a review.
var reviewSchema = json.RawMessage(`{"type":"object","additionalProperties":false,"required":["findings"],"properties":{"findings":{"type":"array","items":` +
	`{"type":"object","additionalProperties":false,"required":["where","problem"],"properties":{"where":{"type":"string"},"problem":{"type":"string"}}}}}}`)

const reviewForm = `Your last message is your answer, and only this JSON object, without anything around it:
{"findings": [{"where": "file and line, or the part it is about", "problem": "what is wrong, and the evidence"}]}
Without a finding the list is empty.
`

// reviewClient is a Reviewer that runs a program with file-reading tools only,
// in a unit that shows it nothing but the export and its own login.
type reviewClient struct {
	host  Host
	path  string
	args  []string
	env   map[string]string
	login func() (Login, error)
	// known is in what the program answers to --version.
	known *regexp.Regexp
	// read finds the last message and the model in what the program wrote.
	read  func(out []byte) (text, model string, err error)
	model string // the configured one
}

// SignedIn returns an error when there is no login. For one in a keyring only a
// review can tell.
func (c *reviewClient) SignedIn() error {
	_, err := c.login()
	return err
}

// Installed returns the version and the path of the client, or an error when the
// program is not the client it should be.
func (c *reviewClient) Installed(ctx context.Context) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, askLimit)
	defer cancel()
	// With an empty home, as in a review. A client may keep a newer version of
	// itself in the user's home, which no review gets.
	home, err := os.MkdirTemp("", "vh-adlc-client-")
	if err != nil {
		return "", err
	}
	defer func() { _ = discardWorktreeFiles(home) }()
	cmd := exec.CommandContext(ctx, c.path, "--version") //nolint:gosec // The user's own client.
	for name, value := range boxEnv(home) {
		cmd.Env = append(cmd.Env, name+"="+value)
	}
	for name, value := range c.env {
		cmd.Env = append(cmd.Env, name+"="+value)
	}
	out, err := cmd.CombinedOutput()
	if err == nil && !c.known.Match(out) {
		err = errors.New("it is another program")
	}
	if err != nil {
		return "", fmt.Errorf("%s is not a working review client: %w: %s", c.path, err, tail(string(out)))
	}
	version, _, _ := strings.Cut(strings.TrimSpace(string(out)), "\n")
	return strings.TrimSuffix(version, ".") + " at " + c.path, nil
}

// Review implements Reviewer.
func (c *reviewClient) Review(ctx context.Context, b ReviewBrief) (Reviewed, error) {
	login, err := c.login()
	if err != nil {
		return Reviewed{}, err
	}
	var out bytes.Buffer
	problems := tailBuffer{limit: maxOutput}
	err = limited(ctx, b.Limit, func(ctx context.Context) error {
		cmd, err := c.host.Closed(ctx, Program{Dir: b.Dir, Path: c.path, Args: c.args, Env: c.env, Limit: b.Limit}, login)
		if err != nil {
			return err
		}
		// The prompt can be longer than an argument may be.
		cmd.Stdin = strings.NewReader(b.Prompt + "\n" + reviewForm)
		cmd.Stdout, cmd.Stderr = &out, &problems
		return cmd.Run()
	})
	if err != nil {
		said := problems.String()
		if strings.TrimSpace(said) == "" {
			said = out.String()
		}
		return Reviewed{}, fmt.Errorf("%w: %s", err, tail(said))
	}
	text, model, err := c.read(out.Bytes())
	if err != nil {
		return Reviewed{}, err
	}
	if !sameModel(c.model, model) {
		return Reviewed{}, fmt.Errorf("%w: it ran on %q, not on %q", ErrOtherModel, model, c.model)
	}
	findings, err := parseReview(text)
	if err != nil {
		return Reviewed{}, err
	}
	return Reviewed{Findings: findings, Model: model}, nil
}

// parseReview reads the answer strictly, because an answer that is taken for
// "no findings" by mistake would let a bad result pass.
func parseReview(text string) ([]Finding, error) {
	start, end := strings.Index(text, "{"), strings.LastIndex(text, "}")
	if start < 0 || end < start {
		return nil, fmt.Errorf("%w: %s", ErrNoVerdict, tail(text))
	}
	var got struct {
		Findings *[]Finding `json:"findings"`
	}
	dec := json.NewDecoder(strings.NewReader(text[start : end+1]))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&got); err != nil || got.Findings == nil || dec.More() {
		return nil, fmt.Errorf("%w: %s", ErrNoVerdict, tail(text))
	}
	for _, f := range *got.Findings {
		if strings.TrimSpace(f.Problem) == "" {
			return nil, fmt.Errorf("%w: a finding without a problem", ErrNoVerdict)
		}
	}
	return *got.Findings, nil
}
