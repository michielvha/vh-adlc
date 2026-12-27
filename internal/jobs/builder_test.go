package jobs

import (
	"os"
	"regexp"
	"strings"
	"testing"
)

func TestBuilderFor(t *testing.T) {
	s := &Settings{Labels: labels, Builders: []BuilderSettings{{Harness: "first"}, {Harness: "second"}}}
	cases := map[string]struct {
		labels []string
		want   string // empty when a person must look
	}{
		"no builder label":   {[]string{"agent-job", "bug"}, "first"},
		"the default":        {[]string{"agent-job", "agent-job:first"}, "first"},
		"another":            {[]string{"agent-job", "agent-job:second"}, "second"},
		"in capitals":        {[]string{"agent-job", "Agent-Job:Second"}, "second"},
		"not listed":         {[]string{"agent-job", "agent-job:third"}, ""},
		"nothing after it":   {[]string{"agent-job", "agent-job:"}, ""},
		"two":                {[]string{"agent-job", "agent-job:first", "agent-job:second"}, ""},
		"only looks alike":   {[]string{"agent-job", "agent-jobs:second", "agent-job-second"}, "first"},
		"a picked job's own": {[]string{"bug", "agent-job:second"}, "second"},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			got, reason := s.BuilderFor(Issue{Labels: c.labels})
			if got.Harness != c.want || (reason == "") != (c.want != "") {
				t.Errorf("builder = %q, reason %q; want %q", got.Harness, reason, c.want)
			}
		})
	}
}

// Everything but a harness's own file, the settings and the tests must work
// with any harness, so it names none.
func TestNoHarnessNamedElsewhere(t *testing.T) {
	entries, err := os.ReadDir(".")
	if err != nil {
		t.Fatal(err)
	}
	named := regexp.MustCompile(`(?i)codex|copilot|claude|antigravity|\bagy\b`)
	read := 0
	for _, e := range entries {
		name := e.Name()
		if !strings.HasSuffix(name, ".go") || strings.HasSuffix(name, "_test.go") || strings.HasPrefix(name, "codex") || strings.HasPrefix(name, "review_") || name == "settings.go" || name == "harnesses.go" {
			continue
		}
		read++
		b, err := os.ReadFile(name)
		if err != nil {
			t.Fatal(err)
		}
		if m := named.Find(b); m != nil {
			t.Errorf("%s names the harness %s", name, m)
		}
	}
	if read == 0 {
		t.Error("read no source")
	}
}
