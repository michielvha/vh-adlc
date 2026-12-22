package session

import (
	"bufio"
	"context"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"testing"
	"time"

	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/state"
)

func TestTailnetSessionPinsOwnerAndPrivateBackend(t *testing.T) {
	home := root(t)
	_ = fakeTailnet(t, home)
	app := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { _, _ = io.WriteString(w, "owner-app") }))
	defer app.Close()
	c := options(t, home, app.URL, "1m")
	c.Transport = "tailscale"
	v, err := Start(c)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _, _ = Stop(home, v.ID) }()
	r, err := state.Load(home, v.ID)
	if err != nil {
		t.Fatal(err)
	}
	if v.AuthMode != "tailscale-identity" || v.OwnerLogin != "owner@example.test" || r.ProxyNetwork != "unix" || r.ProxySocket == nil || !r.ServePeer.Alive() {
		t.Fatal("owner/daemon/private listener not pinned")
	}
	info, err := os.Lstat(r.ProxyAddress)
	if err != nil || info.Mode()&os.ModeSocket == 0 || info.Mode().Perm() != 0o600 {
		t.Fatal("private backend socket missing")
	}
	access, err := Access(home, v.ID, true)
	if err != nil || access.AccessCode != "" || access.EnrollmentExpires != nil || access.AuthMode != "tailscale-identity" {
		t.Fatal("identity access issued enrollment material")
	}
	pool, err := x509.SystemCertPool()
	if err != nil {
		t.Fatal(err)
	}
	transport := &http.Transport{TLSClientConfig: &tls.Config{RootCAs: pool, MinVersion: tls.VersionTLS12}}
	defer transport.CloseIdleConnections()
	client := &http.Client{Transport: transport}
	response, err := client.Get(v.URL)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = response.Body.Close() }()
	body, _ := io.ReadAll(response.Body)
	if response.StatusCode != 200 || string(body) != "owner-app" || response.Header.Get("WWW-Authenticate") != "" {
		t.Fatal("owner could not open app directly")
	}
}

func TestChangedPrivateSocketPathIsPreserved(t *testing.T) {
	home := root(t)
	_ = fakeTailnet(t, home)
	app := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { _, _ = io.WriteString(w, "keep-app") }))
	defer app.Close()
	c := options(t, home, app.URL, "1m")
	c.Transport = "tailscale"
	v, err := Start(c)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _, _ = Stop(home, v.ID) }()
	record, err := state.Load(home, v.ID)
	if err != nil {
		t.Fatal(err)
	}
	if err = os.Remove(record.ProxyAddress); err != nil {
		t.Fatal(err)
	}
	foreign, err := net.ListenUnix("unix", &net.UnixAddr{Name: record.ProxyAddress, Net: "unix"})
	if err != nil {
		t.Fatal(err)
	}
	foreign.SetUnlinkOnClose(false)
	defer func() {
		_ = foreign.Close()
		_ = os.Remove(record.ProxyAddress)
		_, _ = Cleanup(context.Background(), home)
	}()
	if err = os.Chmod(record.ProxyAddress, 0o600); err != nil {
		t.Fatal(err)
	}
	if _, err = Stop(home, v.ID); err != nil {
		t.Fatal(err)
	}
	end := waitEnd(t, home, v.ID)
	if end.State != "cleanup-pending" {
		t.Fatal("changed private socket ownership was reported cleaned")
	}
	if _, err = os.Lstat(record.ProxyAddress); err != nil {
		t.Fatal("foreign Unix socket was deleted")
	}
	response, err := app.Client().Get(app.URL)
	if err != nil {
		t.Fatal("upstream app was stopped")
	}
	_ = response.Body.Close()
}

// A cleanup-pending guard retries until its record says it is done. Once the
// record is gone, or names another guard, nothing is left that the guard can
// prove is its own, so it exits without recreating the private state root.
func TestCleanupPendingGuardExitsWithoutItsRecord(t *testing.T) {
	for _, change := range []string{"removed", "replaced"} {
		t.Run(change, func(t *testing.T) {
			home := root(t)
			_ = fakeTailnet(t, home)
			app := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { _, _ = io.WriteString(w, "keep-app") }))
			defer app.Close()
			c := options(t, home, app.URL, "1m")
			c.Transport = "tailscale"
			v, err := Start(c)
			if err != nil {
				t.Fatal(err)
			}
			record, err := state.Load(home, v.ID)
			if err != nil {
				t.Fatal(err)
			}
			if err = os.Remove(record.ProxyAddress); err != nil {
				t.Fatal(err)
			}
			foreign, err := net.ListenUnix("unix", &net.UnixAddr{Name: record.ProxyAddress, Net: "unix"})
			if err != nil {
				t.Fatal(err)
			}
			foreign.SetUnlinkOnClose(false)
			defer func() { _ = foreign.Close() }()
			if _, err = Stop(home, v.ID); err != nil {
				t.Fatal(err)
			}
			if end := waitEnd(t, home, v.ID); end.State != "cleanup-pending" || !state.Alive(record.Guard) {
				t.Fatal("session did not stay cleanup-pending under its guard")
			}
			if change == "removed" {
				err = os.RemoveAll(home)
			} else {
				self, e := state.Inspect(os.Getpid())
				if e != nil {
					t.Fatal(e)
				}
				err = state.Update(context.Background(), home, v.ID, func(r *state.Record) { r.Guard = self })
			}
			if err != nil {
				t.Fatal(err)
			}
			deadline := time.Now().Add(5 * time.Second)
			for state.Alive(record.Guard) && time.Now().Before(deadline) {
				time.Sleep(25 * time.Millisecond)
			}
			if state.Alive(record.Guard) {
				t.Fatalf("cleanup-pending guard kept running after its record was %s", change)
			}
			if _, err = os.Lstat(home); change == "removed" && !os.IsNotExist(err) {
				t.Fatal("guard recreated the removed state root")
			}
			// The replaced record names this test process; nothing may stop it.
			_ = os.RemoveAll(filepath.Join(home, v.ID))
			response, err := app.Client().Get(app.URL)
			if err != nil {
				t.Fatal("upstream app was stopped")
			}
			_ = response.Body.Close()
		})
	}
}

func TestDaemonProcessFixture(t *testing.T) {
	home := os.Getenv("REMOTE_GUI_TEST_DAEMON_HOME")
	if home == "" {
		return
	}
	_ = fakeTailnet(t, home)
	dials, err := net.ListenUnix("unix", &net.UnixAddr{Name: filepath.Join(filepath.Dir(home), "dial.sock"), Net: "unix"})
	if err != nil {
		t.Fatal(err)
	}
	go passDialedConnections(dials)
	if err := os.WriteFile(filepath.Join(filepath.Dir(home), "daemon-ready"), []byte("ready"), 0o600); err != nil {
		t.Fatal(err)
	}
	select {}
}

// passDialedConnections dials the Unix socket each caller names and passes the
// connection back. The kernel keeps reporting this process as the connection's
// peer, so a caller can hold access granted to the daemon after it is killed.
func passDialedConnections(listener *net.UnixListener) {
	pass := func(caller *net.UnixConn) error {
		defer func() { _ = caller.Close() }()
		name := make([]byte, 256)
		n, err := caller.Read(name)
		if err != nil {
			return err
		}
		dialed, err := net.DialUnix("unix", nil, &net.UnixAddr{Name: string(name[:n]), Net: "unix"})
		if err != nil {
			return err
		}
		defer func() { _ = dialed.Close() }()
		file, err := dialed.File()
		if err != nil {
			return err
		}
		defer func() { _ = file.Close() }()
		_, _, err = caller.WriteMsgUnix([]byte{0}, syscall.UnixRights(int(file.Fd())), nil)
		return err
	}
	for {
		caller, err := listener.AcceptUnix()
		if err != nil {
			return
		}
		// A caller whose dial failed reads EOF instead of a connection.
		_ = pass(caller)
	}
}

// dialAsDaemon returns a connection to the Unix socket name that the fixture
// daemon listening on dials opened.
func dialAsDaemon(t *testing.T, dials, name string) net.Conn {
	t.Helper()
	daemon, err := net.DialUnix("unix", nil, &net.UnixAddr{Name: dials, Net: "unix"})
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = daemon.Close() }()
	if err = daemon.SetDeadline(time.Now().Add(5 * time.Second)); err != nil {
		t.Fatal(err)
	}
	if _, err = io.WriteString(daemon, name); err != nil {
		t.Fatal(err)
	}
	rights := make([]byte, syscall.CmsgSpace(4))
	_, n, _, _, err := daemon.ReadMsgUnix(make([]byte, 1), rights)
	if err != nil {
		t.Fatal(err)
	}
	messages, err := syscall.ParseSocketControlMessage(rights[:n])
	if err != nil || len(messages) != 1 {
		t.Fatalf("the fixture daemon passed no connection: %v", err)
	}
	passed, err := syscall.ParseUnixRights(&messages[0])
	if err != nil || len(passed) != 1 {
		t.Fatalf("the fixture daemon passed no connection: %v", err)
	}
	file := os.NewFile(uintptr(passed[0]), "daemon-connection")
	defer func() { _ = file.Close() }()
	conn, err := net.FileConn(file)
	if err != nil {
		t.Fatal(err)
	}
	return conn
}

// The owner's access is a response that keeps streaming over a connection the
// pinned daemon opened. Losing that daemon must end the response, and the same
// request with the same owner identity must be refused from any other process.
func TestDaemonReplacementRevokesTheSession(t *testing.T) {
	home := root(t)
	parent := filepath.Dir(home)
	executable, err := os.Executable()
	if err != nil {
		t.Fatal(err)
	}
	startDaemon := func() (*exec.Cmd, state.Identity) {
		t.Helper()
		_ = os.Remove(filepath.Join(parent, "daemon-ready"))
		_ = os.Remove(filepath.Join(parent, "localapi.sock"))
		_ = os.Remove(filepath.Join(parent, "dial.sock"))
		child := exec.Command(executable, "-test.run=^TestDaemonProcessFixture$")
		child.Env = append(os.Environ(), "REMOTE_GUI_TEST_DAEMON_HOME="+home)
		if e := child.Start(); e != nil {
			t.Fatal(e)
		}
		identity, e := state.Inspect(child.Process.Pid)
		if e != nil {
			t.Fatal(e)
		}
		t.Cleanup(func() { _ = state.Signal(identity, syscall.SIGKILL); _ = child.Wait() })
		// Setup only: a re-executed race binary can take seconds to start on a loaded host.
		deadline := time.Now().Add(20 * time.Second)
		for time.Now().Before(deadline) {
			if _, e = os.Stat(filepath.Join(parent, "daemon-ready")); e == nil {
				return child, identity
			}
			time.Sleep(10 * time.Millisecond)
		}
		t.Fatal("private fixture daemon did not start")
		return nil, state.Identity{}
	}
	_, old := startDaemon()
	t.Setenv("REMOTE_GUI_TAILSCALE_SOCKET", filepath.Join(parent, "localapi.sock"))
	t.Setenv("SSL_CERT_FILE", filepath.Join(parent, "authority.pem"))
	resume := make(chan struct{})
	app := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/stream" {
			_, _ = io.WriteString(w, "preserve-app")
			return
		}
		_, _ = io.WriteString(w, "before\n")
		_ = http.NewResponseController(w).Flush()
		select {
		case <-resume:
			_, _ = io.WriteString(w, "after\n")
		case <-r.Context().Done():
		}
	}))
	defer app.Close()
	c := options(t, home, app.URL, "1m")
	c.Transport = "tailscale"
	v, err := Start(c)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _, _ = Stop(home, v.ID) }()
	record, err := state.Load(home, v.ID)
	if err != nil || record.ServePeer.PID != old.PID {
		t.Fatal("daemon process was not pinned")
	}
	origin, err := url.Parse(v.URL)
	if err != nil {
		t.Fatal(err)
	}
	ownerRequest := func(ctx context.Context) *http.Request {
		t.Helper()
		request, e := http.NewRequestWithContext(ctx, http.MethodGet, "http://localhost/stream", nil)
		if e != nil {
			t.Fatal(e)
		}
		request.Header.Set("X-Forwarded-Host", origin.Host)
		request.Header.Set("X-Forwarded-Proto", "https")
		request.Header.Set("Tailscale-User-Login", "owner@example.test")
		return request
	}
	held := dialAsDaemon(t, filepath.Join(parent, "dial.sock"), record.ProxyAddress)
	defer func() { _ = held.Close() }()
	if err = held.SetDeadline(time.Now().Add(15 * time.Second)); err != nil {
		t.Fatal(err)
	}
	if err = ownerRequest(context.Background()).Write(held); err != nil {
		t.Fatal(err)
	}
	granted, err := http.ReadResponse(bufio.NewReader(held), nil)
	if err != nil {
		t.Fatal(err)
	}
	stream := bufio.NewReader(granted.Body)
	if line, e := stream.ReadString('\n'); granted.StatusCode != http.StatusOK || line != "before\n" {
		t.Fatalf("the owner had no access through the pinned daemon: %d %q %v", granted.StatusCode, line, e)
	}
	// The supervisor revokes access, then asks the LocalAPI to remove the forward.
	// Leaving that call unanswered keeps the supervisor in its teardown, so access
	// it failed to revoke is still usable here instead of ending with the process.
	localAPI := filepath.Join(parent, "localapi.sock")
	if err = os.Remove(localAPI); err != nil {
		t.Fatal(err)
	}
	removals, err := net.ListenUnix("unix", &net.UnixAddr{Name: localAPI, Net: "unix"})
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = removals.Close() }()
	if err = removals.SetDeadline(time.Now().Add(15 * time.Second)); err != nil {
		t.Fatal(err)
	}
	if err = state.Signal(old, syscall.SIGKILL); err != nil {
		t.Fatal(err)
	}
	removal, err := removals.Accept()
	if err != nil {
		t.Fatalf("the supervisor did not start removing the forward: %v", err)
	}
	defer func() { _ = removal.Close() }()
	close(resume)
	if data, e := stream.ReadString('\n'); e == nil || data != "" {
		t.Fatalf("replaced daemon retained application access: the held response continued with %q", data)
	} else if errors.Is(e, os.ErrDeadlineExceeded) {
		t.Fatal("the held response was not ended")
	}
	transport := &http.Transport{DialContext: func(ctx context.Context, _, _ string) (net.Conn, error) {
		return (&net.Dialer{}).DialContext(ctx, "unix", record.ProxyAddress)
	}}
	defer transport.CloseIdleConnections()
	client := &http.Client{Transport: transport, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	repeated, cancelRepeated := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancelRepeated()
	refused, err := client.Do(ownerRequest(repeated))
	if err != nil {
		t.Fatal(err)
	}
	_ = refused.Body.Close()
	if refused.StatusCode != http.StatusForbidden && refused.StatusCode != http.StatusGone {
		t.Fatalf("the supervisor answered the owner's request from another process with %d instead of a denial", refused.StatusCode)
	}
	_ = removals.Close()
	_ = removal.Close()
	end := waitEnd(t, home, v.ID)
	if end.State != "cleanup-pending" {
		t.Fatal("lost daemon scope was reported cleaned")
	}
	// The supervisor records cleanup-pending and then closes its server, so it
	// can still deny a request with 403 or drop the connection it accepted.
	// After that a request waits in the reserved listener's backlog until the
	// guard is scheduled and denies it with 410. Any other answer fails at once;
	// the bound only keeps a hang from stalling the test.
	asked := time.Now()
	bound, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	for denied := false; !denied; {
		response, e := client.Do(ownerRequest(bound))
		switch {
		case e == nil:
			body, _ := io.ReadAll(response.Body)
			_ = response.Body.Close()
			t.Logf("the proxy listener answered %d %v after the first request", response.StatusCode, time.Since(asked))
			if response.StatusCode == http.StatusOK {
				t.Fatal("replaced daemon retained application access")
			}
			if response.StatusCode != http.StatusForbidden && response.StatusCode != http.StatusGone {
				t.Fatalf("the proxy listener answered %d instead of a denial", response.StatusCode)
			}
			denied = response.StatusCode == http.StatusGone
			if denied && !strings.Contains(string(body), "session cleanup pending") {
				t.Fatalf("the denial did not come from the guard: %q", body)
			}
		case errors.Is(e, syscall.ECONNRESET), errors.Is(e, io.EOF):
			t.Logf("the closing supervisor dropped a request after %v: %v", time.Since(asked), e)
		default:
			t.Fatal(e)
		}
		if !denied {
			select {
			case <-bound.Done():
				t.Fatal("the guard never answered with its denial")
			case <-time.After(10 * time.Millisecond):
			}
		}
	}
	_, replacement := startDaemon()
	if replacement.PID == old.PID {
		t.Fatal("fixture did not replace its process")
	}
	if _, err = Cleanup(context.Background(), home); err != nil {
		t.Fatal(err)
	}
	// Cleanup only wakes the cleanup-pending guard; its retry, which a loaded
	// host can take seconds to schedule and run, does the reconciling.
	deadline := time.Now().Add(20 * time.Second)
	for time.Now().Before(deadline) {
		record, err = state.Load(home, v.ID)
		if err == nil && record.Forward == nil && record.State == "failed" {
			break
		}
		time.Sleep(25 * time.Millisecond)
	}
	if record.Forward != nil || record.Diagnostic != "tailscale-daemon-identity-changed" {
		t.Fatalf("daemon replacement did not reconcile accurately: state %q, diagnostic %q, forward kept %v", record.State, record.Diagnostic, record.Forward != nil)
	}
	response, err := app.Client().Get(app.URL)
	if err != nil {
		t.Fatal("daemon cleanup stopped upstream")
	}
	_ = response.Body.Close()
}
