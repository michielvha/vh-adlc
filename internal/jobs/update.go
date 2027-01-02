package jobs

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
)

// Format is the number of everything an operator may have to act on: the
// settings, the state directory, the labels and the claims. A version with
// another number is never taken without a person.
const Format = 1

// The files in the updater's directory.
const (
	currentBinary  = "vh-adlc"
	previousBinary = "vh-adlc.previous"
	nextBinary     = "vh-adlc.next"
	updateFile     = "update.json"
)

// Updater replaces the service's own copy of the binary by a newer one that
// the host already has.
type Updater struct {
	Dir      string   // holds the service's binaries
	Version  string   // of the running service
	Locks    []string // patterns of the lock files of installed plugins
	Cache    string   // where ensure-vh-adlc.sh keeps what it verified
	Platform string   // as the lock names it, such as linux_amd64
	// Format asks a verified binary for its jobs format.
	Format func(ctx context.Context, binary string) (int, error)
	// Check lets a verified binary do its whole start without taking a job.
	Check func(ctx context.Context, binary string) error

	ready string // the version Find put ready
}

// UpdateState says why the service stays on its version.
type UpdateState struct {
	Version string            `json:"version"` // the newer version that was not taken, or ""
	Reason  string            `json:"reason"`
	Trial   string            `json:"trial"`  // a version that took over and has not worked yet
	Failed  map[string]string `json:"failed"` // versions that are not tried again, and why
}

// State reads why the service stays on its version.
func (u *Updater) State() (UpdateState, error) {
	var st UpdateState
	b, err := os.ReadFile(filepath.Join(u.Dir, updateFile))
	if errors.Is(err, fs.ErrNotExist) {
		return st, nil
	}
	if err == nil {
		err = json.Unmarshal(b, &st)
	}
	if err != nil {
		return st, fmt.Errorf("reading the update state: %w", err)
	}
	return st, nil
}

func (u *Updater) save(st UpdateState) error {
	b, err := json.MarshalIndent(st, "", "  ")
	if err != nil {
		return err
	}
	return writeFile(filepath.Join(u.Dir, updateFile), b)
}

// refuse records why a version is not taken.
func (u *Updater) refuse(st UpdateState, version, reason string, forGood bool) error {
	st.Version, st.Reason = version, reason
	if forGood {
		if st.Failed == nil {
			st.Failed = map[string]string{}
		}
		st.Failed[version] = reason
	}
	return u.save(st)
}

type release struct {
	version string
	digest  string
}

// newest reads the lock files of the installed plugins. One that cannot be
// read is an error only when no other one has a version.
func (u *Updater) newest() (release, error) {
	var best release
	var bad []error
	for _, pattern := range u.Locks {
		files, err := filepath.Glob(pattern)
		if err != nil {
			return best, err
		}
		for _, f := range files {
			var lock struct {
				Version string
				Assets  map[string]struct {
					Digest string `json:"binary_sha256"`
				}
			}
			b, err := os.ReadFile(f) //nolint:gosec // The installed plugin's own lock file.
			if err == nil {
				err = json.Unmarshal(b, &lock)
			}
			if err == nil {
				_, err = parseVersion(lock.Version)
			}
			if err != nil {
				bad = append(bad, fmt.Errorf("reading %s: %w", f, err))
				continue
			}
			if best.version == "" || newer(lock.Version, best.version) {
				best = release{lock.Version, lock.Assets[u.Platform].Digest}
			}
		}
	}
	if best.version == "" {
		return best, errors.Join(bad...)
	}
	return best, nil
}

// Find looks for a compatible newer version and puts a verified copy ready. A
// version that is not taken is recorded with the reason.
func (u *Updater) Find(ctx context.Context) (bool, error) {
	found, err := u.newest()
	if err != nil || found.version == "" || !newer(found.version, u.Version) {
		return false, err
	}
	st, err := u.State()
	if err != nil {
		return false, err
	}
	if st.Failed[found.version] != "" {
		return false, nil
	}
	if major(found.version) != major(u.Version) {
		return false, u.refuse(st, found.version, "it has another major version, so read its changelog and run update", false)
	}
	next := filepath.Join(u.Dir, nextBinary)
	from := filepath.Join(u.Cache, found.version, u.Platform, "vh-adlc")
	err = copyVerified(from, next, found.digest)
	if errors.Is(err, fs.ErrNotExist) {
		return false, nil // the plugin has not fetched it yet
	}
	if err != nil {
		return false, errors.Join(err, u.refuse(st, found.version, err.Error(), false))
	}
	format, err := u.Format(ctx, next)
	if ctx.Err() != nil {
		return false, ctx.Err()
	}
	if err != nil {
		return false, u.refuse(st, found.version, "it does not tell its jobs format: "+err.Error(), true)
	}
	if format != Format {
		return false, u.refuse(st, found.version, fmt.Sprintf("it has jobs format %d and this version has %d, so read its changelog and run update", format, Format), false)
	}
	u.ready = found.version
	return true, nil
}

// Switch lets the version that Find put ready take over. The caller has ended
// its jobs, and must exit when Switch returns true.
func (u *Updater) Switch(ctx context.Context) (bool, error) {
	st, err := u.State()
	if err != nil || u.ready == "" {
		return false, err
	}
	version, next := u.ready, filepath.Join(u.Dir, nextBinary)
	if err := u.Check(ctx, next); err != nil {
		if ctx.Err() != nil {
			return false, ctx.Err()
		}
		u.ready = ""
		return false, u.refuse(st, version, "its start check failed: "+err.Error(), true)
	}
	current, previous := filepath.Join(u.Dir, currentBinary), filepath.Join(u.Dir, previousBinary)
	// A link first, so that there is a current binary at every moment.
	if err := os.Remove(previous); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return false, err
	}
	if err := os.Link(current, previous); err != nil {
		return false, err
	}
	// Not before there is a previous binary: Restore acts on this mark.
	st.Version, st.Reason, st.Trial = "", "", version
	if err := u.save(st); err != nil {
		return false, err
	}
	return true, os.Rename(next, current)
}

// Confirm ends the trial of the running version, which has shown that it works.
func (u *Updater) Confirm() error {
	st, err := u.State()
	if err != nil || st.Trial != u.Version {
		return err
	}
	st.Trial = ""
	return u.save(st)
}

// Restore brings the previous version back when the new one never worked. It
// runs in the previous binary, after systemd gave up on the new one.
func (u *Updater) Restore() (bool, error) {
	st, err := u.State()
	if err != nil || st.Trial == "" {
		return false, err
	}
	previous := filepath.Join(u.Dir, previousBinary)
	if _, err := os.Stat(previous); err != nil {
		return false, err
	}
	version := st.Trial
	st.Trial = ""
	// Recorded first: a restore that is cut off must not try the version again.
	if err := u.refuse(st, version, "it did not start", true); err != nil {
		return false, err
	}
	// The previous one stays, because it is what runs a restore.
	link := filepath.Join(u.Dir, nextBinary)
	if err := os.Remove(link); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return false, err
	}
	if err := os.Link(previous, link); err != nil {
		return false, err
	}
	return true, os.Rename(link, filepath.Join(u.Dir, currentBinary))
}

// Put makes a binary the service's own, by the choice of a person.
func (u *Updater) Put(binary string) error {
	next, current, previous := filepath.Join(u.Dir, nextBinary), filepath.Join(u.Dir, currentBinary), filepath.Join(u.Dir, previousBinary)
	if err := copyFile(binary, next); err != nil {
		return err
	}
	if err := u.save(UpdateState{}); err != nil {
		return err
	}
	// What a person has just tried is also the better one to fall back on.
	link := previous + ".new"
	if err := os.Remove(link); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	if err := errors.Join(os.Link(next, link), os.Rename(link, previous)); err != nil {
		return err
	}
	return os.Rename(next, current)
}

func copyFile(from, to string) error {
	b, err := os.ReadFile(from) //nolint:gosec // The binary that runs this command.
	if err != nil {
		return err
	}
	if err := writeFile(to, b); err != nil {
		return err
	}
	return os.Chmod(to, 0o700) //nolint:gosec // It has to be a program.
}

// copyVerified copies a binary and checks the copy, so that what runs later is
// what was checked.
func copyVerified(from, to, digest string) (err error) {
	if len(digest) != 2*sha256.Size {
		return errors.New("the lock file has no digest for this system")
	}
	in, err := os.Open(from) //nolint:gosec // The user's own cache.
	if err != nil {
		return err
	}
	defer func() { _ = in.Close() }()
	out, err := os.CreateTemp(filepath.Dir(to), ".new-*")
	if err != nil {
		return err
	}
	defer func() {
		_ = out.Close()
		if err != nil {
			_ = os.Remove(out.Name())
		}
	}()
	sum := sha256.New()
	if _, err := io.Copy(io.MultiWriter(out, sum), in); err != nil {
		return err
	}
	if got := hex.EncodeToString(sum.Sum(nil)); got != digest {
		return fmt.Errorf("%s does not have the digest of the lock file", from)
	}
	if err := errors.Join(out.Chmod(0o700), out.Sync(), out.Close()); err != nil {
		return err
	}
	return os.Rename(out.Name(), to)
}

func parseVersion(v string) ([]int, error) {
	parts := strings.Split(v, ".")
	out := make([]int, 0, 3)
	for _, p := range parts {
		n, err := strconv.Atoi(p)
		if err != nil || n < 0 {
			return nil, fmt.Errorf("%q is not a version", v)
		}
		out = append(out, n)
	}
	if len(out) != 3 {
		return nil, fmt.Errorf("%q is not a version", v)
	}
	return out, nil
}

// newer reports whether a is a later version than b. A development build has
// no version and is never replaced.
func newer(a, b string) bool {
	x, err := parseVersion(a)
	if err != nil {
		return false
	}
	y, err := parseVersion(b)
	return err == nil && slices.Compare(x, y) > 0
}

func major(v string) string { m, _, _ := strings.Cut(v, "."); return m }
