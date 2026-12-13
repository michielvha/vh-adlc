package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"os/signal"
	"syscall"

	cockpit "github.com/michielvha/vh-adlc/plugins/vh-adlc-cockpit"
)

func run(ctx context.Context) error {
	executable := flag.String("codex", "codex", "Path to the installed Codex CLI")
	eventsDir := flag.String("events-dir", "", "Private directory shared with the Codex hook")
	flag.Parse()
	if flag.NArg() != 1 {
		return fmt.Errorf("usage: codex-observe [-codex path] [-events-dir path] <Codex chat deep link|record-hook>")
	}
	if flag.Arg(0) == "record-hook" {
		return cockpit.RecordCodexHook(*eventsDir, os.Stdin)
	}
	id, err := cockpit.CodexThreadID(flag.Arg(0))
	if err != nil {
		return err
	}
	thread, err := cockpit.ReadCodexThread(ctx, *executable, id)
	if err != nil {
		return err
	}
	return cockpit.ServeCodexObserve(ctx, thread, *eventsDir, os.Stdout)
}

func main() {
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	err := run(ctx)
	cancel()
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
