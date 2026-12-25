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

// parseDeclaration decodes and checks a declaration. The strict settings
// reader refuses anchors, tags and loose spellings first; the node tree is
// then walked by hand, because the decoder silently drops a null list item.
func parseDeclaration(b []byte) (declaration, error) {
	rep := settings.Command(bytes.NewReader(b))
	if rep.Result != report.Answered {
		reason := "unreadable"
		if len(rep.Findings) > 0 {
			reason = rep.Findings[0].Message
		}
		return nil, errors.New(reason)
	}
	var doc yaml.Node
	if err := yaml.Unmarshal(b, &doc); err != nil || len(doc.Content) != 1 {
		return nil, errors.New("unreadable")
	}
	top, err := fields(doc.Content[0], "the declaration", "schema_version", "version_only")
	if err != nil {
		return nil, err
	}
	if v := top["schema_version"]; v == nil || v.Kind != yaml.ScalarNode || v.Tag != "!!int" || v.Value != "1" {
		return nil, errors.New("schema_version must be 1")
	}
	list := top["version_only"]
	if list == nil || list.Kind != yaml.SequenceNode {
		return nil, errors.New("version_only must be a list")
	}
	out := declaration{}
	for i, item := range list.Content {
		where := fmt.Sprintf("version_only[%d]", i)
		e, err := fields(item, where, "path", "version", "with")
		if err != nil {
			return nil, err
		}
		path, ok := str(e["path"])
		if !ok || !plainPath(path) {
			return nil, fmt.Errorf("%s.path must be a repository-relative file path without globs", where)
		}
		version, ok := str(e["version"])
		if !ok || version == "" {
			return nil, fmt.Errorf("%s.version must name a key", where)
		}
		var with []string
		if w := e["with"]; w != nil {
			if w.Kind != yaml.SequenceNode {
				return nil, fmt.Errorf("%s.with must be a list", where)
			}
			for _, k := range w.Content {
				key, ok := str(k)
				if !ok || key == "" {
					return nil, fmt.Errorf("%s.with must hold non-empty key names", where)
				}
				if key == version {
					return nil, fmt.Errorf("%s.with must not list the version key %q", where, version)
				}
				with = append(with, key)
			}
		}
		if _, dup := out[path]; dup {
			return nil, fmt.Errorf("version_only lists %s twice", path)
		}
		out[path] = entry{version: version, with: with}
	}
	return out, nil
}

// fields reads a mapping node whose keys must be among allowed.
func fields(n *yaml.Node, where string, allowed ...string) (map[string]*yaml.Node, error) {
	if n == nil || n.Kind != yaml.MappingNode {
		return nil, fmt.Errorf("%s must be a mapping", where)
	}
	out := map[string]*yaml.Node{}
	for i := 0; i+1 < len(n.Content); i += 2 {
		k := n.Content[i].Value
		if !slices.Contains(allowed, k) {
			return nil, fmt.Errorf("%s has an unknown key %q", where, k)
		}
		out[k] = n.Content[i+1]
	}
	return out, nil
}

// str returns a node's value when it is a YAML string.
func str(n *yaml.Node) (string, bool) {
	if n == nil || n.Kind != yaml.ScalarNode || n.Tag != "!!str" {
		return "", false
	}
	return n.Value, true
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
// once that string and every string value of a with key are blanked.
func (e entry) versionOnly(before, after []byte) bool {
	b, ok := e.versionString(before)
	if !ok {
		return false
	}
	a, ok := e.versionString(after)
	if !ok || a == b {
		return false
	}
	x, okb := blank(before, e.version, e.with)
	y, oka := blank(after, e.version, e.with)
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

// blank replaces with "" the string value of the top-level member named
// version and of every member, at any depth, whose key is in with. A member
// named version below the top level is content: it is the version of
// something else, such as a dependency. A text that repeats the version key
// at the top level is refused. The text must be valid JSON.
func blank(text []byte, version string, with []string) ([]byte, bool) {
	var out bytes.Buffer
	var stack []byte
	expectKey := false
	key := ""
	versions := 0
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
				// A repeated version key has no single value to compare.
				if len(stack) == 1 && key == version {
					if versions++; versions > 1 {
						return nil, false
					}
				}
				out.Write(s)
			case inObject && (len(stack) == 1 && key == version || slices.Contains(with, key)):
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
