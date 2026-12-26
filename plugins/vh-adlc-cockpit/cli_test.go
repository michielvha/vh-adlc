package cockpit

import (
	"bytes"
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

func TestHookConfigUsesTheInstalledBinaryAndPrivateDirectory(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "events ' private")
	if err := os.Mkdir(dir, 0o700); err != nil {
		t.Fatal(err)
	}
	const binary = "/trial/VH ' tools/vh-adlc"
	var config bytes.Buffer
	if err := writeHookConfig(&config, binary, "cockpit", dir); err != nil {
		t.Fatal(err)
	}
	var document struct {
		Hooks map[string][]struct {
			Hooks []struct {
				Type, Command string
				Timeout       int
			}
		}
	}
	if err := json.Unmarshal(config.Bytes(), &document); err != nil {
		t.Fatal(err)
	}
	if len(document.Hooks) != len(codexHookKinds) {
		t.Fatalf("generated %d hooks for %d allowed events", len(document.Hooks), len(codexHookKinds))
	}
	for _, event := range codexHookKinds {
		entries := document.Hooks[event]
		if len(entries) != 1 || len(entries[0].Hooks) != 1 {
			t.Fatalf("%s had unexpected hook entries", event)
		}
		hook := entries[0].Hooks[0]
		if hook.Type != "command" || hook.Timeout != 2 {
			t.Fatalf("%s had unexpected type or timeout: %+v", event, hook)
		}
		parsed, err := exec.CommandContext(t.Context(), "/bin/sh", "-c",
			"set -- "+hook.Command+`; printf '%s\n' "$@"`).Output()
		if err != nil {
			t.Fatal(err)
		}
		want := []string{binary, "cockpit", "--events-dir", dir, "record-hook"}
		if got := strings.Split(strings.TrimSuffix(string(parsed), "\n"), "\n"); !reflect.DeepEqual(got, want) {
			t.Fatalf("%s recorder arguments: %q, want %q", event, got, want)
		}
	}
}
