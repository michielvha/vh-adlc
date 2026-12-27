//go:build linux

package jobs

import (
	"context"
	"debug/elf"
	"errors"
	"fmt"
	"maps"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"sync/atomic"
	"syscall"
	"time"
)

const (
	unitPrefix = "vh-adlc-jobs-"
	minSystemd = 254 // the first with --expand-environment
)

var serviceName = regexp.MustCompile(`^[a-zA-Z0-9_.@-]+\.service$`)

// Units is the Host of Linux: each program is a transient unit of the user's
// systemd.
type Units struct {
	instance string // keeps the units of two services on one host apart
	parent   string // the unit of the service, empty in a terminal
	home     string
	empty    string // holds an empty file and an empty directory
	start    string
	suffix   string // of the units, so that a test does not touch the real ones
	restart  string // how long systemd waits before it starts the service again
	count    atomic.Int64
}

// NewHost returns the Host of this system, or why no job may run on it.
func NewHost(ctx context.Context, state, instance, parent string) (Host, error) {
	release, err := os.ReadFile("/proc/sys/kernel/osrelease")
	if err != nil {
		return nil, err
	}
	if strings.Contains(strings.ToLower(string(release)), "microsoft") {
		return nil, errors.New("agent jobs are not proven under WSL yet")
	}
	out, err := exec.CommandContext(ctx, "/usr/bin/systemctl", "--user", "show", "--property=Version", "--value").Output()
	if err != nil {
		return nil, fmt.Errorf("asking the user's systemd for its version: %w", err)
	}
	if err := checkSystemd(string(out)); err != nil {
		return nil, err
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return nil, err
	}
	u := &Units{instance: instance, parent: parent, home: home, empty: filepath.Join(state, "empty"), start: strconv.FormatInt(time.Now().UnixNano(), 36), restart: "10s"}
	if err := os.MkdirAll(filepath.Join(u.empty, "dir"), 0o700); err != nil {
		return nil, err
	}
	if err := os.WriteFile(filepath.Join(u.empty, "file"), nil, 0o600); err != nil {
		return nil, err
	}
	return u, nil
}

func checkSystemd(version string) error {
	digits := strings.TrimSpace(version)
	if end := strings.IndexFunc(digits, func(r rune) bool { return r < '0' || r > '9' }); end >= 0 {
		digits = digits[:end]
	}
	n, err := strconv.Atoi(digits)
	if err != nil {
		return fmt.Errorf("unknown systemd version %q", strings.TrimSpace(version))
	}
	if n < minSystemd {
		return fmt.Errorf("systemd %d is too old; agent jobs need %d or newer", n, minSystemd)
	}
	return nil
}

func (u *Units) unit(p Program) jobUnit {
	return jobUnit{
		name:   fmt.Sprintf("%s%s-%s-%d.service", unitPrefix, u.instance, u.start, u.count.Add(1)),
		parent: u.parent, dir: p.Dir, limit: p.Limit,
	}
}

// Command implements Host.
func (u *Units) Command(ctx context.Context, p Program) (*exec.Cmd, error) {
	var props []string
	if len(p.Hide) > 0 {
		props = append(props, "PrivateUsers=yes")
	}
	for _, path := range p.Hide {
		source := filepath.Join(u.empty, "dir")
		info, err := os.Lstat(path)
		switch {
		case errors.Is(err, os.ErrNotExist): // it becomes an empty directory
		case err != nil:
			return nil, err
		case info.Mode().IsRegular():
			source = filepath.Join(u.empty, "file")
		case !info.IsDir():
			return nil, fmt.Errorf("%q cannot be hidden, because it is not a file or a directory", path)
		}
		bind, err := readOnlyBind(source, path)
		if err != nil {
			return nil, err
		}
		props = append(props, bind)
	}
	return u.unit(p).command(ctx, props, p.Env, p.Path, p.Args...)
}

// Closed implements Host.
func (u *Units) Closed(ctx context.Context, p Program, l Login) (*exec.Cmd, error) {
	files := reviewFiles{home: u.home, export: p.Dir, login: l.File, loginPath: l.Path, env: p.Env}
	if l.Bus {
		files.bus = filepath.Join("/run/user", strconv.Itoa(os.Getuid()), "bus")
	}
	return u.unit(p).reviewCommand(ctx, files, p.Path, p.Args...)
}

// Stop implements Host.
func (u *Units) Stop(ctx context.Context) error {
	return stopJobUnits(ctx, unitPrefix+u.instance+"-*.service")
}

// jobUnit describes one run, review, setup or set of checks. The caller owns
// its name and stops outstanding units when serving from a terminal.
type jobUnit struct {
	name   string
	parent string // empty when serving from a terminal
	dir    string
	limit  time.Duration
}

func (u jobUnit) command(ctx context.Context, properties []string, env map[string]string, program string, args ...string) (*exec.Cmd, error) {
	if !strings.HasPrefix(u.name, unitPrefix) || !serviceName.MatchString(u.name) {
		return nil, fmt.Errorf("invalid job unit name %q", u.name)
	}
	if u.limit.Microseconds() < 1 || !filepath.IsAbs(u.dir) || !filepath.IsAbs(program) {
		return nil, errors.New("a job unit needs a positive time limit and absolute working directory and executable paths")
	}
	launch := []string{
		"--user", "--wait", "--pipe", "--quiet", "--collect", "--expand-environment=no", "--service-type=exec",
		"--unit=" + u.name, "--working-directory=" + u.dir,
		"--property=RuntimeMaxSec=" + fmt.Sprintf("%dus", u.limit.Microseconds()),
		// After SIGTERM systemd reports success, and a check that was cut off
		// would look like one that passed.
		"--property=KillMode=control-group", "--property=KillSignal=SIGKILL", "--property=TimeoutStopSec=5s",
	}
	if u.parent != "" {
		if !serviceName.MatchString(u.parent) || u.parent == u.name {
			return nil, fmt.Errorf("invalid parent service name %q", u.parent)
		}
		// Without After, which would end the unit before the service is told to
		// stop: the service would then take a cut-off run for a failed one.
		launch = append(launch, "--property=BindsTo="+u.parent)
	}
	for _, p := range properties {
		launch = append(launch, "--property="+p)
	}
	// The user manager has its own environment. Clear it inside the unit.
	launch = append(launch, "--", "/usr/bin/env", "-i")
	for _, key := range slices.Sorted(maps.Keys(env)) {
		launch = append(launch, key+"="+env[key])
	}
	launch = append(launch, program)
	cmd := exec.CommandContext(ctx, "/usr/bin/systemd-run", append(launch, args...)...)
	cmd.Cancel = func() error { return u.cancelCommand(ctx, cmd.Process) }
	cmd.WaitDelay = 2 * time.Second
	return cmd, nil
}

func (u jobUnit) cancelCommand(ctx context.Context, launcher *os.Process) error {
	stopCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 8*time.Second)
	defer cancel()
	// Cancellation can arrive before systemd-run has registered the unit.
	// While the launcher is alive, an absent unit may still be starting.
	retry := time.NewTicker(50 * time.Millisecond)
	defer retry.Stop()
	for {
		stopped, err := stopJobUnitSelection(stopCtx, u.name)
		if stopped || err != nil {
			killErr := launcher.Kill()
			if errors.Is(killErr, os.ErrProcessDone) {
				killErr = nil
			}
			return errors.Join(err, killErr)
		}
		if errors.Is(launcher.Signal(syscall.Signal(0)), os.ErrProcessDone) {
			return os.ErrProcessDone
		}
		select {
		case <-retry.C:
		case <-stopCtx.Done():
		}
	}
}

// stopJobUnits also accepts an instance's job-unit glob for startup cleanup.
func stopJobUnits(ctx context.Context, name string) error {
	_, err := stopJobUnitSelection(ctx, name)
	return err
}

// stopJobUnitSelection reports false without an error when an exact name has
// already been collected or has yet to reach the manager.
func stopJobUnitSelection(ctx context.Context, name string) (bool, error) {
	service := name
	prefix, glob := strings.CutSuffix(name, "*.service")
	if glob {
		service = prefix + ".service"
	}
	if !strings.HasPrefix(service, unitPrefix) || !serviceName.MatchString(service) || service == unitPrefix+".service" {
		return false, fmt.Errorf("invalid job unit selection %q", name)
	}
	cmd := exec.CommandContext(ctx, "/usr/bin/systemctl", "--user", "stop", "--", name)
	cmd.Env = append(os.Environ(), "LC_ALL=C", "SYSTEMD_COLORS=0")
	cmd.WaitDelay = 2 * time.Second
	if output, err := cmd.CombinedOutput(); err != nil {
		diagnostic := strings.TrimSpace(string(output))
		if !glob && ctx.Err() == nil && strings.HasSuffix(diagnostic, ": Unit "+name+" not loaded.") {
			return false, nil
		}
		return false, fmt.Errorf("stopping job units %q: %w (%s)", name, err, diagnostic)
	}
	return true, nil
}

func readOnlyBind(source, target string) (string, error) {
	for _, path := range []string{source, target} {
		if !filepath.IsAbs(path) || strings.ContainsAny(path, ":\\\"'%\n\r\t ") {
			return "", fmt.Errorf("invalid systemd mount path %q", path)
		}
	}
	return "BindReadOnlyPaths=" + source + ":" + target, nil
}

type reviewFiles struct {
	home      string // real host home
	export    string
	login     string            // optional credential file, never a configuration directory
	loginPath string            // location relative to the review home
	bus       string            // optional real session bus socket
	env       map[string]string // beside the environment every job gets
}

// reviewCommand places the trusted client, its login and the export in a
// separate filesystem view. The caller supplies the client's read-only tools.
func (u jobUnit) reviewCommand(ctx context.Context, files reviewFiles, program string, args ...string) (*exec.Cmd, error) {
	const home, work = "/tmp/home", "/tmp/result"
	hostHome, err := filepath.EvalSymlinks(files.home)
	if err != nil {
		return nil, fmt.Errorf("resolving review host home: %w", err)
	}
	if !filepath.IsAbs(hostHome) || hostHome == "/" || strings.ContainsAny(hostHome, ":\\\"'%\n\r\t ") {
		return nil, errors.New("invalid host home for review unit")
	}
	props := []string{
		"PrivateUsers=yes", "PrivateDevices=yes", "NoNewPrivileges=yes", "ProtectHome=tmpfs",
		"ProtectSystem=strict", "InaccessiblePaths=/sys", "TemporaryFileSystem=/tmp:mode=1777 /var/tmp:ro /run:ro",
		fmt.Sprintf("TemporaryFileSystem=%s:mode=0700,uid=%d,gid=%d", home, os.Getuid(), os.Getgid()),
	}
	if !within(hostHome, "/home") && !within(hostHome, "/root") && !within(hostHome, "/run") && !within(hostHome, "/tmp") {
		props = append(props, "TemporaryFileSystem="+hostHome+":ro")
	}
	props, err = addReviewBinds(props, files, program, home, work)
	if err != nil {
		return nil, err
	}
	env := boxEnv(home)
	maps.Copy(env, files.env)
	if files.bus != "" {
		env["DBUS_SESSION_BUS_ADDRESS"] = "unix:path=/run/review-bus"
	}
	// Name lookup needs a file that is often kept under /run.
	if resolver, err := filepath.EvalSymlinks("/etc/resolv.conf"); err == nil && within(resolver, "/run") {
		bind, err := readOnlyBind(resolver, resolver)
		if err != nil {
			return nil, err
		}
		props = append(props, bind)
	}
	u.dir = work
	// Its own process list, because /proc shows the environment of every other
	// program of the user. systemd cannot hide /proc from the program it starts.
	inner := []string{"--user", "--map-current-user", "--pid", "--fork", "--kill-child", "--mount-proc", "/tmp/reviewer"}
	return u.command(ctx, props, env, "/usr/bin/unshare", append(inner, args...)...)
}

// reviewExecutable checks the entry point before the unit hides the
// installation directory. Script wrappers need a different installation.
func reviewExecutable(program string) (string, error) {
	executable, err := filepath.EvalSymlinks(program)
	if err != nil {
		return "", fmt.Errorf("resolving review executable: %w", err)
	}
	info, err := os.Stat(executable)
	if err != nil {
		return "", fmt.Errorf("inspecting review executable: %w", err)
	}
	if !info.Mode().IsRegular() || info.Mode().Perm()&0o111 == 0 {
		return "", errors.New("review client must be an executable regular file")
	}
	binary, err := elf.Open(executable)
	if err != nil {
		return "", fmt.Errorf("review client needs a native executable that can run without its installation directory: %w", err)
	}
	if err := binary.Close(); err != nil {
		return "", fmt.Errorf("closing review executable: %w", err)
	}
	return executable, nil
}

func addReviewBinds(props []string, files reviewFiles, program, home, work string) ([]string, error) {
	executable, err := reviewExecutable(program)
	if err != nil {
		return nil, err
	}
	mounts := [][2]string{{files.export, work}, {executable, "/tmp/reviewer"}}
	if files.login != "" {
		if !filepath.IsLocal(files.loginPath) || files.loginPath == "." {
			return nil, errors.New("review login needs a path inside its home")
		}
		info, err := os.Lstat(files.login)
		if err != nil {
			return nil, fmt.Errorf("inspecting review login: %w", err)
		}
		if !info.Mode().IsRegular() {
			return nil, errors.New("review login must be a regular file")
		}
		mounts = append(mounts, [2]string{files.login, filepath.Join(home, files.loginPath)})
	}
	if files.bus != "" {
		info, err := os.Lstat(files.bus)
		if err != nil {
			return nil, fmt.Errorf("inspecting review session bus: %w", err)
		}
		if info.Mode()&os.ModeSocket == 0 {
			return nil, errors.New("review session bus must be a socket")
		}
		mounts = append(mounts, [2]string{files.bus, "/run/review-bus"})
	}
	for _, mount := range mounts {
		bind, err := readOnlyBind(mount[0], mount[1])
		if err != nil {
			return nil, err
		}
		props = append(props, bind)
	}
	return props, nil
}
