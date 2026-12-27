package jobs

import "os/exec"

// endWithGroup does nothing: agent jobs do not run on Windows yet.
func endWithGroup(*exec.Cmd) {}
