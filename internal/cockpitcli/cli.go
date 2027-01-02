// Package cockpitcli connects the optional Session Cockpit to the signed
// vh-adlc binary without routing launcher output through feature reports.
package cockpitcli

import (
	"context"
	"fmt"
	"io"
	"os"
	"os/signal"
	"syscall"

	"github.com/michielvha/vh-adlc/internal/report"
	cockpit "github.com/michielvha/vh-adlc/plugins/vh-adlc-cockpit"
)

// Run launches the viewer or records hook metadata.
func Run(ctx context.Context, args []string, output io.Writer) int {
	ctx, cancel := signal.NotifyContext(ctx, syscall.SIGTERM)
	defer cancel()
	if err := cockpit.RunCodexObserve(ctx, "cockpit", args, os.Stdin, output); err != nil {
		_, _ = fmt.Fprintln(os.Stderr, "vh-adlc cockpit:", err)
		return report.Error.ExitCode()
	}
	return 0
}
