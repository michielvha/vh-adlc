package fresh

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"slices"
	"strings"

	"github.com/michielvha/vh-adlc/internal/report"
	"github.com/michielvha/vh-adlc/internal/settings"
	"go.yaml.in/yaml/v4"
)

// DeclarationPath is where a repository lists the files whose version moves
// on every release (docs/specs/version-only-freshness.md).
const DeclarationPath = ".vh-adlc/fresh.yaml"

// entry is one declared file: the top-level key holding its version and the
// keys a release writes with it.
type entry struct {
	version string
	with    []string
}

// declaration maps each declared path to its entry.
type declaration map[string]entry

type rawDeclaration struct {
	SchemaVersion *int        `yaml:"schema_version"`
	VersionOnly   *[]rawEntry `yaml:"version_only"`
}

type rawEntry struct {
	Path    *yamlString  `yaml:"path"`
	Version *yamlString  `yaml:"version"`
	With    []yamlString `yaml:"with"`
}

// yamlString takes only a YAML string. The library would also read a
// number or a boolean into a string field.
type yamlString string

func (s *yamlString) UnmarshalYAML(n *yaml.Node) error {
	if n.Kind != yaml.ScalarNode || n.Tag != "!!str" {
		return errors.New("not a string")
	}
	*s = yamlString(n.Value)
	return nil
}

// parseDeclaration decodes and checks a declaration with the strict settings
// reader's rules and unknown keys refused.
func parseDeclaration(b []byte) (declaration, error) {
	rep := settings.Command(bytes.NewReader(b))
	if rep.Result != report.Answered {
		reason := "unreadable"
		if len(rep.Findings) > 0 {
			reason = rep.Findings[0].Message
		}
		return nil, errors.New(reason)
	}
	var raw rawDeclaration
	dec := yaml.NewDecoder(bytes.NewReader(b))
	dec.KnownFields(true)
	if err := dec.Decode(&raw); err != nil {
		return nil, errors.New("an unknown key or a value of the wrong type")
	}
	if raw.SchemaVersion == nil || *raw.SchemaVersion != 1 {
		return nil, errors.New("schema_version must be 1")
	}
	if raw.VersionOnly == nil {
		return nil, errors.New("version_only must be a list")
	}
	out := declaration{}
	for i, e := range *raw.VersionOnly {
		if e.Path == nil || !plainPath(string(*e.Path)) {
			return nil, fmt.Errorf("version_only[%d].path must be a repository-relative file path without globs", i)
		}
		if e.Version == nil || *e.Version == "" {
			return nil, fmt.Errorf("version_only[%d].version must name a key", i)
		}
		with := make([]string, len(e.With))
		for k, w := range e.With {
			if w == "" {
				return nil, fmt.Errorf("version_only[%d].with holds an empty key", i)
			}
			with[k] = string(w)
		}
		path := string(*e.Path)
		if _, dup := out[path]; dup {
			return nil, fmt.Errorf("version_only lists %s twice", path)
		}
		out[path] = entry{version: string(*e.Version), with: with}
	}
	return out, nil
}

func plainPath(p string) bool {
	if p == "" || strings.HasPrefix(p, "/") || strings.ContainsAny(p, "*?[]{}\\\x00") {
		return false
	}
	for _, part := range strings.Split(p, "/") {
		if part == "" || part == "." || part == ".." {
			return false
		}
	}
	return true
}

// intersect keeps an entry only where both declarations list its path with
// the same version key, and only the with keys both list.
func intersect(a, b declaration) declaration {
	out := declaration{}
	for path, x := range a {
		y, ok := b[path]
		if !ok || x.version != y.version {
			continue
		}
		var with []string
		for _, k := range x.with {
			if slices.Contains(y.with, k) {
				with = append(with, k)
			}
		}
		out[path] = entry{version: x.version, with: with}
	}
	return out
}

// versionOnly reports whether the change from before to after is
// version-only under e: both are JSON objects whose top-level version key
// holds a string, the strings differ, and the texts are byte for byte equal
// once every string value of a declared key is blanked.
func (e entry) versionOnly(before, after []byte) bool {
	b, ok := e.versionString(before)
	if !ok {
		return false
	}
	a, ok := e.versionString(after)
	if !ok || a == b {
		return false
	}
	keys := append([]string{e.version}, e.with...)
	x, okb := blank(before, keys)
	y, oka := blank(after, keys)
	return okb && oka && bytes.Equal(x, y)
}

func (e entry) versionString(text []byte) (string, bool) {
	var top map[string]json.RawMessage
	if !json.Valid(text) || json.Unmarshal(text, &top) != nil || top == nil {
		return "", false
	}
	raw, ok := top[e.version]
	if !ok {
		return "", false
	}
	var s string
	if json.Unmarshal(raw, &s) != nil {
		return "", false
	}
	return s, true
}

// blank replaces the string value of every object member whose key is in
// keys, at any depth, with "". The text must be valid JSON.
func blank(text []byte, keys []string) ([]byte, bool) {
	var out bytes.Buffer
	var stack []byte
	expectKey := false
	key := ""
	for i := 0; i < len(text); i++ {
		c := text[i]
		switch c {
		case '"':
			j := i + 1
			for ; j < len(text) && text[j] != '"'; j++ {
				if text[j] == '\\' {
					j++
				}
			}
			if j >= len(text) {
				return nil, false
			}
			s := text[i : j+1]
			inObject := len(stack) > 0 && stack[len(stack)-1] == '{'
			switch {
			case inObject && expectKey:
				if json.Unmarshal(s, &key) != nil {
					return nil, false
				}
				expectKey = false
				out.Write(s)
			case inObject && slices.Contains(keys, key):
				out.WriteString(`""`)
			default:
				out.Write(s)
			}
			i = j
			continue
		case '{':
			stack = append(stack, c)
			expectKey = true
		case '[':
			stack = append(stack, c)
		case '}', ']':
			if len(stack) == 0 {
				return nil, false
			}
			stack = stack[:len(stack)-1]
			expectKey = false
		case ',':
			expectKey = len(stack) > 0 && stack[len(stack)-1] == '{'
		}
		out.WriteByte(c)
	}
	return out.Bytes(), true
}
