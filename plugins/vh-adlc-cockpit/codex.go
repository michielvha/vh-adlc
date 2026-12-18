package cockpit

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
	"time"
)

//go:embed codex.html codex-client.js claude/hooks/observe.js panel.js panel.css
var codexAssets embed.FS

const codexLease = 15 * time.Minute

var codexID = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$`)

func CodexThreadID(link string) (string, error) {
	id, ok := strings.CutPrefix(link, "codex://threads/")
	if !ok || !codexID.MatchString(id) {
		return "", errors.New("use the native Copy chat deep link command for the active Codex chat")
	}
	return id, nil
}

type CodexThread struct {
	ID     string
	Status string
}

// ReadCodexThread checks identity on a separate App Server connection using
// thread/read without history or resume, so the desktop keeps its active writer.
func ReadCodexThread(ctx context.Context, executable, id string) (CodexThread, error) {
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, executable, "app-server", "--listen", "stdio://")
	input, err := cmd.StdinPipe()
	if err != nil {
		return CodexThread{}, err
	}
	output, err := cmd.StdoutPipe()
	if err != nil {
		_ = input.Close()
		return CodexThread{}, err
	}
	if err := cmd.Start(); err != nil {
		_ = input.Close()
		return CodexThread{}, err
	}
	defer func() {
		_ = input.Close()
		_ = cmd.Process.Kill()
		_ = cmd.Wait()
	}()

	writer := json.NewEncoder(input)
	reader := json.NewDecoder(io.LimitReader(output, 256<<10))
	initialize := map[string]any{
		"id": 1, "method": "initialize",
		"params": map[string]any{"clientInfo": map[string]string{
			"name": "vh_adlc_cockpit", "title": "Session Cockpit", "version": "dev",
		}},
	}
	if err := writer.Encode(initialize); err != nil {
		return CodexThread{}, fmt.Errorf("starting App Server handshake: %w", err)
	}
	if err := readCodexResponse(reader, 1, nil); err != nil {
		return CodexThread{}, fmt.Errorf("confirming App Server handshake: %w", err)
	}
	if err := writer.Encode(map[string]string{"method": "initialized"}); err != nil {
		return CodexThread{}, fmt.Errorf("finishing App Server handshake: %w", err)
	}
	query := map[string]any{
		"id": 2, "method": "thread/read",
		"params": map[string]any{"threadId": id, "includeTurns": false},
	}
	if err := writer.Encode(query); err != nil {
		return CodexThread{}, fmt.Errorf("asking App Server for the selected thread: %w", err)
	}
	var response struct {
		Thread struct {
			ID     string `json:"id"`
			Status struct {
				Type        string   `json:"type"`
				ActiveFlags []string `json:"activeFlags"`
			} `json:"status"`
		} `json:"thread"`
	}
	if err := readCodexResponse(reader, 2, &response); err != nil {
		return CodexThread{}, fmt.Errorf("reading the selected thread: %w", err)
	}
	if response.Thread.ID != id {
		return CodexThread{}, errors.New("the App Server returned a different thread ID")
	}
	switch response.Thread.Status.Type {
	case "active":
		for _, flag := range response.Thread.Status.ActiveFlags {
			if flag == "waitingOnApproval" {
				return CodexThread{ID: id, Status: "waiting-permission"}, nil
			}
		}
		return CodexThread{ID: id, Status: "running"}, nil
	case "idle":
		return CodexThread{ID: id, Status: "idle"}, nil
	default:
		return CodexThread{ID: id}, nil
	}
}

func readCodexResponse(reader *json.Decoder, id int, result any) error {
	replyID := strconv.Itoa(id)
	for {
		var reply struct {
			ID     json.RawMessage `json:"id"`
			Result json.RawMessage `json:"result"`
			Error  json.RawMessage `json:"error"`
		}
		if err := reader.Decode(&reply); err != nil {
			return err
		}
		if string(reply.ID) != replyID {
			continue
		}
		if len(reply.Error) != 0 || len(reply.Result) == 0 {
			return errors.New("the App Server did not return a result")
		}
		if result == nil {
			return nil
		}
		return json.Unmarshal(reply.Result, result)
	}
}

type codexBinding struct {
	Host       string    `json:"host"`
	InstanceID string    `json:"instanceId"`
	SessionID  string    `json:"sessionId"`
	Generation int       `json:"generation"`
	BoundAt    time.Time `json:"boundAt"`
	ExpiresAt  time.Time `json:"expiresAt"`
}

type codexSnapshot struct {
	Binding      codexBinding  `json:"binding"`
	CapturedAt   time.Time     `json:"capturedAt"`
	Activity     string        `json:"activity,omitempty"`
	LiveActivity *codexReading `json:"liveActivity,omitempty"`
	Model        *codexReading `json:"model,omitempty"`
	Children     []codexChild  `json:"children,omitempty"`
}

func codexHandler(host, token, instance string, thread CodexThread, events *codexEventState, opened time.Time, now func() time.Time) http.Handler {
	binding := codexBinding{"codex", instance, thread.ID, 1, opened.UTC(), opened.Add(codexLease).UTC()}
	activity := ""
	switch thread.Status {
	case "idle", "running", "waiting-permission":
		activity = thread.Status
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'")
		origins := r.Header.Values("Origin")
		fetchSites := r.Header.Values("Sec-Fetch-Site")
		foreignOrigin := len(origins) > 1 || (len(origins) == 1 && origins[0] != "http://"+host)
		foreignSite := len(fetchSites) > 1 ||
			(len(fetchSites) == 1 && fetchSites[0] != "same-origin" && fetchSites[0] != "none")
		if r.Host != host || foreignOrigin || foreignSite {
			http.Error(w, "Foreign host or origin", http.StatusForbidden)
			return
		}
		if r.Method != http.MethodGet {
			w.Header().Set("Allow", http.MethodGet)
			http.Error(w, "Read-only panel", http.StatusMethodNotAllowed)
			return
		}
		if r.URL.RawQuery != "" {
			http.Error(w, "This panel is scoped to its original launch", http.StatusBadRequest)
			return
		}
		switch r.URL.Path {
		case "/":
			writeCodexAsset(w, "codex.html", "text/html; charset=utf-8")
		case "/favicon.ico":
			w.WriteHeader(http.StatusNoContent)
		case "/panel.css":
			writeCodexAsset(w, "panel.css", "text/css; charset=utf-8")
		case "/observe.js":
			writeCodexAsset(w, "claude/hooks/observe.js", "text/javascript; charset=utf-8")
		case "/codex-client.js", "/panel.js":
			writeCodexAsset(w, strings.TrimPrefix(r.URL.Path, "/"), "text/javascript; charset=utf-8")
		case "/snapshot":
			credentials := r.Header.Values("Authorization")
			if len(credentials) != 1 || subtle.ConstantTimeCompare([]byte(credentials[0]), []byte("Bearer "+token)) != 1 {
				http.Error(w, "Read access required", http.StatusUnauthorized)
				return
			}
			snapshot := codexSnapshot{Binding: binding, Activity: activity}
			events.addTo(&snapshot)
			snapshot.CapturedAt = now().UTC()
			if !snapshot.CapturedAt.Before(binding.ExpiresAt) {
				http.Error(w, "This panel expired", http.StatusGone)
				return
			}
			w.Header().Set("Content-Type", "application/json")
			_ = json.NewEncoder(w).Encode(snapshot)
		default:
			http.NotFound(w, r)
		}
	})
}

func writeCodexAsset(w http.ResponseWriter, name, contentType string) {
	data, err := codexAssets.ReadFile(name)
	if err != nil {
		http.Error(w, "Panel asset unavailable", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", contentType)
	_, _ = w.Write(data)
}

func ServeCodexObserve(ctx context.Context, thread CodexThread, eventsDir string, output io.Writer) error {
	if !codexID.MatchString(thread.ID) {
		return errors.New("a confirmed Codex thread ID is required")
	}
	listener, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return fmt.Errorf("binding the loopback panel: %w", err)
	}
	defer func() { _ = listener.Close() }()
	ctx, cancel := context.WithTimeout(ctx, codexLease)
	defer cancel()
	host := listener.Addr().String()
	token := rand.Text()
	var events *codexEventState
	if eventsDir != "" {
		state, stopEvents, err := listenCodexEvents(eventsDir, thread.ID)
		if err != nil {
			return err
		}
		defer func() { _ = stopEvents() }()
		events = state
	}
	server := &http.Server{
		Handler:           codexHandler(host, token, rand.Text(), thread, events, time.Now(), time.Now),
		ReadHeaderTimeout: 3 * time.Second,
		WriteTimeout:      5 * time.Second,
		IdleTimeout:       10 * time.Second,
	}
	if _, err := fmt.Fprintf(output, "http://%s/#read=%s\n", host, token); err != nil {
		return fmt.Errorf("writing the read-only launch URL: %w", err)
	}
	stop := context.AfterFunc(ctx, func() { _ = server.Close() })
	defer stop()
	if err := server.Serve(listener); err != nil && !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}
