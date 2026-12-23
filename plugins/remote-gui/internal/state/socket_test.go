package state

import (
	"net"
	"os"
	"path/filepath"
	"testing"
	"time"
)

// A filesystem can reuse the inode of a socket that no process holds open, and two sockets created in
// one clock tick share a modification time. In the live case only the inode tells them apart. In the
// recovery case only the time does, where the filesystem reuses the inode.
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

// The recovery case can't show this on a filesystem that never reuses an inode, such as tmpfs.
func TestSocketLeasePreservesTheSameInodeWithAnotherTime(t *testing.T) {
	name := filepath.Join(t.TempDir(), "p.sock")
	bound := time.Now().Add(-time.Minute)
	listenPrivate(t, name, bound)
	lease, err := CaptureSocket(name)
	if err != nil {
		t.Fatal(err)
	}
	later := bound.Add(time.Second)
	if err = os.Chtimes(name, later, later); err != nil {
		t.Fatal(err)
	}
	if err = ReleaseSocket(name, lease); err == nil {
		t.Fatal("a socket with another time was removed")
	}
	if _, err = os.Lstat(name); err != nil {
		t.Fatal("the socket with another time disappeared")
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
