package session

import (
	"net"
	"os"
	"path/filepath"
	"syscall"
	"testing"

	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/state"
)

// Xvfb listens on the abstract name first and then binds and listens on the
// file, so each earlier stage must not count as the ready file socket.
func TestOwnsUnixListenerNeedsTheListeningFileSocket(t *testing.T) {
	self, err := state.Inspect(os.Getpid())
	if err != nil {
		t.Fatal(err)
	}
	directory, err := os.MkdirTemp("/tmp", "rg-unix-")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := os.RemoveAll(directory); err != nil {
			t.Error(err)
		}
	})
	name := filepath.Join(directory, "X1")
	abstract, err := net.Listen("unix", "@"+name)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = abstract.Close() }()
	if OwnsUnixListener(name, self) {
		t.Error("an abstract listener counted as the file socket")
	}
	fd, err := syscall.Socket(syscall.AF_UNIX, syscall.SOCK_STREAM|syscall.SOCK_CLOEXEC, 0)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = syscall.Close(fd) }()
	if err = syscall.Bind(fd, &syscall.SockaddrUnix{Name: name}); err != nil {
		t.Fatal(err)
	}
	if OwnsUnixListener(name, self) {
		t.Error("a bound socket that does not listen counted as a listener")
	}
	if err = syscall.Listen(fd, 1); err != nil {
		t.Fatal(err)
	}
	if !OwnsUnixListener(name, self) {
		t.Error("the listening file socket was not found")
	}
}
