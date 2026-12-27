//go:build !windows

package jobs

import (
	"errors"
	"os"
	"os/exec"
	"syscall"
	"time"
)

// endWithGroup makes a cancelled Git take its helpers with it.
func endWithGroup(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	cmd.Cancel = func() error {
		group := -cmd.Process.Pid
		err := syscall.Kill(group, syscall.SIGTERM)
		switch {
		case errors.Is(err, syscall.ESRCH):
			return os.ErrProcessDone
		case err != nil:
			return err
		}
		// Git removes its lock files on SIGTERM. Give it time to do so
		// before killing any processes that remain in the group.
		time.Sleep(250 * time.Millisecond)
		if err := syscall.Kill(group, syscall.SIGKILL); !errors.Is(err, syscall.ESRCH) {
			return err
		}
		return nil
	}
}
