package jobs

import (
	"bufio"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"maps"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"
)

const (
	codexSection   = "Agent jobs"
	displayTimeout = 10 * time.Second
	askLimit       = time.Minute
	serverGrace    = 10 * time.Second // for a server to end by itself
)

// Codex is the Builder that runs `codex app-server`, one server for each run, so
// that the app on the host lists every run as a chat.
type Codex struct {
	Host     Host
	Path     string // the program itself, not a script that starts it
	Home     string // the Codex directory, with its login
	UserHome string
	State    string // a directory of its own
	Log      func(string)

	section sync.Mutex // so that workers do not make the section twice
	probing sync.Mutex
	proven  string // the version whose probe passed
}

// NewCodex finds the Codex of the user. State is made when it is missing.
func NewCodex(h Host, userHome, state string, log func(string)) (*Codex, error) {
	path, err := findProgram(HarnessCodex, "../../codex-*/vendor/*/bin/codex", "../node_modules/@openai/codex-*/vendor/*/bin/codex")
	if err != nil {
		return nil, err
	}
	home := CodexHome(userHome)
	if _, err := os.Stat(home); err != nil {
		return nil, fmt.Errorf("looking for the Codex login: %w", err)
	}
	if err := os.MkdirAll(state, 0o700); err != nil {
		return nil, err
	}
	return &Codex{Host: h, Path: path, Home: home, UserHome: userHome, State: state, Log: log}, nil
}

// CodexHome is where Codex keeps its login and its chats.
func CodexHome(userHome string) string {
	if dir := os.Getenv("CODEX_HOME"); dir != "" {
		return dir
	}
	return filepath.Join(userHome, ".codex")
}

func (c *Codex) log(format string, args ...any) {
	if c.Log != nil {
		c.Log(fmt.Sprintf(format, args...))
	}
}

// codexConn is the client's side of an app-server in a unit of its own.
type codexConn struct {
	io.ReadCloser
	in     io.WriteCloser
	cmd    *exec.Cmd
	cancel context.CancelFunc
	errors tailBuffer
	once   sync.Once
}

func (c *Codex) start(ctx context.Context, p Program) (*codexConn, error) {
	ctx, cancel := context.WithCancel(ctx)
	cmd, err := c.Host.Command(ctx, p)
	if err != nil {
		cancel()
		return nil, err
	}
	conn := &codexConn{cmd: cmd, cancel: cancel, errors: tailBuffer{limit: maxOutput}}
	cmd.Stderr = &conn.errors
	if conn.in, err = cmd.StdinPipe(); err == nil {
		if conn.ReadCloser, err = cmd.StdoutPipe(); err == nil {
			err = cmd.Start()
		}
	}
	if err != nil {
		cancel()
		return nil, fmt.Errorf("starting Codex: %w", err)
	}
	return conn, nil
}

func (c *codexConn) Write(p []byte) (int, error) { return c.in.Write(p) }

// Close ends the server: first by closing its input, so that it can save the
// chat, and then with its unit.
func (c *codexConn) Close() error {
	c.once.Do(func() {
		_ = c.in.Close()
		giveUp := time.AfterFunc(serverGrace, c.cancel)
		_ = c.cmd.Wait() // the answer has come, or the reason is in the error
		giveUp.Stop()
		c.cancel()
	})
	return nil
}

var errServerEnded = errors.New("the app-server ended")

// Codex colours its log, and most lines of it say nothing is wrong.
var (
	colour   = regexp.MustCompile(`\x1b\[[0-9;]*m`)
	logNoise = regexp.MustCompile(`(?m)^\S+\s+(WARN|INFO|DEBUG)\s.*\n?`)
)

// explain adds what the server wrote when it ended by itself. Otherwise the
// error has the reason, and the rest is a log.
func (c *codexConn) explain(err error) error {
	_ = c.Close()
	if !errors.Is(err, errServerEnded) {
		return err
	}
	if said := strings.TrimSpace(logNoise.ReplaceAllString(colour.ReplaceAllString(c.errors.String(), ""), "")); said != "" {
		return fmt.Errorf("%w (Codex wrote: %s)", err, tail(said))
	}
	return err
}

// Run implements Builder.
func (c *Codex) Run(ctx context.Context, b Brief) (Answer, error) {
	var a Answer
	err := limited(ctx, b.Limit, func(ctx context.Context) error {
		p, err := c.program(b.Box, b.Limit, "app-server")
		if err != nil {
			return err
		}
		conn, err := c.start(ctx, p)
		if err != nil {
			return err
		}
		if a, err = c.run(ctx, conn, b); err != nil {
			return conn.explain(err)
		}
		return nil
	})
	return a, err
}

// ask starts a server that runs no model.
func (c *Codex) ask(ctx context.Context) (*codexConn, error) {
	dir := filepath.Join(c.State, "ask")
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return nil, err
	}
	dir, err := filepath.EvalSymlinks(dir)
	if err != nil {
		return nil, err
	}
	p, err := c.program(Box{Dir: dir, ReadOnly: true}, askLimit, "app-server")
	if err != nil {
		return nil, err
	}
	return c.start(ctx, p)
}

// Archive implements Builder.
func (c *Codex) Archive(ctx context.Context, chats []string) []string {
	ctx, cancel := context.WithTimeout(ctx, askLimit)
	defer cancel()
	conn, err := c.ask(ctx)
	left := chats
	if err == nil {
		if left, err = c.archive(ctx, conn, chats); err != nil {
			err = conn.explain(err)
		}
	}
	if err != nil {
		c.log("archiving %d chats: %v", len(left), err)
	}
	return left
}

// archive returns the chats that stay visible, and why.
func (c *Codex) archive(ctx context.Context, conn io.ReadWriteCloser, chats []string) (left []string, err error) {
	s, err := openServer(ctx, conn)
	if err != nil {
		return chats, err
	}
	defer s.stop()
	var problems []error
	for _, chat := range chats {
		err := s.call(ctx, "thread/archive", map[string]any{"threadId": chat}, nil)
		// So Codex answers for one that is archived or deleted, and for one that
		// ended before its first turn.
		if err != nil && !strings.Contains(err.Error(), "no rollout found") {
			left, problems = append(left, chat), append(problems, err)
		}
	}
	return left, errors.Join(problems...)
}

// Allowance implements Builder.
func (c *Codex) Allowance(ctx context.Context) (Allowance, error) {
	ctx, cancel := context.WithTimeout(ctx, askLimit)
	defer cancel()
	conn, err := c.ask(ctx)
	if err != nil {
		return Allowance{}, err
	}
	a, err := c.allowance(ctx, conn)
	if err != nil {
		return Allowance{}, conn.explain(err)
	}
	return a, nil
}

// Command implements Builder.
func (c *Codex) Command(ctx context.Context, m Command) (Result, error) {
	out := tailBuffer{limit: 8 * maxOutput}
	var code int
	err := limited(ctx, m.Limit, func(ctx context.Context) error {
		// The variables are set inside the sandbox, and only there.
		args := []string{"-P", codexProfile, "-C", m.Dir, "--", "/usr/bin/env", "-i"}
		env := shellEnv(m.Box)
		for _, name := range slices.Sorted(maps.Keys(env)) {
			args = append(args, name+"="+env[name])
		}
		p, err := c.program(m.Box, m.Limit, "sandbox", append(args, "/bin/sh", "-c", m.Line)...)
		if err != nil {
			return err
		}
		cmd, err := c.Host.Command(ctx, p)
		if err != nil {
			return err
		}
		cmd.Stdout, cmd.Stderr = &out, &out
		err = cmd.Run()
		code = cmd.ProcessState.ExitCode()
		return err
	})
	var exit *exec.ExitError
	if err != nil && !errors.Is(err, ErrTimeLimit) && errors.As(err, &exit) && ctx.Err() == nil {
		err = nil // the command ran to its end and said no
	}
	return Result{Code: code, Output: out.String()}, err
}

// startThread opens a thread and makes sure that it got the job's profile.
func startThread(ctx context.Context, s *server, params map[string]any) (thread struct {
	Thread  struct{ ID string }
	Model   string
	Profile struct{ ID string } `json:"activePermissionProfile"`
	Policy  string              `json:"approvalPolicy"`
}, err error,
) {
	params["permissions"], params["approvalPolicy"] = codexProfile, "never"
	if err := s.call(ctx, "thread/start", params, &thread); err != nil {
		return thread, err
	}
	if thread.Profile.ID != codexProfile || thread.Policy != "never" {
		return thread, fmt.Errorf("starting a run: Codex chose the profile %q and the approvals %q", thread.Profile.ID, thread.Policy)
	}
	return thread, nil
}

// run starts one thread with one turn and waits for its end.
func (c *Codex) run(ctx context.Context, conn io.ReadWriteCloser, b Brief) (Answer, error) {
	s, err := openServer(ctx, conn)
	if err != nil {
		return Answer{}, err
	}
	defer s.stop()
	params := map[string]any{"cwd": b.Dir}
	if b.Model != "" {
		params["model"] = b.Model
	}
	thread, err := startThread(ctx, s, params)
	if err != nil {
		return Answer{}, err
	}
	if b.Opened != nil {
		b.Opened(thread.Thread.ID)
	}
	c.show(ctx, s, thread.Thread.ID, b.Title)

	params = map[string]any{
		"threadId": thread.Thread.ID, "outputSchema": b.Schema,
		"input": []any{map[string]string{"type": "text", "text": b.Prompt}},
	}
	if b.Effort != "" {
		params["effort"] = b.Effort
	}
	var started struct{ Turn struct{ ID string } }
	if err := s.call(ctx, "turn/start", params, &started); err != nil {
		return Answer{}, err
	}
	text, err := s.wait(ctx, started.Turn.ID)
	return Answer{Text: text, Model: thread.Model}, err
}

// show names the chat and puts it in the section. It is only for looking, so a
// failure is logged and changes nothing.
func (c *Codex) show(ctx context.Context, s *server, thread, title string) {
	ctx, cancel := context.WithTimeout(ctx, displayTimeout)
	defer cancel()
	err := s.call(ctx, "thread/name/set", map[string]any{"threadId": thread, "name": title}, nil)
	if err == nil || ctx.Err() == nil {
		if moved := c.place(ctx, s, thread); err == nil {
			err = moved
		}
	}
	if err != nil {
		c.log("showing %s in the app: %v", title, err)
	}
}

func (c *Codex) place(ctx context.Context, s *server, thread string) error {
	c.section.Lock()
	defer c.section.Unlock()
	type section struct{ ID, Name string }
	id := ""
	for cursor := any(nil); id == ""; {
		var page struct {
			Data       []section
			NextCursor *string
		}
		if err := s.call(ctx, "threadSection/list", map[string]any{"cursor": cursor}, &page); err != nil {
			return err
		}
		for _, x := range page.Data {
			if x.Name == codexSection {
				id = x.ID
			}
		}
		if page.NextCursor == nil {
			break
		}
		cursor = *page.NextCursor
	}
	if id == "" {
		var made struct{ Section section }
		if err := s.call(ctx, "threadSection/create", map[string]any{"name": codexSection}, &made); err != nil {
			return err
		}
		id = made.Section.ID
	}
	return s.call(ctx, "thread/section/move", map[string]any{"threadId": thread, "sectionId": id}, nil)
}

func (c *Codex) allowance(ctx context.Context, conn io.ReadWriteCloser) (Allowance, error) {
	s, err := openServer(ctx, conn)
	if err != nil {
		return Allowance{}, err
	}
	defer s.stop()
	type window struct {
		UsedPercent        int
		WindowDurationMins int64
		ResetsAt           int64
	}
	var got struct {
		OrdinaryUsageAllowed *bool
		RateLimits           struct{ Primary, Secondary *window }
	}
	if err := s.call(ctx, "account/rateLimits/read", nil, &got); err != nil {
		return Allowance{}, err
	}
	a := Allowance{Blocked: got.OrdinaryUsageAllowed != nil && !*got.OrdinaryUsageAllowed}
	for _, w := range []*window{got.RateLimits.Primary, got.RateLimits.Secondary} {
		if w != nil {
			a.Windows = append(a.Windows, Window{
				Length: time.Duration(w.WindowDurationMins) * time.Minute, Used: w.UsedPercent, Resets: time.Unix(w.ResetsAt, 0),
			})
		}
	}
	return a, nil
}

// server is the client's side of one app-server.
type server struct {
	conn     io.ReadWriteCloser
	messages chan message
	done     chan struct{}
	last     int
	early    []message // notifications that came while a call was waiting
}

type message struct {
	ID     json.RawMessage
	Method string
	Params json.RawMessage
	Result json.RawMessage
	Error  *struct{ Message string }
}

func openServer(ctx context.Context, conn io.ReadWriteCloser) (*server, error) {
	s := &server{conn: conn, messages: make(chan message), done: make(chan struct{})}
	go s.read()
	err := s.call(ctx, "initialize", map[string]any{
		"clientInfo":   map[string]string{"name": "vh-adlc-jobs", "title": "Agent jobs", "version": "1"},
		"capabilities": map[string]bool{"experimentalApi": true},
	}, nil)
	if err == nil {
		err = s.send(map[string]any{"method": "initialized"})
	}
	if err != nil {
		s.stop()
		return nil, err
	}
	return s, nil
}

func (s *server) stop() {
	close(s.done)
	_ = s.conn.Close()
}

func (s *server) read() {
	defer close(s.messages)
	for d := json.NewDecoder(bufio.NewReader(s.conn)); ; {
		var m message
		if err := d.Decode(&m); err != nil {
			return
		}
		select {
		case s.messages <- m:
		case <-s.done:
			return
		}
	}
}

func (s *server) send(v any) error {
	b, err := json.Marshal(v)
	if err != nil {
		return err
	}
	if _, err = s.conn.Write(append(b, '\n')); err != nil {
		return fmt.Errorf("%w: %w", errServerEnded, err)
	}
	return nil
}

// next returns the next answer or notification. A request from the server asks
// for an approval; nobody is there to give one.
func (s *server) next(ctx context.Context) (message, error) {
	for {
		select {
		case <-ctx.Done():
			return message{}, ctx.Err()
		case m, ok := <-s.messages:
			if !ok {
				return message{}, errServerEnded
			}
			if m.Method == "" || m.ID == nil {
				return m, nil
			}
			refusal := map[string]any{"code": -32000, "message": "nobody can approve this in an unattended job"}
			if err := s.send(map[string]any{"id": m.ID, "error": refusal}); err != nil {
				return message{}, err
			}
		}
	}
}

func (s *server) call(ctx context.Context, method string, params, result any) error {
	s.last++
	id := s.last
	fail := func(err error) error { return fmt.Errorf("asking Codex for %s: %w", method, err) }
	if err := s.send(map[string]any{"id": id, "method": method, "params": params}); err != nil {
		return fail(err)
	}
	for {
		m, err := s.next(ctx)
		switch {
		case err != nil:
			return fail(err)
		case m.Method != "":
			s.early = append(s.early, m)
		case string(m.ID) != fmt.Sprint(id):
			// The late answer to a call that was given up.
		case m.Error != nil:
			return fail(errors.New(m.Error.Message))
		case result == nil:
			return nil
		default:
			if err := json.Unmarshal(m.Result, result); err != nil {
				return fail(err)
			}
			return nil
		}
	}
}

// wait returns the last message of a turn when it is completed.
func (s *server) wait(ctx context.Context, turn string) (string, error) {
	text := ""
	for {
		var m message
		if len(s.early) > 0 {
			m, s.early = s.early[0], s.early[1:]
		} else {
			var err error
			if m, err = s.next(ctx); err != nil {
				return "", fmt.Errorf("waiting for the run: %w", err)
			}
		}
		switch m.Method {
		case "item/completed":
			var p struct {
				TurnID string
				Item   struct{ Type, Text string }
			}
			if err := json.Unmarshal(m.Params, &p); err != nil {
				return "", fmt.Errorf("reading a message of the run: %w", err)
			}
			if p.TurnID == turn && p.Item.Type == "agentMessage" {
				text = p.Item.Text
			}
		case "turn/completed":
			var p struct {
				Turn struct {
					ID, Status string
					Error      *struct {
						Message string
						Info    json.RawMessage `json:"codexErrorInfo"`
					}
				}
			}
			if err := json.Unmarshal(m.Params, &p); err != nil {
				return "", fmt.Errorf("reading the end of the run: %w", err)
			}
			switch {
			case p.Turn.ID != turn:
			case p.Turn.Status == "completed":
				return text, nil
			case p.Turn.Error == nil:
				return "", fmt.Errorf("the run ended as %s", p.Turn.Status)
			case string(p.Turn.Error.Info) == `"usageLimitExceeded"`:
				return "", fmt.Errorf("%w: %s", ErrAllowance, p.Turn.Error.Message)
			default:
				return "", errors.New(p.Turn.Error.Message)
			}
		}
	}
}
