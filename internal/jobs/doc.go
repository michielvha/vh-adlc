// Package jobs is the host service behind `vh-adlc jobs`: it takes labelled
// GitHub issues one after another, gives each to a fresh run of a builder such
// as Codex and has a
// second run review the result.
package jobs
