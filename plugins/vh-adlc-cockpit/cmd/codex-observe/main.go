package main

import (
	"context"
	"fmt"
	"os"
	"os/signal"
	"syscall"

	cockpit "github.com/michielvha/vh-adlc/plugins/vh-adlc-cockpit"
)

func main() {
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	err := cockpit.RunCodexObserve(ctx, "", os.Args[1:], os.Stdin, os.Stdout)
	cancel()
	if err != nil {
		_, _ = fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
