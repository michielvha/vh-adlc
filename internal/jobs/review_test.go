package jobs

import (
	"context"
	"encoding/json"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"
)

// closedHost runs a shell script in the place of a review client.
type closedHost struct {
	Host
	script  string
	program Program
	login   Login
}

func (h *closedHost) Closed(ctx context.Context, p Program, l Login) (*exec.Cmd, error) {
	h.program, h.login = p, l
	return exec.CommandContext(ctx, "/bin/sh", "-c", h.script), nil
}

func event(t *testing.T, kind string, data map[string]any) string {
	t.Helper()
	b, err := json.Marshal(map[string]any{"type": kind, "data": data})
	if err != nil {
		t.Fatal(err)
	}
	return string(b) + "\n"
}

func TestReviewWithCopilot(t *testing.T) {
	const verdict = `{"findings":[{"where":"a.go:3","problem":"wrong"}]}`
	h := &closedHost{}
	home := resolvedDir(t)
	c := newCopilot(h, "/opt/client", home, "claude-opus-5.6")
	out := filepath.Join(home, "out")
	plant(t, out, event(t, "assistant.message", map[string]any{"messageId": "1", "content": `{"findings":[]}`, "model": "claude-opus-5.6", "toolRequests": []any{map[string]any{}}})+
		"not json\n"+event(t, "tool.execution_complete", map[string]any{"content": "x"})+
		event(t, "assistant.message", map[string]any{"messageId": "2", "content": verdict[:20], "model": "claude-opus-5.6", "chunkIndex": 0})+
		event(t, "assistant.message", map[string]any{"messageId": "2", "content": verdict[20:], "chunkIndex": 1})+
		`{"type":"result","exitCode":0}`+"\n")
	seen := filepath.Join(home, "seen")
	h.script = "cat > '" + seen + "'; cat '" + out + "'"
	long := strings.Repeat("a long issue ", 20000)
	got, err := c.Review(t.Context(), ReviewBrief{Dir: "/export", Prompt: long, Limit: time.Minute})
	if err != nil || got.Model != "claude-opus-5.6" || !slices.Equal(got.Findings, []Finding{{"a.go:3", "wrong"}}) {
		t.Fatalf("review = %+v, %v", got, err)
	}
	assertRepoFile(t, home, "seen", long+"\n"+reviewForm)
	if h.program.Dir != "/export" || !slices.Contains(h.program.Args, "--available-tools=view,grep,glob") || slices.ContainsFunc(h.program.Args, func(a string) bool { return strings.HasPrefix(a, "--allow") }) {
		t.Errorf("program = %+v", h.program)
	}

	// Without a file the login is in the keyring, and with a token it is not.
	if h.login != (Login{Bus: true}) {
		t.Errorf("login = %+v", h.login)
	}
	state := filepath.Join(home, "config.json")
	for content, bus := range map[string]bool{`{"user":"x"}`: true, `{"token":"gho_fixture"}`: false} {
		plant(t, state, content)
		if l, err := c.login(); err != nil || l != (Login{File: state, Path: ".copilot/config.json", Bus: bus}) {
			t.Errorf("login with %s = %+v, %v", content, l, err)
		}
	}
}

func TestReviewErrors(t *testing.T) {
	say := func(model, text string) string {
		return "cat <<'END'\n" + event(t, "assistant.message", map[string]any{"messageId": "1", "content": text, "model": model}) + "END\n"
	}
	const clean = `{"findings":[]}`
	cases := map[string]struct {
		script string
		is     error // nil for any other
		says   string
	}{
		"not signed in":      {`echo no login >&2; exit 1`, nil, "no login"},
		"fails on output":    {`echo refused; exit 1`, nil, "refused"},
		"no message":         {`echo '{"type":"result"}'`, ErrNoVerdict, ""},
		"prose":              {say("claude-opus-5.6", "All good."), ErrNoVerdict, "All good."},
		"another object":     {say("claude-opus-5.6", `{"verdict":"clean"}`), ErrNoVerdict, ""},
		"no list":            {say("claude-opus-5.6", `{}`), ErrNoVerdict, ""},
		"empty finding":      {say("claude-opus-5.6", `{"findings":[{"where":"a","problem":" "}]}`), ErrNoVerdict, ""},
		"two answers":        {say("claude-opus-5.6", clean+clean), ErrNoVerdict, ""},
		"the wrong family":   {say("gpt-6", clean), ErrOtherModel, "gpt-6"},
		"no model":           {say("", clean), ErrOtherModel, ""},
		"a weaker model":     {say("claude-haiku-5.5", clean), ErrOtherModel, "claude-haiku-5.5"},
		"an unnamed answer":  {say("claude-opus-5.6", "Reading.") + "cat <<'END'\n" + event(t, "assistant.message", map[string]any{"messageId": "2", "content": clean}) + "END\n", ErrOtherModel, ""},
		"another at the end": {say("claude-opus-5.6", "Reading.") + "cat <<'END'\n" + event(t, "assistant.message", map[string]any{"messageId": "2", "content": clean, "model": "gpt-6"}) + "END\n", ErrOtherModel, "gpt-6"},
		"over its time":      {`exec sleep 5`, ErrTimeLimit, ""},
		"failed at the end":  {say("claude-opus-5.6", clean) + "exit 1", nil, ""},
	}
	for name, v := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()
			limit := time.Minute
			if errors.Is(v.is, ErrTimeLimit) {
				limit = -unitGrace + 200*time.Millisecond
			}
			c := newCopilot(&closedHost{script: v.script}, "/opt/client", "/nowhere", "claude-opus-5.6")
			_, err := c.Review(t.Context(), ReviewBrief{Dir: "/export", Limit: limit})
			if err == nil || !strings.Contains(err.Error(), v.says) || v.is != nil && !errors.Is(err, v.is) || v.is == nil && errors.Is(err, ErrNoVerdict) {
				t.Errorf("error = %v", err)
			}
		})
	}
	c := newCopilot(&closedHost{script: say("claude-opus-5.6", "```json\n"+clean+"\n```")}, "/opt/client", "/nowhere", "claude-opus-5.6")
	if got, err := c.Review(t.Context(), ReviewBrief{Limit: time.Minute}); err != nil || len(got.Findings) != 0 {
		t.Errorf("a clean review in a code block = %+v, %v", got, err)
	}
}

func TestSameModel(t *testing.T) {
	for _, c := range []struct {
		configured, served string
		same               bool
	}{
		{"claude-opus-5.6", "claude-opus-5.6", true},
		{"claude-opus-5.6", "claude-opus-5-6-20261101", true},
		{"claude-opus-5-6", "claude-opus-5-6[1m]", true},
		{"Gemini-3-Pro", "gemini-3-pro", true},
		{"opus", "claude-opus-5-6", true},
		{"opus", "claude-haiku-5-5", false},
		{"claude-opus-5.6", "claude-opus-5.5", false},
		{"claude-opus-5", "claude-opus-5.6", false},
		{"claude-opus-5.6", "claude-haiku-5.5", false},
		{"gemini-3-pro", "gemini-3-pro-lite", false},
		{"claude-opus-5.6", "gpt-6", false},
		{"opus", "", false},
	} {
		if got := sameModel(c.configured, c.served); got != c.same {
			t.Errorf("%q served as %q: same = %v", c.configured, c.served, got)
		}
	}
}

func TestReviewWithClaude(t *testing.T) {
	home := resolvedDir(t)
	login := func(end time.Time) {
		b, _ := json.Marshal(map[string]any{"claudeAiOauth": map[string]any{"expiresAt": end.UnixMilli()}})
		plant(t, filepath.Join(home, ".credentials.json"), string(b))
	}
	// The totals of the real client name the requested model whoever answered.
	const totals = `{"type":"result","is_error":false,"result":"x","structured_output":{"findings":[{"where":"a","problem":"b"}]},"modelUsage":{"claude-opus-5-6":{"outputTokens":90}}}`
	said := func(model, tool, parent string) string {
		return `{"type":"assistant","parent_tool_use_id":` + parent + `,"message":{"model":"` + model + `","content":[{"type":"tool_use","name":"` + tool + `"}]}}` + "\n"
	}
	h := &closedHost{script: "cat >/dev/null; cat <<'END'\n" + said("claude-haiku-5-5", "Read", "null") + said("claude-opus-5-6", "StructuredOutput", "null") + totals + "\nEND\n"}
	c := newClaude(h, "/opt/client", home, "opus")
	if _, err := c.Review(t.Context(), ReviewBrief{Limit: time.Minute}); err == nil {
		t.Error("a review started without a login")
	}
	login(time.Now().Add(10 * time.Minute))
	if _, err := c.Review(t.Context(), ReviewBrief{Limit: time.Minute}); err == nil || h.program.Path != "" {
		t.Errorf("a review started with a login that ends soon: %v", err)
	}
	login(time.Now().Add(5 * time.Hour))
	got, err := c.Review(t.Context(), ReviewBrief{Dir: "/export", Limit: time.Minute})
	if err != nil || got.Model != "claude-opus-5-6" || !slices.Equal(got.Findings, []Finding{{"a", "b"}}) {
		t.Errorf("review = %+v, %v", got, err)
	}
	for out, want := range map[string]string{
		said("claude-opus-5-6", "Read", "null") + said("claude-haiku-5-5", "StructuredOutput", "null") + totals:            "claude-haiku-5-5",
		said("claude-haiku-5-5", "StructuredOutput", "null") + said("claude-opus-5-6", "StructuredOutput", `"1"`) + totals: "claude-haiku-5-5",
		said("claude-opus-5-6", "Read", "null") + totals:                                                                   "",
	} {
		if _, model, err := readClaude([]byte(out)); err != nil || model != want {
			t.Errorf("the verdict came from %q, %v, want %q", model, err, want)
		}
	}
	for out, is := range map[string]error{
		`{"type":"result","is_error":true,"result":"limit reached"}`:   nil,
		`{"type":"result","is_error":false,"result":"I cannot do it"}`: ErrNoVerdict,
		said("claude-opus-5-6", "StructuredOutput", "null"):            nil,
		`oops`: nil,
	} {
		if _, _, err := readClaude([]byte(out)); err == nil || errors.Is(err, ErrNoVerdict) != (is != nil) {
			t.Errorf("%s: %v", out, err)
		}
	}
}

func TestReviewClientInstalled(t *testing.T) {
	path := filepath.Join(t.TempDir(), "client")
	for script, ok := range map[string]bool{
		"echo extracting; echo 'GitHub Copilot CLI 1.0.129.'":                 true, // it may say more
		"[ -z \"$(ls -A \"$HOME\")\" ] && echo 'GitHub Copilot CLI 1.0.129.'": true, // the version a review gets
		"[ \"$1\" = --version ] && echo 'GitHub Copilot CLI 1.0.129.'":        true,
		"echo 'GitHub Copilot CLI was not found. Run copilot'; exit 127":      false,
		"echo 'GitHub Copilot CLI was not found. Run copilot to install it'":  false,
	} {
		if err := os.WriteFile(path, []byte("#!/bin/sh\n"+script+"\n"), 0o700); err != nil { //nolint:gosec // It has to be a program.
			t.Fatal(err)
		}
		got, err := newCopilot(nil, path, "/nowhere", "claude-opus-5.6").Installed(t.Context())
		if (err == nil) != ok || ok && (!strings.HasSuffix(got, " at "+path) || strings.Contains(got, ". at")) {
			t.Errorf("%s: %q, %v", script, got, err)
		}
	}
}

func TestNewReviewer(t *testing.T) {
	t.Setenv("PATH", resolvedDir(t))
	for _, harness := range []string{HarnessCopilot, HarnessClaude, "other"} {
		if _, err := NewReviewer(nil, "/home/u", Review{Harness: harness, Model: "opus"}); err == nil {
			t.Errorf("a reviewer %s was found where nothing is installed", harness)
		}
	}
}
