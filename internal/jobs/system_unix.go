//go:build !windows

package jobs

import (
	"errors"
	"os"
	"os/exec"
	"syscall"
	"time"
)

// freeGB is the space that is left where a directory is.
func freeGB(dir string) (int, error) {
	var st syscall.Statfs_t
	if err := syscall.Statfs(dir, &st); err != nil {
		return 0, err
	}
	return int(uint64(st.Bavail) * uint64(st.Bsize) >> 30), nil //nolint:gosec,unconvert // The types differ between systems.
}

// lockFile keeps a second service of this user out. The lock ends with the
// process.
func lockFile(path string) error {
	fd, err := syscall.Open(path, syscall.O_CREAT|syscall.O_RDWR|syscall.O_CLOEXEC, 0o600)
	if err != nil {
		return err
	}
	if err := syscall.Flock(fd, syscall.LOCK_EX|syscall.LOCK_NB); err != nil {
		_ = syscall.Close(fd)
		if errors.Is(err, syscall.EWOULDBLOCK) {
			return errors.New("a service of this user is already running on this host")
		}
		return err
	}
	return nil
}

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
