package browser

import (
	"context"
	"errors"
	"slices"
	"strconv"
	"sync"
	"testing"
	"testing/synctest"
	"time"

	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/state"
	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/viewport"
	"github.com/michielvha/vh-adlc/plugins/remote-gui/internal/xclip"
)

type geometryFake struct {
	windows []xclip.Window
	configs int
	seenPID int
	fail    bool
}

func (f *geometryFake) Windows(_ context.Context, pid int) ([]xclip.Window, error) {
	f.seenPID = pid
	return slices.Clone(f.windows), nil
}

func (f *geometryFake) Configure(ctx context.Context, _ int, w []xclip.Window) error {
	f.configs++
	if err := ctx.Err(); err != nil {
		return err
	}
	if f.fail {
		return errors.New("native failure")
	}
	f.windows = slices.Clone(w)
	return nil
}
func (f *geometryFake) Workarea(context.Context, viewport.Size) error { return nil }
func geometryFixture() (*geometryController, *geometryFake, *viewport.Size, *int) {
	f := &geometryFake{windows: []xclip.Window{{ID: 1, Width: 1440, Height: 900, Normal: true}}}
	clip := viewport.Initial
	calls := 0
	c := &geometryController{helper: f, pid: 1, size: viewport.Initial, owns: func() bool { return true }, readClip: func(context.Context) (viewport.Size, error) { return clip, nil }, setClip: func(ctx context.Context, size viewport.Size) error {
		calls++
		if err := ctx.Err(); err != nil {
			return err
		}
		clip = size
		return nil
	}}
	return c, f, &clip, &calls
}

func TestViewportTransactionAndNewWindows(t *testing.T) {
	c, f, clip, calls := geometryFixture()
	size := viewport.Size{Width: 390, Height: 812}
	same, err := c.apply(context.Background(), size)
	if err != nil || same || *clip != size || f.windows[0].Width != 390 {
		t.Fatalf("apply: %v %v", same, err)
	}
	configs := f.configs
	same, err = c.apply(context.Background(), size)
	if err != nil || !same || f.configs != configs || *calls != 1 {
		t.Fatal("duplicate repeated mutation")
	}
	f.windows = append(f.windows, xclip.Window{ID: 2, Width: 1440, Height: 900, Normal: true})
	same, err = c.apply(context.Background(), size)
	if err != nil || same || f.windows[1].Width != 390 {
		t.Fatal("new normal window was not reconciled")
	}
	f.windows = f.windows[:1]
	same, err = c.apply(context.Background(), size)
	if err != nil || same {
		t.Fatal("window destruction did not invalidate confirmation")
	}
}

func TestViewportPartialRollbackRecovery(t *testing.T) {
	for _, rollbackFails := range []bool{false, true} {
		t.Run(map[bool]string{false: "confirmed rollback", true: "uncertain rollback"}[rollbackFails], func(t *testing.T) {
			c, f, clip, _ := geometryFixture()
			a := viewport.Size{Width: 390, Height: 812}
			b := viewport.Size{Width: 900, Height: 1200}
			if _, err := c.apply(context.Background(), a); err != nil {
				t.Fatal(err)
			}
			c.setClip = func(context.Context, viewport.Size) error {
				if rollbackFails {
					f.fail = true
				}
				return errors.New("clip failure")
			}
			if _, err := c.apply(context.Background(), b); err == nil {
				t.Fatal("partial resize succeeded")
			}
			if rollbackFails && c.confirmed {
				t.Fatal("uncertain geometry remained confirmed")
			}
			f.fail = false
			calls := 0
			c.setClip = func(_ context.Context, size viewport.Size) error { calls++; *clip = size; return nil }
			same, err := c.apply(context.Background(), a)
			if err != nil {
				t.Fatal(err)
			}
			if rollbackFails && (same || calls == 0 || f.windows[0].Width != 390) {
				t.Fatal("remembered size skipped reconciliation")
			}
		})
	}
}

func TestViewportOwnershipCancellationAndBusy(t *testing.T) {
	c, f, _, calls := geometryFixture()
	c.owns = func() bool { return false }
	if _, err := c.apply(context.Background(), viewport.Initial); err == nil || f.configs != 0 || *calls != 0 {
		t.Fatal("unowned mutation")
	}
	c.owns = func() bool { return true }
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if _, err := c.apply(ctx, viewport.Initial); err == nil || f.configs != 0 {
		t.Fatal("cancelled mutation")
	}
	r := &runtime{}
	r.mu.Lock()
	_, err := r.resize(context.Background(), viewport.Initial)
	r.mu.Unlock()
	if err == nil || err.Error() != "viewport-busy" {
		t.Fatal("handoff/stop lock did not refuse resize")
	}
	r.stopped = true
	if _, err = r.resize(context.Background(), viewport.Initial); err == nil {
		t.Fatal("stopped runtime resized")
	}
}

func TestViewportStopCancelsInFlightMutation(t *testing.T) {
	config, id := setup(t)
	g, f, _, _ := geometryFixture()
	r := &runtime{home: config.Home, id: id, geometry: g}
	r.geometryCtx, r.geometryCancel = context.WithCancel(context.Background())
	entered := make(chan struct{})
	g.setClip = func(ctx context.Context, _ viewport.Size) error { close(entered); <-ctx.Done(); return ctx.Err() }
	done := make(chan error, 1)
	go func() { _, err := r.resize(context.Background(), viewport.Size{Width: 390, Height: 812}); done <- err }()
	<-entered
	r.stop()
	if err := <-done; err == nil {
		t.Fatal("cancelled resize succeeded")
	}
	configs := f.configs
	if _, err := r.resize(context.Background(), viewport.Initial); err == nil || f.configs != configs {
		t.Fatal("mutation after stop")
	}
}

func TestViewportRollbackCannotConfirmPreviouslyMixedState(t *testing.T) {
	c, f, _, _ := geometryFixture()
	f.windows[0].Width = 900
	c.setClip = func(context.Context, viewport.Size) error { return errors.New("clip unavailable") }
	if _, err := c.apply(context.Background(), viewport.Initial); err == nil {
		t.Fatal("failed resize succeeded")
	}
	if c.confirmed {
		t.Fatal("rollback confirmed a pre-existing mismatch")
	}
}

func TestViewportRuntimeFollowsHandoffBrowserPID(t *testing.T) {
	c, f, _, _ := geometryFixture()
	c.pid = 41
	r := &runtime{geometry: c, chrome: &child{identity: state.Identity{PID: 99}}}
	if _, err := r.resize(context.Background(), viewport.Initial); err != nil {
		t.Fatal(err)
	}
	if f.seenPID != 99 {
		t.Fatalf("queried previous browser PID %d", f.seenPID)
	}
}

type focusGeometryFake struct {
	geometryFake
	focusCalls int
}

func (f *focusGeometryFake) RestoreFocus(context.Context, int, []xclip.Window) (bool, error) {
	f.focusCalls++
	return true, nil
}

func TestViewportFocusRejectsStaleRuntimeOwnership(t *testing.T) {
	f := &focusGeometryFake{}
	r := &runtime{geometry: &geometryController{helper: f, pid: 99}, chrome: &child{identity: state.Identity{PID: 99}}, modeReady: true}
	r.restoreGeometryFocus(context.Background(), []xclip.Window{{ID: 1, Normal: true}})
	if f.focusCalls != 0 {
		t.Fatal("focus changed without a currently owned display and browser identity")
	}
}

// sizingBrowser is a browser on the session display. Like the real helpers, every
// call fails once its context has ended. hold decides which width the normal window
// takes when the loop asks for the wanted one, and stubborn menus keep their place.
type sizingBrowser struct {
	clipboardHelper
	mu       sync.Mutex
	windows  []xclip.Window
	asked    []time.Time
	hold     func(asked, width int) int
	stubborn bool
	clip     viewport.Size
	setClip  func(ctx context.Context) error
}

func (f *sizingBrowser) Windows(ctx context.Context, _ int) ([]xclip.Window, error) {
	if ctx.Err() != nil {
		return nil, ctx.Err()
	}
	f.mu.Lock()
	defer f.mu.Unlock()
	return slices.Clone(f.windows), nil
}

func (f *sizingBrowser) Workarea(ctx context.Context, _ viewport.Size) error { return ctx.Err() }

func (f *sizingBrowser) Configure(ctx context.Context, _ int, windows []xclip.Window) error {
	if ctx.Err() != nil {
		return ctx.Err()
	}
	f.mu.Lock()
	defer f.mu.Unlock()
	next := slices.Clone(windows)
	if next[0].Width == sizingWanted.Width {
		f.asked = append(f.asked, time.Now())
		next[0].Width = f.hold(len(f.asked), next[0].Width)
	}
	for i, w := range next {
		if !w.Normal && f.stubborn {
			next[i] = f.windows[i]
		}
	}
	f.windows = next
	return nil
}

// change lets the loop finish its check first, because the tests also act at the
// moments its timer fires.
func (f *sizingBrowser) change(fn func()) {
	synctest.Wait()
	f.mu.Lock()
	defer f.mu.Unlock()
	fn()
}

func (f *sizingBrowser) set(windows ...xclip.Window) { f.change(func() { f.windows = windows }) }

func (f *sizingBrowser) state() (windows []xclip.Window, asked []time.Time) {
	f.change(func() { windows, asked = slices.Clone(f.windows), slices.Clone(f.asked) })
	return windows, asked
}

var sizingWanted = viewport.Size{Width: 390, Height: 812}

func normalWindow(width int) xclip.Window {
	return xclip.Window{ID: 7, Width: width, Height: 812, Normal: true}
}

func holds(_, width int) int { return width }

// sizingLoop runs the real loop, in fake time, against a window 500 pixels wide.
func sizingLoop(t *testing.T, hold func(asked, width int) int, check func(t *testing.T, r *runtime, f *sizingBrowser)) {
	t.Helper()
	synctest.Test(t, func(t *testing.T) {
		f := &sizingBrowser{windows: []xclip.Window{normalWindow(500)}, hold: hold, clip: sizingWanted, setClip: func(ctx context.Context) error { return ctx.Err() }}
		r := &runtime{clip: f, chrome: &child{identity: state.Identity{PID: 99}}, modeReady: true}
		r.geometryCtx, r.geometryCancel = context.WithCancel(t.Context())
		defer r.geometryCancel()
		r.mu.Lock()
		r.startGeometry()
		r.geometry.size = sizingWanted
		r.geometry.owns = func() bool { return true }
		r.geometry.setClip = func(ctx context.Context, size viewport.Size) error {
			f.mu.Lock()
			set := f.setClip
			f.mu.Unlock()
			if err := set(ctx); err != nil {
				return err
			}
			f.clip = size
			return nil
		}
		r.geometry.readClip = func(ctx context.Context) (viewport.Size, error) { return f.clip, ctx.Err() }
		r.mu.Unlock()
		check(t, r, f)
	})
}

func TestSizingLoop_RetriesASizeTheBrowserDidNotHold(t *testing.T) {
	for undone := range sizingRetries + 1 {
		t.Run(strconv.Itoa(undone), func(t *testing.T) {
			sizingLoop(t, func(asked, width int) int {
				if asked <= undone {
					return 500
				}
				return width
			}, func(t *testing.T, _ *runtime, f *sizingBrowser) {
				time.Sleep(time.Minute)
				if windows, asked := f.state(); windows[0].Width != 390 || len(asked) != undone+1 {
					t.Fatalf("width %d after %d attempts", windows[0].Width, len(asked))
				}
			})
		})
	}
}

func TestSizingLoop_StopsUntilTheWindowsOrTheViewerChange(t *testing.T) {
	sizingLoop(t, func(int, int) int { return 500 }, func(t *testing.T, r *runtime, f *sizingBrowser) {
		time.Sleep(time.Hour)
		if windows, asked := f.state(); windows[0].Width != 500 || len(asked) != 1+sizingRetries {
			t.Fatalf("width %d after %d attempts", windows[0].Width, len(asked))
		}
		f.change(func() { f.hold = holds })
		if _, err := r.resize(t.Context(), sizingWanted); err != nil {
			t.Fatal(err)
		}
		if windows, _ := f.state(); windows[0].Width != 390 {
			t.Fatalf("the viewer's request left width %d", windows[0].Width)
		}
		f.change(func() { f.hold = func(int, int) int { return 600 } })
		f.set(normalWindow(600))
		time.Sleep(time.Hour)
		f.change(func() { f.hold = holds })
		f.set(normalWindow(601))
		time.Sleep(time.Second)
		if windows, _ := f.state(); windows[0].Width != 390 {
			t.Fatalf("the window's change left width %d", windows[0].Width)
		}
	})
}

// A hanging x11vnc uses up an attempt's two seconds, so the query after it fails too.
func TestSizingLoop_StopsAfterTimeoutsAndRecoversFromOne(t *testing.T) {
	hang := func(ctx context.Context) error { <-ctx.Done(); return ctx.Err() }
	t.Run("every attempt", func(t *testing.T) {
		sizingLoop(t, holds, func(t *testing.T, _ *runtime, f *sizingBrowser) {
			f.change(func() { f.setClip = hang })
			time.Sleep(time.Hour)
			_, asked := f.state()
			// The first timeout leaves the window at its new width. That is a change.
			if len(asked) != 2+sizingRetries {
				t.Fatalf("%d attempts", len(asked))
			}
			for i := range sizingRetries {
				if gap, least := asked[i+2].Sub(asked[i+1]), 2*time.Second+sizingPause<<i; gap < least {
					t.Fatalf("retry %d followed after %v instead of at least %v", i+1, gap, least)
				}
			}
		})
	})
	t.Run("two attempts", func(t *testing.T) {
		sizingLoop(t, holds, func(t *testing.T, r *runtime, f *sizingBrowser) {
			f.change(func() { f.setClip = hang })
			time.Sleep(3 * time.Second)
			f.change(func() { f.setClip = func(ctx context.Context) error { return ctx.Err() } })
			time.Sleep(time.Minute)
			synctest.Wait()
			r.mu.Lock()
			defer r.mu.Unlock()
			if !r.geometry.confirmed {
				t.Fatal("the size stayed unconfirmed after x11vnc answered again")
			}
		})
	})
}

func TestSizingLoop_AMenuThatStaysOutOfViewBlocksNothingLater(t *testing.T) {
	sizingLoop(t, holds, func(t *testing.T, _ *runtime, f *sizingBrowser) {
		menu := func(id uint32) xclip.Window { return xclip.Window{ID: id, X: 380, Y: 10, Width: 100, Height: 50} }
		time.Sleep(time.Minute)
		_, before := f.state()
		f.change(func() { f.stubborn = true })
		f.set(normalWindow(390), menu(20))
		time.Sleep(time.Hour)
		// A failed attempt asks for the wanted width twice: to apply it and to restore it.
		if _, asked := f.state(); len(asked)-len(before) != 2*(1+sizingRetries) {
			t.Fatalf("the menu caused %d attempts", (len(asked)-len(before))/2)
		}
		for i := range 10 {
			f.set(normalWindow(390))
			time.Sleep(500 * time.Millisecond)
			f.set(normalWindow(390), menu(uint32(30+i)))
			time.Sleep(500 * time.Millisecond)
		}
		f.change(func() { f.stubborn = false })
		f.set(normalWindow(390), menu(50))
		time.Sleep(time.Second)
		if windows, _ := f.state(); windows[1].X != 290 {
			t.Fatalf("a later menu stayed at %d", windows[1].X)
		}
		f.set(normalWindow(500))
		time.Sleep(time.Second)
		if windows, _ := f.state(); windows[0].Width != 390 {
			t.Fatalf("the window stayed %d wide", windows[0].Width)
		}
	})
}
