//go:build linux

package jobs

import (
	"context"
	"errors"
	"fmt"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"sync/atomic"
	"syscall"
	"testing"
	"time"
)

func TestUnitBoundsAndBindsProcess(t *testing.T) {
	t.Setenv("GH_TOKEN", "planted")
	u := jobUnit{name: "vh-adlc-jobs-test.service", parent: "vh-adlc-jobs.service", dir: "/worktree", limit: 1500 * time.Millisecond}
	cmd, err := u.command(t.Context(), nil, map[string]string{"HOME": "/cache"}, "/usr/bin/printf", "%s", "$HOME")
	if err != nil {
		t.Fatal(err)
	}
	for _, arg := range []string{"--user", "--wait", "--pipe", "--collect", "--expand-environment=no", "--service-type=exec", "--property=RuntimeMaxSec=1500000us", "--property=KillMode=control-group", "--property=KillSignal=SIGKILL", "--property=BindsTo=vh-adlc-jobs.service"} {
		if !slices.Contains(cmd.Args, arg) {
			t.Errorf("launch is missing %q", arg)
		}
	}
	want := []string{"--", "/usr/bin/env", "-i", "HOME=/cache", "/usr/bin/printf", "%s", "$HOME"}
	if !slices.Equal(cmd.Args[len(cmd.Args)-len(want):], want) {
		t.Errorf("launch tail = %q, want %q", cmd.Args[len(cmd.Args)-len(want):], want)
	}
	if cmd.WaitDelay <= 0 {
		t.Error("cancelled launcher has no wait bound")
	}
	u.limit = 0
	if _, err := u.command(t.Context(), nil, nil, "/usr/bin/true"); err == nil {
		t.Fatal("an unbounded unit was accepted")
	}
}

func TestReviewRejectsScriptEntrypoint(t *testing.T) {
	program := filepath.Join(t.TempDir(), "reviewer")
	if err := os.WriteFile(program, []byte("#!/bin/sh\nexec \"${0%/*}/client\"\n"), 0o700); err != nil {
		t.Fatal(err)
	}
	u := jobUnit{name: "vh-adlc-jobs-review.service", limit: time.Second}
	_, err := u.reviewCommand(t.Context(), reviewFiles{home: t.TempDir(), export: t.TempDir()}, program)
	if err == nil || !strings.Contains(err.Error(), "native executable") {
		t.Fatalf("expected a native executable requirement, got %v", err)
	}
}

func TestReviewHidesHostAndMountsOnlySelectedFiles(t *testing.T) {
	home := t.TempDir()
	login := filepath.Join(home, "auth.json")
	if err := os.WriteFile(login, []byte("fixture"), 0o600); err != nil {
		t.Fatal(err)
	}
	export := t.TempDir()
	u := jobUnit{name: "vh-adlc-jobs-review.service", limit: time.Second}
	cmd, err := u.reviewCommand(t.Context(), reviewFiles{home: home, export: export, login: login, loginPath: ".copilot/auth.json"}, "/usr/bin/true")
	if err != nil {
		t.Fatal(err)
	}
	args := strings.Join(cmd.Args, "\n")
	for _, fragment := range []string{"ProtectHome=tmpfs", "/run:ro", "/tmp:", "/tmp/home:mode=", "--mount-proc\n/tmp/reviewer", export + ":/tmp/result", login + ":/tmp/home/.copilot/auth.json", "HOME=/tmp/home", "--working-directory=/tmp/result"} {
		if !strings.Contains(args, fragment) {
			t.Errorf("review launch is missing %q", fragment)
		}
	}
	if strings.Contains(args, "DBUS_SESSION_BUS_ADDRESS=") {
		t.Error("review without a keyring login received the session bus")
	}
}

func writeUnitFixture(t *testing.T, path, text string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(text), 0o600); err != nil {
		t.Fatal(err)
	}
}

func requireLiveUnits(t *testing.T) {
	t.Helper()
	if os.Getenv("VH_ADLC_JOBS_LIVE") != "1" {
		t.Skip("on an unsandboxed disposable Linux account with a systemd 254 or newer user session, " +
			"set VH_ADLC_JOBS_LIVE_ALT_HOME to a writable directory outside the masked paths, then run " +
			"VH_ADLC_JOBS_LIVE=1 go test -count=1 -v ./internal/jobs -run Live. The tests start no model.")
	}
}

func liveUnit(t *testing.T, dir string, limit time.Duration) jobUnit {
	t.Helper()
	tmp := t.TempDir()
	name := unitPrefix + filepath.Base(filepath.Dir(tmp)) + "-" + filepath.Base(tmp)
	t.Cleanup(func() {
		ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
		defer cancel()
		if err := stopJobUnits(ctx, name+".service"); err != nil {
			t.Error(err)
		}
	})
	return jobUnit{name: name + ".service", dir: dir, limit: limit}
}

func TestReviewUnitLive(t *testing.T) {
	requireLiveUnits(t)
	userHome, err := os.UserHomeDir()
	if err != nil {
		t.Fatal(err)
	}
	userHome, err = filepath.EvalSymlinks(userHome)
	if err != nil || (!within(userHome, "/home") && !within(userHome, "/root")) {
		t.Fatalf("ProtectHome proof needs a disposable account whose home resolves under /home or /root: %v", err)
	}
	alt, err := filepath.EvalSymlinks(os.Getenv("VH_ADLC_JOBS_LIVE_ALT_HOME"))
	if err != nil || !filepath.IsAbs(alt) {
		t.Fatal("set VH_ADLC_JOBS_LIVE_ALT_HOME to a writable absolute directory outside the masked paths")
	}
	for _, masked := range []string{"/home", "/root", "/tmp", "/var/tmp", "/run", "/proc", "/sys", "/dev"} {
		if within(alt, masked) {
			t.Fatalf("VH_ADLC_JOBS_LIVE_ALT_HOME is already masked by the review unit under %s", masked)
		}
	}
	t.Run("file login and standard home", func(t *testing.T) { testReviewHome(t, userHome, false) })
	t.Run("bus login and alternate home", func(t *testing.T) { testReviewHome(t, alt, true) })
}

func testReviewHome(t *testing.T, root string, keyring bool) {
	t.Helper()
	home, err := os.MkdirTemp(root, "vh-adlc-probe-")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := os.RemoveAll(home); err != nil {
			t.Error(err)
		}
	})
	export := t.TempDir()
	secret := filepath.Join(home, ".ssh", "fixture")
	writeUnitFixture(t, secret, "planted")
	writeUnitFixture(t, filepath.Join(export, "change"), "export")
	if err := os.Symlink(secret, filepath.Join(export, "link")); err != nil {
		t.Fatal(err)
	}
	runtimeDir := os.Getenv("XDG_RUNTIME_DIR")
	if !within(runtimeDir, "/run/user") {
		t.Fatal("review socket proof requires XDG_RUNTIME_DIR under /run/user")
	}
	socketDir, err := os.MkdirTemp(runtimeDir, "vh-adlc-probe-")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := os.Remove(socketDir); err != nil {
			t.Error(err)
		}
	})
	socketPath := filepath.Join(socketDir, "socket")
	socket, err := net.ListenUnix("unix", &net.UnixAddr{Name: socketPath, Net: "unix"})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := socket.Close(); err != nil {
			t.Error(err)
		}
	})
	files := reviewFiles{home: home, export: export}
	if keyring {
		files.bus = socketPath
	} else {
		files.login = filepath.Join(home, "review-auth.json")
		files.loginPath = "auth.json"
		writeUnitFixture(t, files.login, "review login")
	}
	u := liveUnit(t, export, 10*time.Second)
	cmd, err := u.reviewCommand(t.Context(), files, "/bin/sh", "-c", `
set -eu
test "$(cat change)" = export
printf probe > "$HOME/home-probe"
printf probe > "$TMPDIR/temp-probe"
printf probe > "$XDG_CACHE_HOME/cache-probe"
if [ "$3" = true ]; then
    test "$DBUS_SESSION_BUS_ADDRESS" = unix:path=/run/review-bus
    test -S /run/review-bus
    test ! -e "$HOME/auth.json"
else
    test "$(cat "$HOME/auth.json")" = 'review login'
    test ! -S /run/review-bus
fi
test "$(ls /proc | grep -c '^[0-9]')" -lt 8
test ! -r "$1"
test ! -r link
test ! -S "$2"
test ! -S /run/docker.sock
if ( : > change ) 2>/dev/null; then exit 1; fi
`, "probe", secret, socketPath, strconv.FormatBool(keyring))
	if err != nil {
		t.Fatal(err)
	}
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("review unit probe: %v\n%s", err, out)
	}
}

func TestJobUnitLifetimeLive(t *testing.T) {
	requireLiveUnits(t)
	t.Run("already absent", func(t *testing.T) {
		u := liveUnit(t, t.TempDir(), time.Second)
		if err := stopJobUnits(t.Context(), u.name); err != nil {
			t.Fatal(err)
		}
	})
	for _, signal := range []string{"timeout", "cancel", "stop", "SIGTERM", "SIGKILL"} {
		t.Run(signal, func(t *testing.T) {
			dir := t.TempDir()
			u := liveUnit(t, dir, 10*time.Second)
			if signal == "timeout" {
				u.limit = 3 * time.Second
			} else if signal != "cancel" {
				parent := liveUnit(t, dir, 15*time.Second)
				out, err := exec.CommandContext(t.Context(), "/usr/bin/systemd-run", "--user", "--quiet", "--collect", "--service-type=exec", "--property=RuntimeMaxSec=15s", "--unit="+parent.name, "--", "/usr/bin/sleep", "15").CombinedOutput()
				if err != nil {
					t.Fatalf("starting stand-in parent unit: %v\n%s", err, out)
				}
				u.parent = parent.name
			}
			ctx, cancel := context.WithTimeout(t.Context(), 16*time.Second)
			defer cancel()
			cmd, err := u.command(ctx, nil, boxEnv(dir), "/bin/sh", "-c", `setsid /bin/sh -c 'echo "$$" > child; exec sleep 15' & wait`)
			if err != nil {
				t.Fatal(err)
			}
			if err := cmd.Start(); err != nil {
				t.Fatal(err)
			}
			defer func() {
				if cmd.ProcessState == nil {
					cancel()
					_ = cmd.Wait()
				}
			}()
			var pid int
			waitUnitCondition(t, 2*time.Second, "detached child to start", func() bool {
				data, err := os.ReadFile(filepath.Join(dir, "child"))
				if err != nil {
					return false
				}
				pid, err = strconv.Atoi(strings.TrimSpace(string(data)))
				return err == nil && pid > 1 && syscall.Kill(pid, 0) == nil
			})
			switch signal {
			case "cancel":
				cancel()
			case "stop":
				if out, err := exec.CommandContext(ctx, "/usr/bin/systemctl", "--user", "stop", u.parent).CombinedOutput(); err != nil {
					t.Fatalf("stopping parent: %v\n%s", err, out)
				}
			case "SIGTERM", "SIGKILL":
				out, err := exec.CommandContext(ctx, "/usr/bin/systemctl", "--user", "kill", "--kill-whom=main", "--signal="+signal, u.parent).CombinedOutput()
				if err != nil {
					t.Fatalf("signalling parent: %v\n%s", err, out)
				}
			}
			waitUnitCondition(t, 6*time.Second, "detached child to exit", func() bool { return errors.Is(syscall.Kill(pid, 0), syscall.ESRCH) })
			if err := cmd.Wait(); err == nil {
				t.Fatal("a unit that was cut off reported success")
			} else if signal != "cancel" && ctx.Err() != nil {
				t.Fatalf("waiting for transient unit: %v (%v)", ctx.Err(), err)
			}
		})
	}
}

var liveHosts atomic.Int64

func liveHost(t *testing.T) *Units {
	t.Helper()
	requireLiveUnits(t)
	state := resolvedDir(t)
	h, err := NewHost(t.Context(), state, fmt.Sprintf("test%dx%d", os.Getpid(), liveHosts.Add(1)), "")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := h.Stop(context.Background()); err != nil {
			t.Error(err)
		}
	})
	return h.(*Units)
}

func TestProveLive(t *testing.T) {
	h := liveHost(t)
	if err := Prove(t.Context(), h, h.empty); err != nil {
		t.Fatal(err)
	}
}

// The second start of a service ends what the first one left.
func TestStopLive(t *testing.T) {
	h := liveHost(t)
	cmd, err := h.Command(t.Context(), Program{Dir: "/", Path: "/usr/bin/sleep", Args: []string{"20"}, Limit: 20 * time.Second})
	if err != nil {
		t.Fatal(err)
	}
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	time.Sleep(500 * time.Millisecond)
	begin := time.Now()
	if err := h.Stop(t.Context()); err != nil {
		t.Fatal(err)
	}
	if err := cmd.Wait(); err == nil || time.Since(begin) > 8*time.Second {
		t.Errorf("the program ended with %v after %v", err, time.Since(begin))
	}
}

func TestHide(t *testing.T) {
	dir := t.TempDir()
	h := &Units{instance: "x", empty: "/empty"}
	writeUnitFixture(t, filepath.Join(dir, "file"), "x")
	if err := os.Mkdir(filepath.Join(dir, "dir"), 0o700); err != nil {
		t.Fatal(err)
	}
	p := Program{Dir: "/", Path: "/usr/bin/true", Limit: time.Second, Hide: []string{filepath.Join(dir, "file"), filepath.Join(dir, "dir"), filepath.Join(dir, "none")}}
	cmd, err := h.Command(t.Context(), p)
	if err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{"/empty/file:" + p.Hide[0], "/empty/dir:" + p.Hide[1], "/empty/dir:" + p.Hide[2]} {
		if !slices.Contains(cmd.Args, "--property=BindReadOnlyPaths="+want) {
			t.Errorf("the unit does not mount %s: %q", want, cmd.Args)
		}
	}
	p.Hide = []string{"/dev/null"}
	if _, err := h.Command(t.Context(), p); err == nil {
		t.Error("a device was hidden")
	}
	p.Hide = []string{dir + "/with space"}
	if _, err := h.Command(t.Context(), p); err == nil {
		t.Error("a path that systemd splits was accepted")
	}
}

func TestCheckSystemd(t *testing.T) {
	for version, ok := range map[string]bool{"254": true, "255.4-1ubuntu8.19\n": true, "257~rc1": true, "253.9": false, "": false, "v255": false} {
		if err := checkSystemd(version); (err == nil) != ok {
			t.Errorf("systemd %q: %v", version, err)
		}
	}
}

func waitUnitCondition(t *testing.T, limit time.Duration, condition string, ready func() bool) {
	t.Helper()
	deadline := time.Now().Add(limit)
	for !ready() {
		if time.Now().After(deadline) {
			t.Fatalf("timed out waiting for %s", condition)
		}
		time.Sleep(20 * time.Millisecond)
	}
}

func TestUnitFiles(t *testing.T) {
	u := &Units{suffix: "-x", restart: "10s"}
	service, rescue := u.unitFiles(Daemon{
		Path: "/s/vh-adlc", Args: []string{"jobs", "serve", "--repo", `/a $b "100%"`}, Env: map[string]string{"PATH": "/x:/y"},
		Rescue: []string{"/s/vh-adlc.previous", "jobs", "rescue"},
	})
	for _, want := range []string{
		"OnFailure=vh-adlc-jobs-rescue-x.service\n", `ExecStart="/s/vh-adlc" "jobs" "serve" "--repo" "/a $$b \"100%%\""` + "\n",
		`Environment="PATH=/x:/y"` + "\n", `Environment="VH_ADLC_JOBS_UNIT=vh-adlc-jobs-x.service"` + "\n", "Restart=always\n", "WantedBy=default.target\n",
	} {
		if !strings.Contains(service, want) {
			t.Errorf("the service misses %s in\n%s", want, service)
		}
	}
	if !strings.Contains(rescue, `ExecStart="/s/vh-adlc.previous" "jobs" "rescue"`+"\n") || !strings.Contains(rescue, `Environment="PATH=/x:/y"`) {
		t.Errorf("rescue:\n%s", rescue)
	}
}

// A service that fails at every start is given up on after three, and then the
// rescue runs, which here repairs it.
func TestInstallLive(t *testing.T) {
	u := liveHost(t)
	dir := resolvedDir(t)
	u.suffix, u.restart = "-test"+strconv.Itoa(os.Getpid()), "100ms"
	t.Cleanup(func() {
		if err := u.Remove(context.Background()); err != nil {
			t.Error(err)
		}
		if _, err := os.Stat(filepath.Join(u.unitDir(), u.serviceUnit())); !os.IsNotExist(err) {
			t.Errorf("the unit file is still there: %v", err)
		}
	})
	broken, rescue := filepath.Join(dir, "service"), filepath.Join(dir, "rescue")
	writeUnitFixture(t, broken, "#!/bin/sh\necho start \"$1\" >> "+dir+"/log\nexit 1\n")
	writeUnitFixture(t, rescue, "#!/bin/sh\necho rescue >> "+dir+"/log\nprintf '#!/bin/sh\\necho works >> "+dir+"/log\\nexec sleep 30\\n' > "+broken+"\n"+
		"systemctl --user reset-failed "+u.serviceUnit()+"\nsystemctl --user start "+u.serviceUnit()+"\n")
	for _, path := range []string{broken, rescue} {
		if err := os.Chmod(path, 0o700); err != nil {
			t.Fatal(err)
		}
	}
	// The first start fails, which systemctl may already tell.
	if err := u.Install(t.Context(), Daemon{Path: broken, Args: []string{"100% $HOME"}, Env: map[string]string{"PATH": boxPath}, Rescue: []string{rescue}}); err != nil {
		t.Log(err)
	}
	want := strings.Repeat("start 100% $HOME\n", 3) + "rescue\nworks\n"
	var got []byte
	waitUnitCondition(t, 15*time.Second, "the rescue", func() bool {
		got, _ = os.ReadFile(filepath.Join(dir, "log"))
		return strings.HasSuffix(string(got), "works\n")
	})
	if string(got) != want {
		t.Errorf("log:\n%s\nwant:\n%s", got, want)
	}
}
