package jobs

import (
	"errors"
	"os/exec"
)

var errWindows = errors.New("agent jobs do not run on Windows yet")

func freeGB(string) (int, error) { return 0, errWindows }

func lockFile(string) error { return errWindows }

func endWithGroup(*exec.Cmd) {}
