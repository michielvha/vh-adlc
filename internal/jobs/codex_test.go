package jobs

import (
	"bufio"
	"encoding/json"
	"errors"
	"io"
	"slices"
	"strings"
	"testing"
	"testing/synctest"
	"time"
)

// fakeServer speaks the part of `codex app-server` that a run uses. It refuses
// what the real one refuses: a turn on a thread it did not start, and a move to
// a section that does not exist.
type fakeServer struct {
	refuse, drop string // methods that get an error or no answer
	profile      string // the profile a thread really gets
	sections     []string
	calls        []string
	name, moved  string
	prompt       string
	schema       any
	approval     bool   // whether it asks for an approval during the turn
	answered     string // what it got for that
	turn         map[string]any
	limits       string
	hangUp       bool // ends during the turn
	servers      []any
	opened       []string // the chats that the client was told of
	chats        []string // that can be archived
	stuck        string   // one that cannot
}

type pipe struct {
	io.Reader
	io.Writer
	close func()
}

func (p pipe) Close() error { p.close(); return nil }

// connect starts the server and returns the client's side.
func (f *fakeServer) connect() io.ReadWriteCloser {
	in, toServer := io.Pipe()
	fromServer, out := io.Pipe()
	go func() {
		defer func() { _ = out.Close() }()
		send := func(v any) {
			b, _ := json.Marshal(v)
			_, _ = out.Write(append(b, '\n'))
		}
		for s := bufio.NewScanner(in); s.Scan(); {
			var m struct {
				ID     any
				Method string
				Params map[string]any
				Error  *struct{ Message string }
			}
			_ = json.Unmarshal(s.Bytes(), &m)
			if m.Method == "" {
				if m.Error != nil {
					f.answered = m.Error.Message
				}
				f.finish(send)
				continue
			}
			f.calls = append(f.calls, m.Method)
			if m.ID == nil || m.Method == f.drop {
				continue
			}
			result, problem := any(nil), "refused"
			if m.Method != f.refuse {
				result, problem = f.answer(m.Method, m.Params)
			}
			if problem != "" {
				send(map[string]any{"id": m.ID, "error": map[string]any{"code": -32600, "message": problem}})
				continue
			}
			send(map[string]any{"id": m.ID, "result": result})
			if m.Method == "turn/start" {
				switch {
				case f.hangUp:
					return
				case f.approval:
					send(map[string]any{"id": "ask-1", "method": "item/commandExecution/requestApproval", "params": map[string]any{}})
				default:
					f.finish(send)
				}
			}
		}
	}()
	return pipe{fromServer, toServer, func() { _ = toServer.Close(); _ = fromServer.Close() }}
}

func (f *fakeServer) finish(send func(any)) {
	item := func(turn, text string) {
		send(map[string]any{"method": "item/completed", "params": map[string]any{
			"threadId": "thread-1", "turnId": turn, "item": map[string]any{"type": "agentMessage", "text": text},
		}})
	}
	item("turn-1", "working on it")
	item("turn-1", `{"answer":"done"}`)
	item("turn-of-a-helper", "not the answer")
	send(map[string]any{"method": "turn/completed", "params": map[string]any{"threadId": "thread-1", "turn": map[string]any{"id": "another", "status": "failed"}}})
	send(map[string]any{"method": "turn/completed", "params": map[string]any{"threadId": "thread-1", "turn": f.turn}})
}

func (f *fakeServer) answer(method string, p map[string]any) (any, string) {
	switch method {
	case "initialize":
		return map[string]any{}, ""
	case "thread/start":
		if p["permissions"] != codexProfile || p["approvalPolicy"] != "never" || p["cwd"] != "/work" {
			return nil, "wrong thread parameters"
		}
		return map[string]any{
			"thread": map[string]any{"id": "thread-1"}, "model": "model-x", "approvalPolicy": "never",
			"activePermissionProfile": map[string]any{"id": f.profile},
		}, ""
	case "thread/name/set":
		f.name, _ = p["name"].(string)
		return map[string]any{}, ""
	case "threadSection/list":
		// One section on each page, as the real list is paged.
		at := 0
		if c, ok := p["cursor"].(string); ok {
			at = len(c)
		}
		page := map[string]any{"data": []any{}, "nextCursor": nil}
		if at < len(f.sections) {
			page["data"] = []any{map[string]any{"id": "id of " + f.sections[at], "name": f.sections[at]}}
			page["nextCursor"] = strings.Repeat("x", at+1)
		}
		return page, ""
	case "threadSection/create":
		name, _ := p["name"].(string)
		f.sections = append(f.sections, name)
		return map[string]any{"section": map[string]any{"id": "id of " + name, "name": name}}, ""
	case "thread/section/move":
		id, _ := p["sectionId"].(string)
		if !slices.Contains(f.sections, strings.TrimPrefix(id, "id of ")) {
			return nil, "no such section"
		}
		f.moved = strings.TrimPrefix(id, "id of ")
		return map[string]any{}, ""
	case "turn/start":
		if p["threadId"] != "thread-1" {
			return nil, "no such thread"
		}
		input, _ := p["input"].([]any)
		f.prompt, _ = input[0].(map[string]any)["text"].(string)
		f.schema = p["outputSchema"]
		return map[string]any{"turn": map[string]any{"id": "turn-1", "status": "inProgress"}}, ""
	case "thread/archive":
		id, _ := p["threadId"].(string)
		at := slices.Index(f.chats, id)
		if id == f.stuck {
			return nil, "the disk is full"
		}
		if at < 0 {
			return nil, "no rollout found for thread id " + id // as the real one says
		}
		f.chats = slices.Delete(f.chats, at, at+1)
		return map[string]any{}, ""
	case "mcpServerStatus/list":
		if p["threadId"] != "thread-1" {
			return map[string]any{"data": []any{}}, "" // as the real one does
		}
		return map[string]any{"data": f.servers}, ""
	case "command/exec":
		return map[string]any{"exitCode": 0, "stdout": "sandbox-holds"}, ""
	case "account/rateLimits/read":
		return json.RawMessage(f.limits), ""
	}
	return nil, "unknown method " + method
}

func completed() map[string]any { return map[string]any{"id": "turn-1", "status": "completed"} }

var brief = Brief{Box: Box{Dir: "/work"}, Title: "o/r #7, step 1", Prompt: "do it", Schema: json.RawMessage(`{"type":"object"}`)}

func runTurn(t *testing.T, f *fakeServer, logged *[]string) (Answer, error) {
	t.Helper()
	if f.profile == "" {
		f.profile = codexProfile
	}
	if f.turn == nil {
		f.turn = completed()
	}
	c := Codex{Log: func(s string) {
		if logged != nil {
			*logged = append(*logged, s)
		}
	}}
	conn := f.connect()
	defer func() { _ = conn.Close() }()
	b := brief
	b.Opened = func(chat string) { f.opened = append(f.opened, chat) }
	return c.run(t.Context(), conn, b)
}

func TestRun(t *testing.T) {
	f := &fakeServer{sections: []string{"Pinned", "Other"}}
	got, err := runTurn(t, f, nil)
	if err != nil || got.Text != `{"answer":"done"}` || got.Model != "model-x" {
		t.Fatalf("answer = %+v, %v", got, err)
	}
	if f.name != brief.Title || f.moved != "Agent jobs" || f.prompt != "do it" || f.schema == nil {
		t.Errorf("name %q, section %q, prompt %q, schema %v", f.name, f.moved, f.prompt, f.schema)
	}
	if !slices.Equal(f.opened, []string{"thread-1"}) {
		t.Errorf("chats = %q", f.opened)
	}
	if _, err := runTurn(t, f, nil); err != nil || len(f.sections) != 3 {
		t.Errorf("sections = %v, %v; want the same one again", f.sections, err)
	}
	// The stand-in knows no call that goes on with a chat.
	if len(f.opened) != 2 {
		t.Errorf("two runs opened %d chats", len(f.opened))
	}
}

// The chat is only for looking: whatever goes wrong with it, the run goes on
// and the log says what failed.
func TestRunDisplayFailures(t *testing.T) {
	for _, method := range []string{"thread/name/set", "threadSection/list", "threadSection/create", "thread/section/move"} {
		for _, how := range []string{"refused", "dropped"} {
			t.Run(method+" "+how, func(t *testing.T) {
				synctest.Test(t, func(t *testing.T) {
					f := &fakeServer{}
					if how == "refused" {
						f.refuse = method
					} else {
						f.drop = method
					}
					var logged []string
					start := time.Now()
					got, err := runTurn(t, f, &logged)
					if err != nil || got.Text != `{"answer":"done"}` {
						t.Errorf("answer = %+v, %v", got, err)
					}
					if len(logged) != 1 || !strings.Contains(logged[0], method) {
						t.Errorf("log = %q, want the failed call", logged)
					}
					// Naming and placing are separate, but a call without an
					// answer uses up the time for the rest.
					name, section := brief.Title, ""
					if method == "thread/name/set" {
						name = ""
						if how == "refused" {
							section = codexSection
						}
					}
					if f.name != name || f.moved != section {
						t.Errorf("shown as %q in %q, want %q in %q", f.name, f.moved, name, section)
					}
					if took := time.Since(start); took > 11*time.Second {
						t.Errorf("the display held the run up for %v", took)
					}
				})
			})
		}
	}
}

func TestRunFails(t *testing.T) {
	failed := func(info any) map[string]any {
		return map[string]any{"id": "turn-1", "status": "failed", "error": map[string]any{"message": "it broke", "codexErrorInfo": info}}
	}
	cases := map[string]struct {
		f     *fakeServer
		limit bool
		want  string
	}{
		"failed":               {&fakeServer{turn: failed("other")}, false, "it broke"},
		"no connection":        {&fakeServer{turn: failed(map[string]any{"httpConnectionFailed": map[string]any{}})}, false, "it broke"},
		"allowance used up":    {&fakeServer{turn: failed("usageLimitExceeded")}, true, "it broke"},
		"interrupted":          {&fakeServer{turn: map[string]any{"id": "turn-1", "status": "interrupted"}}, false, "interrupted"},
		"another profile":      {&fakeServer{profile: ":danger-full-access"}, false, "profile"},
		"server ends":          {&fakeServer{hangUp: true}, false, "ended"},
		"thread refused":       {&fakeServer{refuse: "thread/start"}, false, "refused"},
		"turn refused":         {&fakeServer{refuse: "turn/start"}, false, "refused"},
		"initialize forbidden": {&fakeServer{refuse: "initialize"}, false, "refused"},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			_, err := runTurn(t, c.f, nil)
			if err == nil || !strings.Contains(err.Error(), c.want) || errors.Is(err, ErrAllowance) != c.limit {
				t.Errorf("error = %v, want %q and allowance %v", err, c.want, c.limit)
			}
			if name == "another profile" && slices.Contains(c.f.calls, "turn/start") {
				t.Error("a turn started without the job's profile")
			}
		})
	}
}

func TestRunRefusesApprovals(t *testing.T) {
	f := &fakeServer{approval: true}
	if _, err := runTurn(t, f, nil); err != nil || f.answered == "" {
		t.Errorf("error %v, approval answered with %q; want a refusal", err, f.answered)
	}
}

func TestAllowance(t *testing.T) {
	const reset = 1_798_000_000
	cases := map[string]struct {
		limits string
		limit  int
		room   bool
		bad    bool
	}{
		"below the share": {`{"rateLimits":{"primary":{"usedPercent":79,"windowDurationMins":10080,"resetsAt":1798000000}}}`, 80, true, false},
		"at the share":    {`{"rateLimits":{"primary":{"usedPercent":80,"windowDurationMins":10080,"resetsAt":1798000000}}}`, 80, false, false},
		"no share":        {`{"rateLimits":{"primary":{"usedPercent":99,"windowDurationMins":10080,"resetsAt":1798000000}}}`, 100, true, false},
		"used up":         {`{"rateLimits":{"primary":{"usedPercent":100,"windowDurationMins":10080,"resetsAt":1798000000}}}`, 100, false, false},
		"weekly second":   {`{"rateLimits":{"primary":{"usedPercent":90,"windowDurationMins":300},"secondary":{"usedPercent":10,"windowDurationMins":10080,"resetsAt":1798000000}}}`, 80, true, false},
		"short window full": {
			`{"rateLimits":{"primary":{"usedPercent":100,"windowDurationMins":300,"resetsAt":1798000000},"secondary":{"usedPercent":10,"windowDurationMins":10080,"resetsAt":1798900000}}}`, 100, false, false,
		},
		"not allowed":     {`{"ordinaryUsageAllowed":false,"rateLimits":{"primary":{"usedPercent":5,"windowDurationMins":10080,"resetsAt":1798000000}}}`, 100, false, false},
		"no window":       {`{"rateLimits":{}}`, 100, false, true},
		"no weekly share": {`{"rateLimits":{"primary":{"usedPercent":5,"windowDurationMins":300}}}`, 80, false, true},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			conn := (&fakeServer{limits: c.limits}).connect()
			defer func() { _ = conn.Close() }()
			a, err := (&Codex{}).allowance(t.Context(), conn)
			if err != nil {
				t.Fatal(err)
			}
			room, until, err := a.Room(c.limit)
			if room != c.room || (err != nil) != c.bad {
				t.Errorf("room = %v, %v; want %v, error %v", room, err, c.room, c.bad)
			}
			if !room && !c.bad && until.Unix() != reset {
				t.Errorf("waits until %v, want the reset", until)
			}
		})
	}
	conn := (&fakeServer{refuse: "account/rateLimits/read"}).connect()
	defer func() { _ = conn.Close() }()
	if _, err := (&Codex{}).allowance(t.Context(), conn); err == nil {
		t.Error("an unreadable allowance gave no error")
	}
}

func TestArchive(t *testing.T) {
	f := &fakeServer{chats: []string{"one", "two", "other"}}
	left, err := (&Codex{}).archive(t.Context(), f.connect(), []string{"one", "archived before", "two"})
	if err != nil || len(left) != 0 || !slices.Equal(f.chats, []string{"other"}) {
		t.Errorf("left %q, %v; still visible %q", left, err, f.chats)
	}
	f = &fakeServer{chats: []string{"one", "two"}, stuck: "one"}
	left, err = (&Codex{}).archive(t.Context(), f.connect(), []string{"one", "two"})
	if err == nil || !slices.Equal(left, []string{"one"}) || len(f.chats) != 1 {
		t.Errorf("left %q, %v; still visible %q", left, err, f.chats)
	}
}
