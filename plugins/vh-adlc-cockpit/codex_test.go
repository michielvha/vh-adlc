package cockpit

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestCodexLink(t *testing.T) {
	const id = "01912345-12ab-4cde-8123-0123456789ab"
	if got, err := CodexThreadID("codex://threads/" + id); got != id || err != nil {
		t.Fatalf("native link resolved to %q, %v", got, err)
	}
	for _, link := range []string{
		"https://threads/" + id, "codex://other/" + id,
		"codex://threads/" + id + "#fork", "codex://threads/" + id + "/other",
	} {
		if _, err := CodexThreadID(link); err == nil {
			t.Errorf("accepted link %q", link)
		}
	}
}

func TestCodexObserveServesOnlyItsBoundThread(t *testing.T) {
	const host = "127.0.0.1:49152"
	const token = "local-read-capability"
	now := time.Date(2026, 12, 12, 14, 30, 0, 0, time.UTC)
	clock := now.Add(time.Second)
	h := codexHandler(host, token, "instance-a", CodexThread{ID: "chat-a", Status: "notLoaded"}, nil, now, func() time.Time {
		return clock
	})
	for _, tc := range []struct {
		name, method, host, token, origin, query string
		status                                   int
	}{
		{"missing capability", http.MethodGet, host, "", "", "", http.StatusUnauthorized},
		{"wrong capability", http.MethodGet, host, "other", "", "", http.StatusUnauthorized},
		{"foreign host", http.MethodGet, "example.invalid", token, "", "", http.StatusForbidden},
		{"foreign origin", http.MethodGet, host, token, "https://example.invalid", "", http.StatusForbidden},
		{"different thread", http.MethodGet, host, token, "", "?threadId=chat-b", http.StatusBadRequest},
		{"write", http.MethodPost, host, token, "", "", http.StatusMethodNotAllowed},
		{"read", http.MethodGet, host, token, "http://" + host, "", http.StatusOK},
	} {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(tc.method, "http://"+tc.host+"/snapshot"+tc.query, nil)
			req.Header.Set("Authorization", "Bearer "+tc.token)
			req.Header.Set("Origin", tc.origin)
			got := httptest.NewRecorder()
			h.ServeHTTP(got, req)
			if got.Code != tc.status {
				t.Fatalf("status %d, want %d", got.Code, tc.status)
			}
			if tc.status == http.StatusOK {
				var data codexSnapshot
				if err := json.Unmarshal(got.Body.Bytes(), &data); err != nil {
					t.Fatal(err)
				}
				if data.Binding.SessionID != "chat-a" || data.Binding.InstanceID != "instance-a" || data.Activity != "" {
					t.Fatalf("unexpected snapshot: %+v", data)
				}
			}
		})
	}
	clock = now.Add(codexLease)
	req := httptest.NewRequest(http.MethodGet, "http://"+host+"/snapshot", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	got := httptest.NewRecorder()
	h.ServeHTTP(got, req)
	if got.Code != http.StatusGone {
		t.Fatalf("expired launch returned %d, want %d", got.Code, http.StatusGone)
	}
}
