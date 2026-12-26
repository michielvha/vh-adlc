package cockpit

import (
	"encoding/json"
	"strings"
	"testing"
	"time"
)

func TestCodexHookInputKeepsOnlyObserverMetadata(t *testing.T) {
	payload := `{
		"hook_event_name":"SubagentStart","session_id":"root-a","turn_id":"turn-a",
		"agent_id":"child-a","agent_type":"worker","model":"gpt-6.2-sol",
		"transcript_path":"private-path","prompt":"private-prompt",
		"tool_input":{"command":"private-command"},"last_assistant_message":"private-answer"
	}`
	event, err := readCodexHook(strings.NewReader(payload))
	if err != nil {
		t.Fatal(err)
	}
	if event.SessionID != "root-a" || event.AgentID != "child-a" || event.Kind != "SubagentStart" {
		t.Fatalf("unexpected event: %+v", event)
	}
	serialized, err := json.Marshal(event)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(serialized), "private-") {
		t.Fatalf("private hook fields survived normalization: %s", serialized)
	}
}

func TestCodexHookRoutesAnExplicitForkThreadSeparately(t *testing.T) {
	event, err := readCodexHook(strings.NewReader(`{
		"hook_event_name":"PreModelRequest","session_id":"root-a","thread_id":"fork-b",
		"turn_id":"turn-b","model":"fork-model"
	}`))
	if err != nil {
		t.Fatal(err)
	}
	root := codexEventState{session: "root-a"}
	root.record(event, time.Now())
	fork := codexEventState{session: "fork-b"}
	fork.record(event, time.Now())
	rootView := codexSnapshot{Binding: codexBinding{SessionID: "root-a"}}
	forkView := codexSnapshot{Binding: codexBinding{SessionID: "fork-b"}}
	root.addTo(&rootView)
	fork.addTo(&forkView)
	if rootView.Model != nil || forkView.Model == nil || forkView.Model.Value != "fork-model" {
		t.Fatalf("fork event crossed thread bindings: root %+v, fork %+v", rootView, forkView)
	}
}

func TestCodexEventsTrackTheExactSessionAndTurn(t *testing.T) {
	at := time.Date(2026, 12, 13, 9, 0, 0, 0, time.UTC)
	state := codexEventState{session: "root-a"}
	post := func(second int, kind, session, turn, agent string) {
		state.record(codexEvent{Kind: kind, SessionID: session, TurnID: turn, AgentID: agent, Model: "gpt-6.2-sol"}, at.Add(time.Duration(second)*time.Second))
	}
	post(1, "UserPromptSubmit", "root-a", "turn-a", "")
	post(2, "SubagentStart", "root-a", "child-turn-a", "child-a")
	post(3, "SubagentStart", "root-b", "turn-b", "foreign-child")
	post(4, "PermissionRequest", "root-a", "foreign-turn", "child-a")
	post(5, "PermissionRequest", "root-a", "child-turn-a", "child-a")
	post(6, "PermissionRequest", "root-a", "turn-a", "unknown-child")

	snapshot := codexSnapshot{Binding: codexBinding{InstanceID: "desktop-a", SessionID: "root-a"}}
	state.addTo(&snapshot)
	if len(snapshot.Children) != 1 || snapshot.Children[0].ID != "child-a" ||
		snapshot.Children[0].State != "waiting-permission" || snapshot.Children[0].ParentID != "root-a" {
		t.Fatalf("expected one bound permission wait: %+v", snapshot.Children)
	}
	if snapshot.LiveActivity.Value != "running" || snapshot.Model.Value != "gpt-6.2-sol" {
		t.Fatalf("unexpected root readings: %+v", snapshot)
	}
	post(7, "SubagentStop", "root-a", "child-turn-a", "child-a")
	post(8, "Stop", "root-a", "turn-a", "")
	post(9, "PermissionRequest", "root-a", "child-turn-a", "child-a")
	post(9, "PermissionRequest", "root-a", "turn-a", "")
	state.addTo(&snapshot)
	if snapshot.LiveActivity.Value != "idle" || snapshot.Children[0].State != "completed" {
		t.Fatalf("late permission hook reopened a stopped turn: %+v", snapshot)
	}
	post(10, "UserPromptSubmit", "root-a", "turn-b", "")
	post(10, "SubagentStart", "root-a", "child-turn-b", "background")
	post(11, "Stop", "root-a", "turn-a", "")
	post(12, "UserPromptSubmit", "root-a", "turn-c", "")
	post(13, "SubagentStop", "root-a", "child-turn-b", "background")
	state.addTo(&snapshot)
	if snapshot.LiveActivity.Value != "running" || snapshot.Children[0].State != "completed" ||
		!snapshot.Children[0].EndedAt.Equal(at.Add(7*time.Second)) {
		t.Fatalf("a stale event changed a new turn or a finished child: %+v", snapshot)
	}
	if snapshot.Children[1].State != "completed" {
		t.Fatalf("a confirmed background child could not finish during a new root turn: %+v", snapshot.Children)
	}
}
