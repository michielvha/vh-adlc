package doc

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

// TestGeneratedTestPlanIDs exercises the documented order and uniqueness of
// the criterion IDs returned by the parser. Distinct IDs are generated first;
// their planned order is the oracle before groups and repeated references are
// rendered into Markdown rows.
func TestGeneratedTestPlanIDs(t *testing.T) {
	r := standardRules(t)
	for seed := uint64(0); seed < 64; seed++ {
		rng := rand.New(rand.NewPCG(seed, seed+1))
		count := 2 + rng.IntN(23)
		var criteria, rows strings.Builder
		for i := 1; i <= count; i++ {
			fmt.Fprintf(&criteria, "- [ ] AC-%02d: End state %d.\n", i, i)
		}
		want := make([]string, 0, count)
		for _, i := range rng.Perm(count) {
			want = append(want, fmt.Sprintf("AC-%02d", i+1))
		}
		for start := 0; start < len(want); {
			end := min(start+1+rng.IntN(3), len(want))
			ids := append([]string(nil), want[start:end]...)
			if start > 0 {
				ids = append(ids, want[rng.IntN(start)])
			}
			fmt.Fprintf(&rows, "| %s | A documented check |\n", strings.Join(ids, ", "))
			start = end
		}

		fixture := edit(t, conforming(), "- [ ] AC-01: The first end state,\n      wrapped onto a second line.\n- [ ] AC-02: The second end state.\n", criteria.String())
		fixture = edit(t, fixture, "| AC-01 | `go test ./src` |\n| AC-02 | A written manual procedure |\n", rows.String())
		d := Parse("docs/generated.md", []byte(fixture), r)
		if len(d.Shape) != 0 {
			t.Fatalf("seed %d: shape findings: %+v", seed, d.Shape)
		}
		if got := d.TestPlanIDs(); !slices.Equal(got, want) {
			t.Fatalf("seed %d: IDs = %v, want %v", seed, got, want)
		}
	}
}
