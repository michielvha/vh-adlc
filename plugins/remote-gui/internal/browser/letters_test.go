package browser

import (
	"context"
	"io"
	"maps"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session"
	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/state"
	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/xclip"
)

// A start goes on without the letters and says so in status. Only a key map in an unknown state fails it.
func TestAddLetters_FailureLeavesAUsableSession(t *testing.T) {
	for _, test := range []struct {
		name       string
		problem    error
		diagnostic string
		fails      bool
	}{
		{"placed", nil, "", false},
		{"some keys taken", xclip.ErrLettersReduced, "typing-letters-reduced", false},
		{"original map back", xclip.ErrLettersUnavailable, "typing-letters-unavailable", false},
		{"unknown map", xclip.ErrKeysUnrestored, "", true},
	} {
		t.Run(test.name, func(t *testing.T) {
			c, id := setup(t)
			r := &runtime{home: c.Home, id: id, clip: &clipboardDouble{letters: test.problem}}
			if err := r.addLetters(context.Background()); (err != nil) != test.fails {
				t.Fatalf("start result: %v", err)
			}
			status, err := session.Read(c.Home, id)
			if err != nil {
				t.Fatal(err)
			}
			if status.TypingDiagnostic != test.diagnostic || status.Diagnostic != "" {
				t.Fatalf("status reports %q and %q", status.TypingDiagnostic, status.Diagnostic)
			}
		})
	}
}

// commonLetters are the promised letters. commonSymbols are the X symbols noVNC sends for those whose
// symbol isn't their code point. Both are written out here, apart from the product's own list.
const commonLetters = "éÉèÈêÊëËàÀáÁâÂäÄãÃåÅæÆçÇìÌíÍîÎïÏñÑòÒóÓôÔõÕöÖøØœŒùÙúÚûÛüÜß€’‘“”é£¿¡«»"

var commonSymbols = map[rune]uint32{
	'œ': 0x13bd, 'Œ': 0x13bc, '€': 0x20ac, '’': 0xad1, '‘': 0xad0, '“': 0xad2, '”': 0xad3, '́': 0x1000301,
}

// typeText sends each character as the viewer does: one press and one release.
func typeText(t *testing.T, conn net.Conn, text string) {
	t.Helper()
	for _, letter := range text {
		key, named := commonSymbols[letter]
		if !named {
			key = uint32(letter)
		}
		if err := sendKeys(conn, key); err != nil {
			t.Fatal(err)
		}
	}
}

// A letter is lost by chance when x11vnc adds it to the key map at the moment it is typed. This test
// doesn't wait for that chance: it requires that typing leaves the map alone, so no letter can be
// lost that way. Without the letters in the map, x11vnc also runs out of keys and most never arrive.
func TestRealCommonLettersNeedNoNewKey(t *testing.T) {
	if os.Getenv("REMOTE_GUI_BROWSER_E2E") != "1" {
		t.Skip("set REMOTE_GUI_BROWSER_E2E=1 with existing host GUI dependencies")
	}
	// Stop drains helpers only inside a private session, as in production.
	if !privateSession(t) {
		return
	}
	page := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = io.WriteString(w, `<!doctype html><title>fixture-letters</title><input id="text"><input id="password" type="password">`)
	}))
	t.Cleanup(page.Close)
	c, id := setup(t)
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()
	h, err := Start(ctx, c, id)
	if err != nil {
		t.Fatal(err)
	}
	defer h.Stop()
	record, err := state.Load(c.Home, id)
	if err != nil {
		t.Fatal(err)
	}
	if record.TypingDiagnostic != "" {
		t.Errorf("typing diagnostic: %s", record.TypingDiagnostic)
	}
	display, err := xclip.Open(ctx, xclip.Display{Number: record.Display.Number, Authority: filepath.Join(c.Home, id, "Xauthority")})
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = display.Close() }()
	conn, err := net.Dial("tcp", vncAddress(t, h.Owned))
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = conn.Close() }()
	if err = authenticateVNC(conn, h.Password); err != nil {
		t.Fatal(err)
	}
	tab := openTab(t, h.CDPAddress, page.URL+"/", "fixture-letters")
	for _, field := range []string{"text", "password"} {
		element := "document.getElementById('" + field + "')"
		// An ordinary letter shows that the browser window has the keyboard before the test relies on it.
		await(t, func() bool {
			evaluate(t, tab, element+".value='';"+element+".focus()")
			typeText(t, conn, "a")
			time.Sleep(100 * time.Millisecond)
			return evaluate(t, tab, element+".value") == "a"
		}, "the "+field+" field takes no keys")
		evaluate(t, tab, element+".value=''")
		before, err := display.Keys(ctx)
		if err != nil {
			t.Fatal(err)
		}
		typeText(t, conn, commonLetters)
		var got any
		arrived := poll(func() bool {
			got = evaluate(t, tab, element+".value")
			return got == commonLetters
		})
		after, err := display.Keys(ctx)
		if err != nil {
			t.Fatal(err)
		}
		if !arrived {
			t.Errorf("%s field holds %q", field, got)
		}
		if !maps.EqualFunc(before, after, slices.Equal) {
			t.Errorf("typing in the %s field changed the key map", field)
		}
	}
}

// vncAddress reads the port of the session's own x11vnc from its command line.
func vncAddress(t *testing.T, owned []state.Process) string {
	t.Helper()
	for _, process := range owned {
		if process.Role != "vnc" {
			continue
		}
		cmdline, err := os.ReadFile("/proc/" + strconv.Itoa(process.Identity.PID) + "/cmdline")
		if err != nil {
			t.Fatal(err)
		}
		args := strings.Split(string(cmdline), "\x00")
		if i := slices.Index(args, "-rfbport"); i >= 0 && i+1 < len(args) {
			return "127.0.0.1:" + args[i+1]
		}
	}
	t.Fatal("no x11vnc port found")
	return ""
}

func poll(done func() bool) bool {
	for deadline := time.Now().Add(10 * time.Second); time.Now().Before(deadline); time.Sleep(50 * time.Millisecond) {
		if done() {
			return true
		}
	}
	return false
}

func await(t *testing.T, done func() bool, failure string) {
	t.Helper()
	if !poll(done) {
		t.Fatal(failure)
	}
}
