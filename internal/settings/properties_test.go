package settings

import (
	"encoding/json"
	"math/rand/v2"
	"reflect"
	"strconv"
	"testing"
)

// generatedSettings constructs JSON-compatible settings with nested objects,
// arrays, repeated elements, whitespace and empty values. The object itself is
// the expected value, independently of the settings reader's YAML conversion.
func generatedSettings(seed uint64) map[string]any {
	rng := rand.New(rand.NewPCG(seed, seed+1))
	var generate func(int) any
	generate = func(depth int) any {
		switch rng.IntN(7) {
		case 0:
			return nil
		case 1:
			return rng.IntN(2) == 1
		case 2:
			return float64(rng.IntN(20001) - 10000)
		case 3:
			return []string{"", "plain", " two words ", "éclair", "literal: value", "007"}[rng.IntN(6)]
		case 4, 5:
			if depth == 0 {
				return "leaf"
			}
			list := make([]any, rng.IntN(8))
			for i := range list {
				list[i] = generate(depth - 1)
			}
			return list
		default:
			if depth == 0 {
				return false
			}
			return map[string]any{"left": generate(depth - 1), "right": generate(depth - 1)}
		}
	}

	repeated := generate(1)
	return map[string]any{
		"settings": generate(3),
		"items":    []any{repeated, repeated, generate(1), generate(1)},
		"message":  " padded text ",
	}
}

func checkSettingsJSONRoundTrip(t *testing.T, seed uint64) {
	t.Helper()
	want := generatedSettings(seed)
	data, err := json.Marshal(want)
	if err != nil {
		t.Fatal(err)
	}
	got := decoded(t, string(data))
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("seed %d: JSON settings round-trip differs: got %v, want %v", seed, got, want)
	}
}

// TestSettingsJSONRoundTrip supplies a fixed, bounded property check in every
// normal test run. Each subtest name is the seed needed to replay the input.
func TestSettingsJSONRoundTrip(t *testing.T) {
	for seed := uint64(0); seed < 500; seed++ {
		t.Run(strconv.FormatUint(seed, 10), func(t *testing.T) {
			checkSettingsJSONRoundTrip(t, seed)
		})
	}
}

func FuzzSettingsJSONRoundTrip(f *testing.F) {
	for _, seed := range []uint64{0, 1, 23, 42, 100, 999} {
		f.Add(seed)
	}
	f.Fuzz(func(t *testing.T, seed uint64) {
		checkSettingsJSONRoundTrip(t, seed)
	})
}
