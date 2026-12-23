package browser

import (
	"context"
	"encoding/json"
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
	"sync/atomic"
	"testing"
	"time"

	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/state"
	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/xclip"
)

// spoiledLetters always leaves the key map in an unknown state.
type spoiledLetters struct {
	clipboardHelper
	calls *atomic.Int32
}

func (s spoiledLetters) AddLetters(context.Context) error {
	s.calls.Add(1)
	return xclip.ErrKeysUnrestored
}

// Letters that spoil the key map every time must not stop a session that starts without them.
func TestRealStart_GoesOnWithoutLettersThatSpoilTheMap(t *testing.T) {
	requireBrowser(t)
	if !privateSession(t) {
		return
	}
	original := openClipboard
	var calls atomic.Int32
	openClipboard = func(ctx context.Context, d xclip.Display) (clipboardHelper, error) {
		real, err := original(ctx, d)
		if err != nil {
			return nil, err
		}
		return spoiledLetters{real, &calls}, nil
	}
	t.Cleanup(func() { openClipboard = original })
	c, id := setup(t)
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	h, err := Start(ctx, c, id)
	if err != nil {
		t.Fatal(err)
	}
	defer h.Stop()
	if calls.Load() != 1 {
		t.Fatalf("letters were tried %d times", calls.Load())
	}
}

// commonLetters are the promised letters. commonSymbols are the X symbols noVNC sends for those whose
// symbol isn't their code point. Both are written out here, apart from the product's own list.
const commonLetters = "éÉèÈêÊëËàÀáÁâÂäÄãÃåÅæÆçÇìÌíÍîÎïÏñÑòÒóÓôÔõÕöÖøØœŒùÙúÚûÛüÜß€’‘“”é£¿¡"

var commonSymbols = map[rune]uint32{
	'œ': 0x13bd, 'Œ': 0x13bc, '€': 0x20ac, '’': 0xad1, '‘': 0xad0, '“': 0xad2, '”': 0xad3, '́': 0x1000301,
	'\r': 0xff0d,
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

// lettersPage records what a page sees of each key, and plays a quiet tone whose controls it watches.
const lettersPage = `<!doctype html><title>fixture-letters</title>
<input id="text"><input id="password" type="password"><audio id="audio" controls loop></audio>
<script>
const rate = 8000, tone = new Uint8Array(44 + rate * 5), view = new DataView(tone.buffer);
[0x52494646, 0x57415645, 0x666d7420, 0x64617461].forEach((tag, i) => view.setUint32([0, 8, 12, 36][i], tag));
view.setUint32(4, tone.length - 8, true); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
view.setUint32(24, rate, true); view.setUint32(28, rate, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true);
view.setUint32(40, rate * 5, true);
for (let i = 44; i < tone.length; i++) tone[i] = 128 + 4 * Math.sin(i / 3);
const audio = document.getElementById('audio');
audio.src = URL.createObjectURL(new Blob([tone], { type: 'audio/wav' }));
const seen = [], actions = [];
for (const name of ['play', 'pause', 'stop', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward'])
  navigator.mediaSession.setActionHandler(name, () => actions.push(name));
addEventListener('keydown', e => seen.push({ key: e.key, code: e.code, keyCode: e.keyCode }), true);
const reactions = () => JSON.stringify({ actions, paused: audio.paused, volume: audio.volume, muted: audio.muted,
  rate: audio.playbackRate, width: innerWidth, url: location.href, history: history.length, fullscreen: !!document.fullscreenElement });
</script>`

// letterSession is a running session with the fixture page open and a client typing into it.
type letterSession struct {
	cdp     string
	origin  string
	tab     devtoolsPage
	typing  net.Conn
	display *xclip.Helper
	visited chan string
}

func startLetterSession(t *testing.T) letterSession {
	t.Helper()
	s := letterSession{visited: make(chan string, 16)}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" && r.URL.Path != "/favicon.ico" {
			s.visited <- r.URL.Path
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = io.WriteString(w, lettersPage)
	}))
	t.Cleanup(server.Close)
	s.origin = server.URL
	c, id := setup(t)
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	t.Cleanup(cancel)
	h, err := Start(ctx, c, id)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(h.Stop)
	s.cdp = h.CDPAddress
	record, err := state.Load(c.Home, id)
	if err != nil {
		t.Fatal(err)
	}
	s.display, err = xclip.Open(ctx, xclip.Display{Number: record.Display.Number, Authority: filepath.Join(c.Home, id, "Xauthority")})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = s.display.Close() })
	s.typing, err = net.Dial("tcp", vncAddress(t, h.Owned))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = s.typing.Close() })
	if err = authenticateVNC(s.typing, h.Password); err != nil {
		t.Fatal(err)
	}
	s.tab = openTab(t, s.cdp, s.origin+"/", "fixture-letters")
	return s
}

// focus empties a field and waits until an ordinary letter reaches it.
func (s letterSession) focus(t *testing.T, field string) {
	t.Helper()
	element := "document.getElementById('" + field + "')"
	await(t, func() bool {
		evaluate(t, s.tab, element+".value='';"+element+".focus()")
		typeText(t, s.typing, "a")
		time.Sleep(100 * time.Millisecond)
		return evaluate(t, s.tab, element+".value") == "a"
	}, "the "+field+" field takes no keys")
	evaluate(t, s.tab, element+".value='';seen.length=0")
}

func (s letterSession) keys(t *testing.T) xclip.KeyMap {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	keys, err := s.display.Keys(ctx)
	if err != nil {
		t.Fatal(err)
	}
	return keys
}

// A letter is lost by chance when x11vnc adds it to the key map at the moment it is typed. This test
// doesn't wait for that chance: it requires that typing leaves the map alone, so no letter can be
// lost that way. Without the letters in the map, x11vnc also runs out of keys and most never arrive.
func TestRealCommonLettersNeedNoNewKey(t *testing.T) {
	requireBrowser(t)
	if !privateSession(t) {
		return
	}
	s := startLetterSession(t)
	for _, field := range []string{"text", "password"} {
		s.focus(t, field)
		before := s.keys(t)
		typeText(t, s.typing, commonLetters)
		var got any
		if !poll(func() bool {
			got = evaluate(t, s.tab, "document.getElementById('"+field+"').value")
			return got == commonLetters
		}) {
			t.Errorf("%s field holds %q", field, got)
		}
		if !maps.EqualFunc(before, s.keys(t), slices.Equal) {
			t.Errorf("typing in the %s field changed the key map", field)
		}
	}
}

// characterKey reports whether a key code is unset or belongs to a key that types a character. The other
// codes stand for editing, function, browser and media keys.
func characterKey(code int) bool {
	return code == 0 || code >= 48 && code <= 90 || code >= 186 && code <= 192 || code >= 219 && code <= 226
}

// The letters sit on former media keys. Neither Chromium nor playing media may react to them. A page
// may see the name of an extra function key as code, but never the key code of a key with a function.
func TestRealCommonLettersTriggerNothing(t *testing.T) {
	requireBrowser(t)
	if !privateSession(t) {
		return
	}
	s := startLetterSession(t)
	s.focus(t, "text")
	evaluate(t, s.tab, "audio.play()")
	await(t, func() bool { return evaluate(t, s.tab, "audio.currentTime > 0.2 && !audio.paused") == true }, "the tone does not play")
	tabs, before := len(devtoolsPages(t, s.cdp)), evaluate(t, s.tab, "reactions()")

	typeText(t, s.typing, commonLetters)
	await(t, func() bool { return evaluate(t, s.tab, "document.getElementById('text').value") == commonLetters }, "the letters did not arrive")
	raw, _ := evaluate(t, s.tab, "JSON.stringify(seen)").(string)
	var seen []struct {
		Key, Code string
		KeyCode   int
	}
	if err := json.Unmarshal([]byte(raw), &seen); err != nil {
		t.Fatal(err)
	}
	checked := 0
	for _, press := range seen {
		if press.Key == "Shift" || press.Key == "e" {
			continue
		}
		checked++
		if !characterKey(press.KeyCode) || press.Code != "" && !slices.Contains([]string{"F13", "F14", "F15", "F16", "F17", "F18", "F21", "F22"}, press.Code) {
			t.Errorf("a page sees %q as code %q, keyCode %d", press.Key, press.Code, press.KeyCode)
		}
	}
	if want := len([]rune(commonLetters)) - 1; checked != want {
		t.Errorf("the page saw %d letters, want %d", checked, want)
	}
	t.Logf("the page saw %s", raw)

	// The same keys with the player's own controls focused.
	evaluate(t, s.tab, "audio.focus()")
	typeText(t, s.typing, commonLetters)
	time.Sleep(500 * time.Millisecond)
	if after := evaluate(t, s.tab, "reactions()"); after != before || len(devtoolsPages(t, s.cdp)) != tabs {
		t.Errorf("typing changed the page or the player from %v to %v, tabs from %d to %d", before, after, tabs, len(devtoolsPages(t, s.cdp)))
	}

	// In the address bar every letter must become part of the address.
	if err := sendKeys(s.typing, 0xffe3, 'l'); err != nil {
		t.Fatal(err)
	}
	time.Sleep(300 * time.Millisecond)
	typeText(t, s.typing, strings.TrimPrefix(s.origin, "http://")+"/"+commonLetters+"\r")
	select {
	case path := <-s.visited:
		if path != "/"+commonLetters {
			t.Errorf("the address bar opened %q", path)
		}
	case <-time.After(10 * time.Second):
		t.Error("the address bar opened nothing")
	}
	if now := len(devtoolsPages(t, s.cdp)); now != tabs {
		t.Errorf("typing in the address bar changed the tabs from %d to %d", tabs, now)
	}
}

func requireBrowser(t *testing.T) {
	t.Helper()
	if os.Getenv("REMOTE_GUI_BROWSER_E2E") != "1" {
		t.Skip("set REMOTE_GUI_BROWSER_E2E=1 with existing host GUI dependencies")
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
