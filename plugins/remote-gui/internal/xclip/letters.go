package xclip

import (
	"context"
	"errors"
	"maps"
	"slices"
	"time"
)

const (
	opChangeKeyboardMapping = 100
	opGetKeyboardMapping    = 101

	firstKeycode = 8
	keycodeCount = 248

	// Placing the letters must not hold up a start for long, so it and a restore each get this time.
	lettersTimeout = 2 * time.Second
)

var (
	// ErrLettersUnavailable means that no letter was placed and the key map is the original one.
	ErrLettersUnavailable = errors.New("typing-letters-unavailable")
	// ErrKeysUnrestored means that the key map is in an unknown state.
	ErrKeysUnrestored = errors.New("typing-keys-unrestored")
)

// KeyMap holds the symbols of each keycode, without trailing empty ones.
type KeyMap map[byte][]uint32

// mediaKey is a key of the X server's default map that nothing uses. Chromium gives it no function once
// it holds letters: it looks at the symbol first, which is then a letter, and has no entry for the
// keycode itself in DefaultKeyboardCodeFromHardwareKeycode (checked in 159.0.8154.112). The viewer never
// sends the symbol for a person's own keyboard, except a shared one, which another key must carry too.
type mediaKey struct {
	code   byte
	symbol uint32
	shared bool
}

var mediaKeys = []mediaKey{
	{147, 0x1008ff65, false}, // XF86MenuKB
	{155, 0x1008ff8a, false}, // XF86Xfer
	{156, 0x1008ff41, false}, // XF86Launch1
	{157, 0x1008ff42, false}, // XF86Launch2
	{159, 0x1008ff5a, false}, // XF86DOS
	{161, 0x1008ff74, false}, // XF86RotateWindows
	{162, 0x1008ff7f, false}, // XF86TaskPane
	{185, 0x1008ff78, false}, // XF86ScrollUp
	{186, 0x1008ff79, false}, // XF86ScrollDown
	{210, 0x1008ff43, false}, // XF86Launch3
	{211, 0x1008ff44, false}, // XF86Launch4
	{213, 0x1008ffa7, false}, // XF86Suspend
	{221, 0x1008ffb6, false}, // XF86AudioPreset
	{224, 0x1008ff8e, false}, // XF86Messenger
	{226, 0x1008ff5f, false}, // XF86Go
	{227, 0x1008ff3c, false}, // XF86Finance
	{228, 0x1008ff5e, false}, // XF86Game
	{229, 0x1008ff36, false}, // XF86Shop
	{236, 0x1008ff04, false}, // XF86KbdLightOnOff
	{237, 0x1008ff06, false}, // XF86KbdBrightnessDown
	{238, 0x1008ff05, false}, // XF86KbdBrightnessUp
	{191, 0x1008ff81, false}, // XF86Tools
	{192, 0x1008ff45, false}, // XF86Launch5
	{193, 0x1008ff46, false}, // XF86Launch6
	{194, 0x1008ff47, false}, // XF86Launch7
	{195, 0x1008ff48, false}, // XF86Launch8
	{196, 0x1008ff49, false}, // XF86Launch9
	{199, 0x1008ffa9, false}, // XF86TouchpadToggle
	{200, 0x1008ffb0, false}, // XF86TouchpadOn
	{170, 0x1008ff2c, true},  // XF86Eject
	{208, 0x1008ff14, true},  // XF86AudioPlay
	{214, 0x1008ff56, true},  // XF86Close
	{223, 0x1008ff19, true},  // XF86Mail
}

// letterPairs share a key, the second with Shift. The last pairs are the first to go without a key.
var letterPairs = [][2]rune{
	{'é', 'É'},
	{'è', 'È'},
	{'ê', 'Ê'},
	{'ë', 'Ë'},
	{'à', 'À'},
	{'á', 'Á'},
	{'â', 'Â'},
	{'ä', 'Ä'},
	{'ã', 'Ã'},
	{'å', 'Å'},
	{'æ', 'Æ'},
	{'ç', 'Ç'},
	{'ì', 'Ì'},
	{'í', 'Í'},
	{'î', 'Î'},
	{'ï', 'Ï'},
	{'ñ', 'Ñ'},
	{'ò', 'Ò'},
	{'ó', 'Ó'},
	{'ô', 'Ô'},
	{'õ', 'Õ'},
	{'ö', 'Ö'},
	{'ø', 'Ø'},
	{'œ', 'Œ'},
	{'ù', 'Ù'},
	{'ú', 'Ú'},
	{'û', 'Û'},
	{'ü', 'Ü'},
	{'ß', '€'},
	{'’', '‘'},
	{'“', '”'},
	{'́', '£'},
	{'¿', '¡'},
}

// namedSymbols are the symbols the viewer sends for characters whose X symbol isn't their code point.
var namedSymbols = map[rune]uint32{
	'œ': 0x13bd, 'Œ': 0x13bc, '€': 0x20ac, '’': 0xad1, '‘': 0xad0, '“': 0xad2, '”': 0xad3,
}

func symbol(letter rune) uint32 {
	if named, ok := namedSymbols[letter]; ok {
		return named
	}
	if letter < 0x100 {
		return uint32(letter)
	}
	return 0x01000000 + uint32(letter)
}

// chooseKeys gives letter pairs to the media keys that still have only their expected symbol.
func chooseKeys(current KeyMap) KeyMap {
	carriers := make(map[uint32]int)
	for _, symbols := range current {
		for _, s := range slices.Compact(slices.Sorted(slices.Values(symbols))) {
			carriers[s]++
		}
	}
	chosen := make(KeyMap)
	for _, key := range mediaKeys {
		symbols := current[key.code]
		unused := len(symbols) > 0 && !slices.ContainsFunc(symbols, func(s uint32) bool { return s != 0 && s != key.symbol })
		if !unused || key.shared && carriers[key.symbol] < 2 {
			continue
		}
		pair := letterPairs[len(chosen)]
		chosen[key.code] = []uint32{symbol(pair[0]), symbol(pair[1])}
	}
	return chosen
}

// AddLetters puts common accented letters on media keys that nothing uses. x11vnc otherwise adds a
// letter to the map only when it is typed. Chromium can then handle the key before it knows the new
// map, which loses the letter, and x11vnc runs out of free keys. Call it before x11vnc and Chromium
// read the map. A media key with another use is left alone, and then fewer letters are placed.
// After ErrLettersUnavailable the original map is back in place.
func (h *Helper) AddLetters(ctx context.Context) error {
	placing, cancel := context.WithTimeout(ctx, lettersTimeout)
	defer cancel()
	original, err := h.Keys(placing)
	if err != nil {
		return ErrLettersUnavailable
	}
	letters := chooseKeys(original)
	if len(letters) == 0 {
		return ErrLettersUnavailable
	}
	if h.setKeys(placing, letters) == nil {
		if got, err := h.Keys(placing); err == nil && hasLetters(got, original, letters) {
			return nil
		}
	}
	if h.restoreKeys(ctx, original, letters) != nil {
		return ErrKeysUnrestored
	}
	return ErrLettersUnavailable
}

// restoreKeys writes back the original symbols of the changed keys and checks the whole map. It uses
// a new connection, because the old one can be stuck, and works on when the start was canceled.
func (h *Helper) restoreKeys(ctx context.Context, original, changed KeyMap) error {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), lettersTimeout)
	defer cancel()
	h.mu.Lock()
	c := h.c
	h.mu.Unlock()
	if c != nil {
		c.close()
	}
	media := make(KeyMap)
	for code := range changed {
		media[code] = original[code]
	}
	if err := h.setKeys(ctx, media); err != nil {
		return err
	}
	got, err := h.Keys(ctx)
	if err != nil {
		return err
	}
	if !maps.EqualFunc(got, original, slices.Equal) {
		return ErrProtocol
	}
	return nil
}

// Keys reads the display's key map.
func (h *Helper) Keys(ctx context.Context) (KeyMap, error) {
	ctx, done, c, err := h.begin(ctx)
	if err != nil {
		return nil, err
	}
	defer done()
	if ctx.Err() != nil {
		return nil, ErrTimeout
	}
	reply, err := c.call(ctx, []byte{opGetKeyboardMapping, 0, 0, 0, firstKeycode, keycodeCount, 0, 0})
	if err != nil {
		return nil, err
	}
	width := int(reply[1])
	if width == 0 || len(reply) < 32+4*width*keycodeCount {
		return nil, ErrProtocol
	}
	keys := make(KeyMap, keycodeCount)
	for i := range keycodeCount {
		symbols := make([]uint32, width)
		for j := range symbols {
			symbols[j] = le.Uint32(reply[32+4*(i*width+j):])
		}
		for len(symbols) > 0 && symbols[len(symbols)-1] == 0 {
			symbols = symbols[:len(symbols)-1]
		}
		keys[byte(firstKeycode+i)] = symbols
	}
	return keys, nil
}

func (h *Helper) setKeys(ctx context.Context, keys KeyMap) error {
	ctx, done, c, err := h.begin(ctx)
	if err != nil {
		return err
	}
	defer done()
	if ctx.Err() != nil {
		return ErrTimeout
	}
	var requests [][]byte
	for _, code := range slices.Sorted(maps.Keys(keys)) {
		request := []byte{opChangeKeyboardMapping, 1, 0, 0, code, byte(len(keys[code])), 0, 0}
		requests = append(requests, append(request, atoms32(keys[code]...)...))
	}
	return c.check(ctx, requests...)
}

// hasLetters reports whether a map holds the letters and is otherwise the original one. The server
// repeats a letter pair for the second keyboard group, so a key may hold its pair twice.
func hasLetters(got, original, letters KeyMap) bool {
	for code, pair := range letters {
		if !slices.Equal(got[code], pair) && !slices.Equal(got[code], slices.Concat(pair, pair)) {
			return false
		}
	}
	rest, before := maps.Clone(got), maps.Clone(original)
	for code := range letters {
		delete(rest, code)
		delete(before, code)
	}
	return maps.EqualFunc(rest, before, slices.Equal)
}
