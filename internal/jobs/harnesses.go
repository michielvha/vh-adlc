package jobs

import (
	"cmp"
	"fmt"
	"os"
	"path/filepath"
)

// builders is the table of the harnesses that may build.
var builders = map[string]func(h Host, userHome, state string, log func(string)) (Builder, error){
	HarnessCodex: func(h Host, userHome, state string, log func(string)) (Builder, error) {
		return NewCodex(h, userHome, state, log)
	},
}

// serviceEnv names the variables that say where a login is. An installed
// service gets the values they have at the installation.
var serviceEnv = []string{"PATH", "CODEX_HOME", "COPILOT_HOME", "CLAUDE_CONFIG_DIR", "GH_CONFIG_DIR"}

func copilotHome(userHome string) string {
	return cmp.Or(os.Getenv("COPILOT_HOME"), filepath.Join(userHome, ".copilot"))
}

func claudeHome(userHome string) string {
	return cmp.Or(os.Getenv("CLAUDE_CONFIG_DIR"), filepath.Join(userHome, ".claude"))
}

// loginDirs are the directories of the harnesses, wherever the user put them.
func loginDirs(userHome string) []string {
	return []string{CodexHome(userHome), copilotHome(userHome), claudeHome(userHome)}
}

// pluginLocks are the lock files of this plugin where a harness installs it.
func pluginLocks(userHome string) []string {
	var out []string
	for _, dir := range []string{CodexHome(userHome), claudeHome(userHome)} {
		out = append(out, filepath.Join(dir, "plugins", "cache", "*", "vh-adlc", "*", "vh-adlc.lock.json"))
	}
	return out
}

// NewReviewer returns the reviewer that the settings name.
func NewReviewer(h Host, userHome string, r Review) (Reviewer, error) {
	switch r.Harness {
	case HarnessCopilot:
		path, err := findProgram(HarnessCopilot, "../copilot-*/copilot", "node_modules/@github/copilot-*/copilot")
		if err != nil {
			return nil, err
		}
		return newCopilot(h, path, copilotHome(userHome), r.Model), nil
	case HarnessClaude:
		path, err := findProgram(HarnessClaude, "../claude-code-*/claude", "node_modules/@anthropic-ai/claude-code-*/claude")
		if err != nil {
			return nil, err
		}
		return newClaude(h, path, claudeHome(userHome), r.Model), nil
	}
	return nil, fmt.Errorf("no reviewer is known as %q", r.Harness)
}
