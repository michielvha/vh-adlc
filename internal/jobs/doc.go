// Package jobs is the host service behind `vh-adlc jobs`: it takes labelled
// GitHub issues one after another, gives each to a fresh run of a builder and
// has a model of another family review the result.
package jobs
