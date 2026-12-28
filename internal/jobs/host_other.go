//go:build !linux

package jobs

import (
	"context"
	"fmt"
	"runtime"
)

// NewHost refuses: nobody has proven the three guarantees of a Host here.
func NewHost(context.Context, string, string, string) (Host, error) {
	return nil, fmt.Errorf("agent jobs are not proven on %s yet", runtime.GOOS)
}
