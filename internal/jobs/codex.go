package jobs

import (
	"bufio"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"sync"
	"time"
)

const (
	codexProfile   = "job"
	codexSection   = "Agent jobs"
	displayTimeout = 10 * time.Second
)

// Codex runs briefs through `codex app-server`, one server for each run, so
// that the app on the host lists every run as a chat. The callers start and end
// the server; this type only speaks with it.
type Codex struct {
	Log func(string)

	section sync.Mutex // so that workers do not make the section twice
}

func (c *Codex) log(format string, args ...any) {
	if c.Log != nil {
		c.Log(fmt.Sprintf(format, args...))
	}
}

// Run starts one thread with one turn and waits for its end. The time limit is
// the caller's: ending the server ends Run.
func (c *Codex) Run(ctx context.Context, conn io.ReadWriteCloser, b Brief) (Answer, error) {
	s, err := openServer(ctx, conn)
	if err != nil {
		return Answer{}, err
	}
	defer s.stop()
	var thread struct {
		Thread  struct{ ID string }
		Model   string
		Profile struct{ ID string } `json:"activePermissionProfile"`
	}
	params := map[string]any{"cwd": b.Dir, "permissions": codexProfile, "approvalPolicy": "never"}
	if b.Model != "" {
		params["model"] = b.Model
	}
	if err := s.call(ctx, "thread/start", params, &thread); err != nil {
		return Answer{}, err
	}
	if thread.Profile.ID != codexProfile {
		return Answer{}, fmt.Errorf("starting a run: Codex chose the profile %q, not %q", thread.Profile.ID, codexProfile)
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

// Allowance asks for the use that is left, without starting a model.
func (c *Codex) Allowance(ctx context.Context, conn io.ReadWriteCloser) (Allowance, error) {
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
	_, err = s.conn.Write(append(b, '\n'))
	return err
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
				return message{}, errors.New("the app-server ended")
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
