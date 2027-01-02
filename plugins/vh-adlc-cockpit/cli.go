package cockpit

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"strings"
)

// RunCodexObserve serves the selected chat or forwards allowlisted hook metadata.
func RunCodexObserve(ctx context.Context, subcommand string, args []string, input io.Reader, output io.Writer) error {
	flags := flag.NewFlagSet("vh-adlc cockpit", flag.ContinueOnError)
	flags.SetOutput(output)
	flags.Usage = func() {
		_, _ = fmt.Fprintln(output, "Session Cockpit opens a read-only view of the selected Codex chat.")
		_, _ = fmt.Fprintln(output, "Observe is the default and makes no automatic model requests.")
		_, _ = fmt.Fprintln(output, "Keep warm renews the existing cached prompt prefix. Compact when idle summarizes the idle chat.")
		_, _ = fmt.Fprintln(output, "Both automatic policies are unavailable. Use /compact in the active chat for manual compaction.")
		_, _ = fmt.Fprintln(output, "Usage: vh-adlc cockpit [--codex path] [--events-dir path] <codex://threads/ID|hooks-config|record-hook>")
		flags.PrintDefaults()
	}
	executable := flags.String("codex", "codex", "Path to the installed Codex CLI")
	eventsDir := flags.String("events-dir", "", "Private directory shared with the Codex hook")
	if err := flags.Parse(args); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if flags.NArg() != 1 {
		return errors.New("pass the native Codex chat deep link, or use vh-adlc cockpit --help")
	}
	if flags.Arg(0) == "record-hook" {
		return RecordCodexHook(*eventsDir, input)
	}
	if flags.Arg(0) == "hooks-config" {
		binary, err := os.Executable()
		if err != nil {
			return err
		}
		return writeHookConfig(output, binary, subcommand, *eventsDir)
	}
	id, err := CodexThreadID(flags.Arg(0))
	if err != nil {
		return err
	}
	thread, err := ReadCodexThread(ctx, *executable, id)
	if err != nil {
		return err
	}
	return ServeCodexObserve(ctx, thread, *eventsDir, output)
}

func writeHookConfig(output io.Writer, binary, subcommand, eventsDir string) error {
	if _, err := codexSocket(eventsDir, "config"); err != nil {
		return err
	}
	quote := func(value string) string { return "'" + strings.ReplaceAll(value, "'", "'\\''") + "'" }
	command := quote(binary)
	if subcommand != "" {
		command += " " + quote(subcommand)
	}
	command += " --events-dir " + quote(eventsDir) + " record-hook"
	type hook struct {
		Type    string `json:"type"`
		Command string `json:"command"`
		Timeout int    `json:"timeout"`
	}
	type matcher struct {
		Hooks []hook `json:"hooks"`
	}
	hooks := make(map[string][]matcher, len(codexHookKinds))
	for _, event := range codexHookKinds {
		hooks[event] = []matcher{{Hooks: []hook{{Type: "command", Command: command, Timeout: 2}}}}
	}
	encoder := json.NewEncoder(output)
	encoder.SetIndent("", "  ")
	return encoder.Encode(struct {
		Hooks map[string][]matcher `json:"hooks"`
	}{Hooks: hooks})
}
