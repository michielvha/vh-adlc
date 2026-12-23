package state

import (
	"net"
	"os"
	"path/filepath"
	"testing"
	"time"
)

// A filesystem can reuse the inode of a socket that no process holds open, and two sockets created in
// one clock tick share a modification time. Each case leaves one of the two to tell the replacement apart.
func TestSocketLeasePreservesAReplacedPath(t *testing.T) {
	bound := time.Now().Add(-time.Minute)
	for _, test := range []struct {
		name     string
		crashed  bool
		replaced time.Time
	}{
		{name: "live", replaced: bound},
		{name: "recovery", crashed: true, replaced: bound.Add(time.Second)},
	} {
		t.Run(test.name, func(t *testing.T) {
			name := filepath.Join(t.TempDir(), "p.sock")
			first := listenPrivate(t, name, bound)
			lease, err := CaptureSocket(name)
			if err != nil {
				t.Fatal(err)
			}
			if test.crashed {
				_ = first.Close()
			}
			if err = ReleaseSocket(name, lease); err != nil {
				t.Fatal(err)
			}
			listenPrivate(t, name, test.replaced)
			if err = ReleaseSocket(name, lease); err == nil {
				t.Fatal("foreign replacement was removed")
			}
			if _, err = os.Lstat(name); err != nil {
				t.Fatal("replacement socket disappeared")
			}
		})
	}
}

// listenPrivate binds a private socket, dated bound, whose path stays when it closes, as after a crash.
func listenPrivate(t *testing.T, name string, bound time.Time) *net.UnixListener {
	t.Helper()
	listener, err := net.ListenUnix("unix", &net.UnixAddr{Name: name, Net: "unix"})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = listener.Close() })
	listener.SetUnlinkOnClose(false)
	if err = os.Chmod(name, 0o600); err != nil {
		t.Fatal(err)
	}
	if err = os.Chtimes(name, bound, bound); err != nil {
		t.Fatal(err)
	}
	return listener
}
