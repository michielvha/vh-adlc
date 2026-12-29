package jobs

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

// Host is the part of the operating system that keeps a job in bounds. An
// implementation gives three guarantees: a program sees no more than it is
// given, everything it started ends with it, and the service comes back after
// a crash and a reboot.
type Host interface {
	// Command prepares a program. When it ends, reaches its limit or loses the
	// service, or when the context ends, so does everything it started.
	Command(ctx context.Context, p Program) (*exec.Cmd, error)
	// Closed prepares a program that has no sandbox of its own. It sees the
	// system's tools, its directory without write access, and its login.
	Closed(ctx context.Context, p Program, l Login) (*exec.Cmd, error)
	// Stop ends what an earlier start of the service left running.
	Stop(ctx context.Context) error
	// Install starts the service now and at every start of the host, and starts
	// it again when it ends. It replaces an earlier one, and changes nothing
	// when it returns an error about the host.
	Install(ctx context.Context, d Daemon) error
	// Start starts an installed service that was given up on.
	Start(ctx context.Context) error
	// Remove stops the service and takes it away.
	Remove(ctx context.Context) error
}

// Daemon is the service as the host runs it.
type Daemon struct {
	Path string
	Args []string
	Env  map[string]string
	// Rescue runs after the service has failed several times in a row.
	Rescue []string
}

// Program is one program to run on the host.
type Program struct {
	Dir   string
	Path  string
	Args  []string
	Env   map[string]string // all of it; nothing is inherited
	Limit time.Duration
	Hide  []string // files and directories that look empty to it
}

// Login is what a closed program needs to sign in.
type Login struct {
	File string // the credential file, if there is one
	Path string // where the program looks for it, below its home
	Bus  bool   // the login is in the desktop keyring
}

// Box is what a run or a command may reach besides the system's own tools.
type Box struct {
	Dir      string   // the worktree, or another directory to work in
	ReadOnly bool     // nothing may be written, also not in Dir
	Copy     string   // the service's copy of the repository, to read
	Cache    string   // to write; it is also the home directory
	Temp     string   // for temporary files, in Cache; empty for Cache itself
	Read     []string // further paths to read
	Env      map[string]string
	Network  bool
}

// boxPath is where the tools of a job come from.
const boxPath = "/usr/local/bin:/usr/bin:/bin"

// boxEnv is the environment that every program of a job starts from.
func boxEnv(home string) map[string]string {
	return map[string]string{"HOME": home, "PATH": boxPath, "LANG": "C.UTF-8", "XDG_CACHE_HOME": home, "TMPDIR": home}
}

// Prove shows that the end of a program takes a detached child with it. Without
// that no job may start on this host.
func Prove(ctx context.Context, h Host, dir string) error {
	dir, err := os.MkdirTemp(dir, "prove-")
	if err != nil {
		return err
	}
	defer func() { _ = os.RemoveAll(dir) }()
	// The child writes for as long as it lives, and it would end by itself later.
	// It lets go of the output, or the wait for the program would last as long
	// as the child and prove a host that leaves it running.
	const script = `setsid /bin/sh -c 'n=0; while [ $n -lt 200 ]; do n=$((n+1)); echo x >> alive; sleep 0.05; done' </dev/null >/dev/null 2>&1 &
while [ ! -s alive ]; do sleep 0.02; done`
	cmd, err := h.Command(ctx, Program{Dir: dir, Path: "/bin/sh", Args: []string{"-c", script}, Env: boxEnv(dir), Limit: 10 * time.Second})
	if err != nil {
		return err
	}
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("starting a program with a detached child: %w: %s", err, tail(string(out)))
	}
	size := func() int64 {
		info, err := os.Stat(filepath.Join(dir, "alive"))
		if err != nil {
			return 0
		}
		return info.Size()
	}
	before := size()
	if before == 0 {
		return errors.New("the detached child never started")
	}
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-time.After(300 * time.Millisecond):
	}
	if size() != before {
		return errors.New("a detached child went on after its program had ended")
	}
	return nil
}

const (
	unitGrace = 20 * time.Second // for a program to end at its own limit
	signalLag = 200 * time.Millisecond
)

// limited runs f under a time limit. The unit has the same limit; the context
// is for a host that does not keep to it.
func limited(ctx context.Context, limit time.Duration, f func(context.Context) error) error {
	inner, cancel := context.WithTimeout(ctx, limit+unitGrace)
	defer cancel()
	begin := time.Now()
	err := f(inner)
	took := time.Since(begin)
	if err != nil {
		// Stopping the service also ends the units. Its own signal may come a
		// moment later, and then the error says nothing about the run.
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(signalLag):
		}
	}
	if err != nil && took >= limit {
		return fmt.Errorf("%w: %w", ErrTimeLimit, err)
	}
	return err
}

// tailBuffer keeps the end of what a program writes.
type tailBuffer struct {
	limit int
	data  []byte
}

func (b *tailBuffer) Write(p []byte) (int, error) {
	b.data = append(b.data, p...)
	// Cutting only now and then keeps many small writes cheap.
	if len(b.data) > 2*b.limit {
		b.data = append(b.data[:0], b.data[len(b.data)-b.limit:]...)
	}
	return len(p), nil
}

func (b *tailBuffer) String() string {
	return string(b.data[max(0, len(b.data)-b.limit):])
}

// findProgram returns the program behind a command name. A package manager may
// put a script in front of it, which needs a runtime that a job does not have;
// the patterns say where the program itself is, seen from that script.
//
// Another program may put a script of the same name on PATH that only offers to
// install the real one, so the rest of PATH counts too.
func findProgram(name string, patterns ...string) (string, error) {
	var scripts []string
	for _, dir := range filepath.SplitList(os.Getenv("PATH")) {
		if !filepath.IsAbs(dir) {
			continue
		}
		path, err := exec.LookPath(filepath.Join(dir, name))
		if err != nil {
			continue
		}
		if path, err = filepath.EvalSymlinks(path); err != nil {
			return "", err
		}
		if script, err := isScript(path); err != nil {
			return "", err
		} else if !script {
			return path, nil
		}
		for _, pattern := range patterns {
			found, err := filepath.Glob(filepath.Join(filepath.Dir(path), pattern))
			if err != nil {
				return "", err
			}
			if len(found) != 1 {
				continue
			}
			if script, err := isScript(found[0]); err == nil && !script {
				return filepath.EvalSymlinks(found[0])
			}
		}
		scripts = append(scripts, path)
	}
	if len(scripts) == 0 {
		return "", fmt.Errorf("%s is not on PATH", name)
	}
	return "", fmt.Errorf("%s: a script, and the program it starts was not found", strings.Join(scripts, ", "))
}

func isScript(path string) (bool, error) {
	f, err := os.Open(path) //nolint:gosec // A program the user has installed.
	if err != nil {
		return false, err
	}
	defer func() { _ = f.Close() }()
	head := make([]byte, 2)
	n, err := f.Read(head)
	if err != nil {
		return false, err
	}
	return bytes.Equal(head[:n], []byte("#!")), nil
}
