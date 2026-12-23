package browser

import (
	"context"
	"net"
	"os"
	"os/exec"
	"syscall"
	"testing"
	"testing/synctest"
	"time"
)

func TestMobileGeometryRequiresOneExplicitUnitScale(t *testing.T) {
	for _, args := range [][]string{
		nil,
		{"--force-device-scale-factor=2"},
		{"--force-device-scale-factor=1", "--force-device-scale-factor=2"},
		{"--force-device-scale-factor", "1"},
	} {
		if usesUnitDeviceScale(args) {
			t.Fatalf("accepted unverifiable scale: %q", args)
		}
	}
	if !usesUnitDeviceScale([]string{"--force-device-scale-factor=1"}) {
		t.Fatal("rejected owned unit scale")
	}
}

func TestMobileFocusDiscardsReplyToCanceledRequest(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		client, worker := net.Pipe()
		defer func() { _ = client.Close() }()
		defer func() { _ = worker.Close() }()
		if err := worker.SetDeadline(time.Now().Add(time.Second)); err != nil {
			t.Fatal(err)
		}
		focus := mobileFocus{conn: client}
		readRequest := func(want string) {
			t.Helper()
			var packet [mobilePacketSize]byte
			n, err := worker.Read(packet[:])
			if err != nil || string(packet[:n]) != want {
				t.Fatalf("worker received %q, error %v; want %s", packet[:n], err, want)
			}
		}
		ctx, cancel := context.WithCancel(t.Context())
		defer cancel()
		first := make(chan error, 1)
		go func() {
			_, err := focus.sample(ctx, 100, 10, 20)
			first <- err
		}()
		readRequest("[1,100,10,20]")
		cancel()
		if err := <-first; err != errMobileFocusUnavailable {
			t.Fatalf("canceled sample returned %v", err)
		}

		second := make(chan mobileSample, 1)
		go func() {
			sample, _ := focus.sample(t.Context(), 100, 30, 40)
			second <- sample
		}()
		readRequest("[2,100,30,40]")
		if _, err := worker.Write([]byte(`{"sequence":1,"field":{"token":"old","mode":"text"}}`)); err != nil {
			t.Fatal(err)
		}
		if _, err := worker.Write([]byte(`{"sequence":2,"field":null}`)); err != nil {
			t.Fatal(err)
		}
		if sample := <-second; sample.Sequence != 2 || sample.Field != nil {
			t.Fatalf("unexpected current sample %+v", sample)
		}
	})
}

// The helper script imports D-Bus bindings that a build host may lack. This stands
// in for them and for a browser that gives one answer per argument, each to one check.
// As in dbus-python, an exception's text is not its D-Bus name. Every question to the
// browser must carry the 80 ms limit; without it the worker ends and the test fails.
const accessibilityFake = `
import sys, types
answers = sys.argv.pop().split()
class DBusException(Exception):
    def __init__(self, message, name):
        super().__init__(message)
        self.name = name
    def get_dbus_name(self): return self.name
def matches():
    answer = answers.pop(0)
    if answer == "nothing": return []
    if answer == "field": return [(":1.1", "/org/a11y/atspi/accessible/1")]
    raise DBusException("The call did not succeed. Possible causes include: NoReply.", "org.freedesktop.DBus.Error." + answer)
replies = {
    "GetChildren": lambda: [(":1.1", "")], "GetConnectionUnixProcessID": lambda: 100, "GetMatches": matches,
    "GetState": lambda: [0xffffffff, 0], "GetExtents": lambda: (0, 0, 100, 40), "GetRoleName": lambda: "password text",
}
class Interface:
    def __init__(self, target, name): pass
    def __getattr__(self, method):
        def call(*_, timeout=None, **__):
            if timeout != .08: sys.exit(f"{method} was called with timeout {timeout}")
            return replies[method]()
        return call
class Bus:
    def __init__(self, address): pass
    def name_has_owner(self, name): return True
    def get_object(self, *_, **__): return None
class Names:
    def __getattr__(self, name): return 41 if name == "READ_ONLY" else 1
dbus = types.ModuleType("dbus")
dbus.DBusException, dbus.Interface, dbus.UInt32 = DBusException, Interface, int
dbus.bus = types.SimpleNamespace(BusConnection=Bus)
gi, repository = types.ModuleType("gi"), types.ModuleType("gi.repository")
gi.require_version = lambda *_: None
repository.Atspi = types.SimpleNamespace(StateType=Names(), CollectionMatchType=Names(), CollectionSortOrder=Names())
sys.modules.update({"dbus": dbus, "gi": gi, "gi.repository": repository})
`

func TestMobileFocus_OnlyATimeoutIsUnavailable(t *testing.T) {
	pair, err := syscall.Socketpair(syscall.AF_UNIX, syscall.SOCK_SEQPACKET|syscall.SOCK_CLOEXEC, 0)
	if err != nil {
		t.Fatal(err)
	}
	parent, peer := os.NewFile(uintptr(pair[0]), "supervisor"), os.NewFile(uintptr(pair[1]), "worker")
	conn, err := net.FileConn(parent)
	_ = parent.Close()
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = conn.Close() }()
	worker := exec.Command("python3", "-I", "-c", accessibilityFake+mobileFocusScript, "address", "field NoReply NoReply field nothing UnknownObject field")
	worker.ExtraFiles, worker.Stderr = []*os.File{peer}, os.Stderr
	err = worker.Start()
	_ = peer.Close()
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = worker.Process.Kill(); _ = worker.Wait() }()
	if err = conn.SetReadDeadline(time.Now().Add(10 * time.Second)); err != nil {
		t.Fatal(err)
	}
	var ready [1]byte
	if _, err = conn.Read(ready[:]); err != nil {
		t.Fatal(err)
	}
	focus := mobileFocus{conn: conn}
	for i, want := range []string{"field", "unavailable", "unavailable", "field", "no field", "no field", "field"} {
		sample, err := focus.sample(t.Context(), 100, 10, 20)
		got := "field"
		if err != nil {
			got = "unavailable"
		} else if sample.Field == nil {
			got = "no field"
		}
		if got != want {
			t.Fatalf("check %d answered %q instead of %q", i+1, got, want)
		}
	}
}
