package xclip

import (
	"context"
	"errors"
	"io"
	"maps"
	"net"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"sync/atomic"
	"testing"
	"time"
)

// defaultMedia is a key map in which every media key has its default function. A second key carries
// each shared symbol, as in the X server's own map.
func defaultMedia() KeyMap {
	keys := KeyMap{38: {'a', 'A'}}
	spare := byte(100)
	for _, key := range mediaKeys {
		keys[key.code] = []uint32{key.symbol, 0, key.symbol}
		if key.shared {
			keys[spare] = []uint32{key.symbol}
			spare++
		}
	}
	return keys
}

func TestChooseKeys_LeavesKeysWithAnotherUseAlone(t *testing.T) {
	const f16 = 0xffcd
	for _, test := range []struct {
		name   string
		change func(KeyMap)
		kept   []byte
	}{
		{"default map", func(KeyMap) {}, nil},
		{"another function", func(k KeyMap) { k[156] = []uint32{f16} }, []byte{156}},
		{"a second function", func(k KeyMap) { k[156] = []uint32{0x1008ff41, f16} }, []byte{156}},
		{"an empty key x11vnc needs", func(k KeyMap) { k[156] = nil }, []byte{156}},
		{"the only key for a symbol the viewer sends", func(k KeyMap) {
			for code, symbols := range k {
				if code != 223 && slices.Contains(symbols, 0x1008ff19) {
					delete(k, code)
				}
			}
		}, []byte{223}},
	} {
		t.Run(test.name, func(t *testing.T) {
			keys := defaultMedia()
			test.change(keys)
			chosen := chooseKeys(keys)
			if len(chosen) != len(mediaKeys)-len(test.kept) {
				t.Fatalf("%d keys chosen", len(chosen))
			}
			for _, code := range test.kept {
				if _, ok := chosen[code]; ok {
					t.Fatalf("key %d was taken", code)
				}
			}
			letters := make(map[uint32]bool)
			for code, symbols := range chosen {
				if !slices.ContainsFunc(mediaKeys, func(k mediaKey) bool { return k.code == code }) {
					t.Fatalf("key %d is no media key", code)
				}
				letters[symbols[0]], letters[symbols[1]] = true, true
			}
			if len(letters) != 2*len(chosen) {
				t.Fatalf("%d letters on %d keys", len(letters), len(chosen))
			}
		})
	}
	if chosen := chooseKeys(KeyMap{38: {'a', 'A'}}); len(chosen) != 0 {
		t.Fatalf("a map without media keys gave %v", chosen)
	}
}

// brokenLink passes a helper's requests on to the real server and breaks at the tenth key change.
// It cuts the connection there, goes silent, or spoils that change so that the server refuses it.
type brokenLink struct {
	net.Listener
	breaking func() // runs before the link breaks
	changes  atomic.Int32
	spoil    bool
	silent   bool
	stayDown bool
}

func (l *brokenLink) serve(server string) {
	for first := true; ; first = false {
		client, err := l.Accept()
		if err != nil {
			return
		}
		upstream, err := net.Dial("unix", server)
		if err != nil || !first && l.stayDown {
			_ = client.Close()
			continue
		}
		go func() { _, _ = io.Copy(client, upstream); _ = client.Close() }()
		go func() { l.forward(client, upstream, first); _ = upstream.Close(); _ = client.Close() }()
	}
}

func (l *brokenLink) forward(client, upstream net.Conn, breaks bool) {
	setup := make([]byte, 12)
	if _, err := io.ReadFull(client, setup); err != nil {
		return
	}
	name, secret := int(le.Uint16(setup[6:])), int(le.Uint16(setup[8:]))
	packet := slices.Concat(setup, make([]byte, name+pad4(name)+secret+pad4(secret)))
	if _, err := io.ReadFull(client, packet[12:]); err != nil {
		return
	}
	for {
		if _, err := upstream.Write(packet); err != nil {
			return
		}
		header := make([]byte, 4)
		if _, err := io.ReadFull(client, header); err != nil {
			return
		}
		packet = slices.Concat(header, make([]byte, 4*int(le.Uint16(header[2:]))-4))
		if _, err := io.ReadFull(client, packet[4:]); err != nil {
			return
		}
		if breaks && packet[0] == opChangeKeyboardMapping && l.changes.Add(1) == 10 {
			l.breaking()
			switch {
			case l.spoil:
				packet[4] = 0 // no such keycode
			case l.silent:
				_, _ = io.Copy(io.Discard, client)
				return
			default:
				return
			}
		}
	}
}

func link(t *testing.T, d Display, l *brokenLink) Display {
	t.Helper()
	listener, err := net.Listen("unix", filepath.Join(t.TempDir(), "x"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = listener.Close() })
	l.Listener = listener
	go l.serve("/tmp/.X11-unix/X" + strconv.Itoa(d.Number))
	d.Socket = listener.Addr().String()
	return d
}

func keys(t *testing.T, h *Helper) KeyMap {
	t.Helper()
	k, err := h.Keys(bounded(t))
	if err != nil {
		t.Fatal(err)
	}
	return k
}

// The real server must accept every letter without changing any other key.
func TestAddLetters_ChangesOnlyTheMediaKeys(t *testing.T) {
	h := open(t, scratchDisplay(t))
	before := keys(t, h)
	if err := h.AddLetters(bounded(t)); err != nil {
		t.Fatal(err)
	}
	after := keys(t, h)
	for code, symbols := range before {
		if !slices.ContainsFunc(mediaKeys, func(k mediaKey) bool { return k.code == code }) && !slices.Equal(after[code], symbols) {
			t.Errorf("key %d changed from %x to %x", code, symbols, after[code])
		}
	}
	for _, pair := range letterPairs {
		if !slices.ContainsFunc(slices.Collect(maps.Values(after)), func(s []uint32) bool {
			return len(s) > 1 && s[0] == symbol(pair[0]) && s[1] == symbol(pair[1])
		}) {
			t.Errorf("no key has %q and %q", pair[0], pair[1])
		}
	}
}

func TestAddLetters_KeepsATakenKeyOnTheRealServer(t *testing.T) {
	h := open(t, scratchDisplay(t))
	if err := h.setKeys(bounded(t), KeyMap{156: {0xffcd, 0xffcd}}); err != nil {
		t.Fatal(err)
	}
	taken := keys(t, h)[156]
	if err := h.AddLetters(bounded(t)); err != nil {
		t.Fatal(err)
	}
	after := keys(t, h)
	if !slices.Equal(after[156], taken) {
		t.Fatalf("the taken key changed from %x to %x", taken, after[156])
	}
	if !slices.Contains(after[155], symbol(letterPairs[1][0])) {
		t.Fatalf("a free key got %x instead of a letter", after[155])
	}
}

func TestAddLetters_RestoresAPartlyWrittenMap(t *testing.T) {
	for _, test := range []struct {
		name string
		link *brokenLink
		want error
	}{
		{"connection cut", &brokenLink{}, ErrLettersUnavailable},
		{"change refused", &brokenLink{spoil: true}, ErrLettersUnavailable},
		{"connection stuck", &brokenLink{silent: true}, ErrLettersUnavailable},
		{"server gone", &brokenLink{stayDown: true}, ErrKeysUnrestored},
	} {
		t.Run(test.name, func(t *testing.T) {
			d := scratchDisplay(t)
			// A second client keeps the server from resetting its map when the first one is cut off.
			witness := open(t, d)
			before := keys(t, witness)
			var partly atomic.Bool
			test.link.breaking = func() {
				for deadline := time.Now().Add(2 * time.Second); time.Now().Before(deadline) && !partly.Load(); {
					now, err := witness.Keys(context.Background())
					partly.Store(err == nil && !maps.EqualFunc(now, before, slices.Equal))
				}
			}
			h := open(t, link(t, d, test.link))
			if err := h.AddLetters(bounded(t)); !errors.Is(err, test.want) {
				t.Fatalf("got %v, want %v", err, test.want)
			}
			if !partly.Load() {
				t.Fatal("the link broke before any key was written")
			}
			unchanged := maps.EqualFunc(keys(t, witness), before, slices.Equal)
			if unchanged != errors.Is(test.want, ErrLettersUnavailable) {
				t.Fatalf("original map in place: %v", unchanged)
			}
		})
	}
}

// Another client can change a key between the write and the restore. The map is then not the original.
func TestAddLetters_ReportsAnotherChangedKey(t *testing.T) {
	d := scratchDisplay(t)
	other := open(t, d)
	broken := &brokenLink{spoil: true, breaking: func() {
		_ = other.setKeys(context.Background(), KeyMap{38: {'b', 'B'}})
	}}
	if err := open(t, link(t, d, broken)).AddLetters(bounded(t)); !errors.Is(err, ErrKeysUnrestored) {
		t.Fatal(err)
	}
}

func TestAddLetters_CanceledStartWritesNothing(t *testing.T) {
	d := scratchDisplay(t)
	counting := &brokenLink{breaking: func() {}}
	h := open(t, link(t, d, counting))
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	for range 50 {
		if err := h.AddLetters(ctx); !errors.Is(err, ErrLettersUnavailable) {
			t.Fatal(err)
		}
		if err := h.setKeys(ctx, KeyMap{156: {'x'}}); !errors.Is(err, ErrTimeout) {
			t.Fatal(err)
		}
	}
	if counting.changes.Load() != 0 {
		t.Fatalf("%d keys written", counting.changes.Load())
	}
}

// The viewer's own tables decide which symbol each letter has and which media keys a person can send.
func TestLetterTables_MatchTheInstalledViewer(t *testing.T) {
	if os.Getenv("REMOTE_GUI_BROWSER_E2E") != "1" {
		t.Skip("set REMOTE_GUI_BROWSER_E2E=1 with existing noVNC assets")
	}
	assets := os.Getenv("REMOTE_GUI_NOVNC")
	if assets == "" {
		assets = "/usr/share/novnc"
	}
	table := func(name, pattern string, atLeast int) [][]string {
		text, err := os.ReadFile(filepath.Join(assets, "core/input", name))
		if err != nil {
			t.Fatal(err)
		}
		rows := regexp.MustCompile(pattern).FindAllStringSubmatch(string(text), -1)
		if len(rows) < atLeast {
			t.Fatalf("%s has another format: %d rows", name, len(rows))
		}
		return rows
	}
	number := func(text string) uint32 {
		n, err := strconv.ParseUint(text, 0, 32)
		if err != nil {
			t.Fatal(err)
		}
		return uint32(n)
	}

	named := make(map[rune]uint32)
	for _, row := range table("keysymdef.js", `(?m)^\s+(0x[0-9a-f]+): (0x[0-9a-f]+),`, 500) {
		named[rune(number(row[1]))] = number(row[2])
	}
	for _, pair := range letterPairs {
		for _, letter := range pair {
			want, ok := named[letter]
			if !ok {
				want = uint32(letter)
				if letter > 0xff {
					want |= 0x01000000
				}
			}
			if symbol(letter) != want {
				t.Errorf("%q is %#x here and %#x in the viewer", letter, symbol(letter), want)
			}
		}
	}

	symbols := make(map[string]uint32)
	for _, row := range table("keysym.js", `(?m)^\s+(\w+):\s+(0x[0-9a-fA-F]+),`, 200) {
		symbols[row[1]] = number(row[2])
	}
	sent := make(map[uint32]bool)
	for _, row := range table("domkeytable.js", `KeyTable\.(\w+)`, 100) {
		sent[symbols[row[1]]] = true
	}
	for _, key := range mediaKeys {
		if sent[key.symbol] != key.shared {
			t.Errorf("key %d: the viewer sends %#x: %v, marked shared: %v", key.code, key.symbol, sent[key.symbol], key.shared)
		}
	}
}
