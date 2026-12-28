//go:build linux

package jobs

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"maps"
	"os"
	"os/exec"
	"os/user"
	"path/filepath"
	"slices"
	"strings"
)

// The variable tells the service which unit it runs in.
const unitVariable = "VH_ADLC_JOBS_UNIT"

func (u *Units) serviceUnit() string {
	return strings.TrimSuffix(unitPrefix, "-") + u.suffix + ".service"
}
func (u *Units) rescueUnit() string { return unitPrefix + "rescue" + u.suffix + ".service" }

func (u *Units) unitDir() string {
	if dir := os.Getenv("XDG_CONFIG_HOME"); filepath.IsAbs(dir) {
		return filepath.Join(dir, "systemd", "user")
	}
	return filepath.Join(u.home, ".config", "systemd", "user")
}

func systemctl(ctx context.Context, args ...string) error {
	out, err := exec.CommandContext(ctx, "/usr/bin/systemctl", append([]string{"--user"}, args...)...).CombinedOutput()
	if err != nil {
		return fmt.Errorf("systemctl %s: %w: %s", args[0], err, tail(string(out)))
	}
	return nil
}

// Install implements Host.
func (u *Units) Install(ctx context.Context, d Daemon) error {
	me, err := user.Current()
	if err != nil {
		return err
	}
	out, err := exec.CommandContext(ctx, "/usr/bin/loginctl", "show-user", "--property=Linger", "--value", "--", me.Username).CombinedOutput()
	if err != nil || strings.TrimSpace(string(out)) != "yes" {
		return errors.New("the services of this user stop at logout; `loginctl enable-linger` changes that")
	}
	if err := os.MkdirAll(u.unitDir(), 0o700); err != nil {
		return err
	}
	service, rescue := u.unitFiles(d)
	for name, text := range map[string]string{u.serviceUnit(): service, u.rescueUnit(): rescue} {
		if err := writeFile(filepath.Join(u.unitDir(), name), []byte(text)); err != nil {
			return err
		}
	}
	if err := systemctl(ctx, "daemon-reload"); err != nil {
		return err
	}
	if err := systemctl(ctx, "enable", "--", u.serviceUnit()); err != nil {
		return err
	}
	return u.Start(ctx)
}

// Start implements Host.
func (u *Units) Start(ctx context.Context) error {
	// It fails for a unit that has not failed, which is no problem here.
	_ = systemctl(ctx, "reset-failed", "--", u.serviceUnit())
	return systemctl(ctx, "restart", "--", u.serviceUnit())
}

// Remove implements Host.
func (u *Units) Remove(ctx context.Context) error {
	found := false
	for _, name := range []string{u.rescueUnit(), u.serviceUnit()} {
		path := filepath.Join(u.unitDir(), name)
		if _, err := os.Lstat(path); errors.Is(err, fs.ErrNotExist) {
			continue
		}
		found = true
		if err := systemctl(ctx, "disable", "--now", "--", name); err != nil {
			return err
		}
		if err := os.Remove(path); err != nil {
			return err
		}
	}
	if !found {
		return nil
	}
	return systemctl(ctx, "daemon-reload")
}

// unitFiles writes both units. RestartMode keeps systemd from running the rescue
// at every failure instead of after the last one.
func (u *Units) unitFiles(d Daemon) (service, rescue string) {
	command := func(args []string) string {
		line := unitQuote(d.Path, true)
		for _, a := range args {
			line += " " + unitQuote(a, true)
		}
		return line
	}
	env := maps.Clone(d.Env)
	if env == nil {
		env = map[string]string{}
	}
	env[unitVariable] = u.serviceUnit()
	var vars strings.Builder
	for _, name := range slices.Sorted(maps.Keys(env)) {
		fmt.Fprintf(&vars, "Environment=%s\n", unitQuote(name+"="+env[name], false))
	}
	service = fmt.Sprintf(`[Unit]
Description=Agent jobs of vh-adlc
StartLimitIntervalSec=300
StartLimitBurst=3
OnFailure=%s

[Service]
ExecStart=%s
%sRestart=always
RestartMode=direct
RestartSec=%s
TimeoutStopSec=60

[Install]
WantedBy=default.target
`, u.rescueUnit(), command(d.Args), vars.String(), u.restart)
	d.Path = d.Rescue[0]
	rescue = fmt.Sprintf(`[Unit]
Description=Bring the agent jobs of vh-adlc back

[Service]
Type=oneshot
ExecStart=%s
%s`, command(d.Rescue[1:]), vars.String())
	return service, rescue
}

// unitQuote writes a word of a unit file. In a command line systemd also
// replaces variables.
func unitQuote(s string, command bool) string {
	s = strings.NewReplacer(`\`, `\\`, `"`, `\"`, `%`, `%%`, "\n", `\n`).Replace(s)
	if command {
		s = strings.ReplaceAll(s, "$", "$$")
	}
	return `"` + s + `"`
}
