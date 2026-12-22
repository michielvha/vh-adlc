package browser

import (
	"context"
	"errors"
	"slices"
	"strconv"
	"sync"
	"sync/atomic"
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
// takes when the loop asks for the wanted one, and place where a menu ends up.
type sizingBrowser struct {
	clipboardHelper
	mu      sync.Mutex
	windows []xclip.Window
	asked   []time.Time
	hold    func(asked, width int) int
	place   func(want xclip.Window) xclip.Window
	clip    viewport.Size
	setClip func(ctx context.Context) error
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
		if !w.Normal && f.place != nil {
			next[i] = f.place(w)
		}
	}
	f.windows = next
	return nil
}

// The tests act at the moments the loop's timer fires too. Both set and state wait
// until the loop has finished its check.
func (f *sizingBrowser) set(windows ...xclip.Window) {
	synctest.Wait()
	f.mu.Lock()
	defer f.mu.Unlock()
	f.windows = windows
}

func (f *sizingBrowser) state() (width, asked int) {
	synctest.Wait()
	f.mu.Lock()
	defer f.mu.Unlock()
	return f.windows[0].Width, len(f.asked)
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
	for undone := range sizingAttempts {
		t.Run(strconv.Itoa(undone), func(t *testing.T) {
			sizingLoop(t, func(asked, width int) int {
				if asked <= undone {
					return 500
				}
				return width
			}, func(t *testing.T, _ *runtime, f *sizingBrowser) {
				time.Sleep(8 * time.Second)
				if width, asked := f.state(); width != 390 || asked != undone+1 {
					t.Fatalf("width %d after %d attempts", width, asked)
				}
			})
		})
	}
}

func TestSizingLoop_StopsAfterASizeThatNeverHolds(t *testing.T) {
	sizingLoop(t, func(int, int) int { return 500 }, func(t *testing.T, r *runtime, f *sizingBrowser) {
		time.Sleep(time.Hour)
		if width, asked := f.state(); width != 500 || asked != sizingAttempts {
			t.Fatalf("width %d after %d attempts", width, asked)
		}
		f.mu.Lock()
		f.hold = holds
		f.mu.Unlock()
		synctest.Wait()
		if _, err := r.resize(t.Context(), sizingWanted); err != nil {
			t.Fatal(err)
		}
		if width, _ := f.state(); width != 390 {
			t.Fatalf("a viewer request left width %d", width)
		}
	})
}

// A hanging x11vnc ends the whole attempt's context, so the query that follows it
// fails as well.
func TestSizingLoop_StopsAndPausesWhenEveryAttemptTimesOut(t *testing.T) {
	sizingLoop(t, holds, func(t *testing.T, _ *runtime, f *sizingBrowser) {
		f.mu.Lock()
		f.setClip = func(ctx context.Context) error { <-ctx.Done(); return ctx.Err() }
		f.mu.Unlock()
		time.Sleep(time.Hour)
		f.mu.Lock()
		asked := slices.Clone(f.asked)
		f.mu.Unlock()
		if len(asked) != sizingAttempts {
			t.Fatalf("%d attempts", len(asked))
		}
		for i := 1; i < len(asked); i++ {
			// The loop gives each attempt two seconds. The pause comes after them.
			if gap, least := asked[i].Sub(asked[i-1]), 2*time.Second+sizingPause<<(i-1); gap < least {
				t.Fatalf("attempt %d followed after %v instead of at least %v", i+1, gap, least)
			}
		}
	})
}

func TestSizingLoop_LeavesAWindowThePersonKeepsResizing(t *testing.T) {
	sizingLoop(t, holds, func(t *testing.T, _ *runtime, f *sizingBrowser) {
		time.Sleep(time.Minute)
		_, before := f.state()
		// Every time the loop takes the window back, the person resizes it again.
		width := 600
		for range 200 {
			if current, _ := f.state(); current == 390 {
				width++
				f.set(normalWindow(width))
			}
			time.Sleep(200 * time.Millisecond)
		}
		if current, asked := f.state(); current != width || asked-before != sizingAttempts {
			t.Fatalf("the window is %d wide instead of the person's %d after %d corrections", current, width, asked-before)
		}
		// Opening a menu doesn't start another round.
		f.set(normalWindow(width), xclip.Window{ID: 8, X: 10, Y: 10, Width: 100, Height: 100})
		time.Sleep(time.Minute)
		if current, asked := f.state(); current != width || asked-before != sizingAttempts {
			t.Fatalf("a menu made the loop resize the window to %d", current)
		}
		// A new browser window takes the viewer's size again.
		f.set(xclip.Window{ID: 9, Width: 500, Height: 812, Normal: true})
		time.Sleep(time.Second)
		if current, _ := f.state(); current != 390 {
			t.Fatalf("a new window stayed %d wide", current)
		}
	})
}

func TestSizingLoop_AFailedViewerRequestDoesNotStartNewRetries(t *testing.T) {
	sizingLoop(t, func(int, int) int { return 500 }, func(t *testing.T, r *runtime, f *sizingBrowser) {
		time.Sleep(time.Minute)
		f.mu.Lock()
		f.setClip = func(context.Context) error { return errors.New("clip unavailable") }
		f.mu.Unlock()
		synctest.Wait()
		if _, err := r.resize(t.Context(), viewport.Size{Width: 800, Height: 600}); !errors.Is(err, errViewportUnavailable) {
			t.Fatalf("the request without a clip ended with %v", err)
		}
		_, before := f.state()
		time.Sleep(time.Minute)
		if _, asked := f.state(); asked != before {
			t.Fatalf("the failed request led to %d more attempts at the old size", asked-before)
		}
	})
}

func TestSizingLoop_MovesMenusIntoViewWithoutUsingAttempts(t *testing.T) {
	sizingLoop(t, holds, func(t *testing.T, _ *runtime, f *sizingBrowser) {
		time.Sleep(time.Second)
		for i := range 40 {
			f.set(normalWindow(390), xclip.Window{ID: uint32(20 + i), X: 380, Y: 10, Width: 100, Height: 50 + i})
			time.Sleep(200 * time.Millisecond)
			if windows, _ := f.Windows(t.Context(), 99); windows[1].X != 290 {
				t.Fatalf("menu %d was left outside the visible area", i)
			}
		}
		f.set(normalWindow(500))
		time.Sleep(time.Second)
		if width, _ := f.state(); width != 390 {
			t.Fatalf("width %d", width)
		}
	})
}

func TestSizingLoop_AMenuThatStaysOutOfViewIsLeftAlone(t *testing.T) {
	for _, recreated := range []bool{false, true} {
		t.Run(map[bool]string{false: "same menu", true: "recreated on every check"}[recreated], func(t *testing.T) {
			sizingLoop(t, holds, func(t *testing.T, _ *runtime, f *sizingBrowser) {
				time.Sleep(time.Minute)
				var id atomic.Uint32
				id.Store(20)
				outside := func(xclip.Window) xclip.Window {
					if recreated {
						id.Add(1)
					}
					return xclip.Window{ID: id.Load(), X: 380, Y: 10, Width: 100, Height: 50}
				}
				f.mu.Lock()
				f.place = outside
				f.mu.Unlock()
				_, before := f.state()
				for range 400 {
					f.set(normalWindow(390), outside(xclip.Window{}))
					time.Sleep(150 * time.Millisecond)
				}
				// An attempt asks for the wanted width twice: once to apply it, once to restore it.
				if _, asked := f.state(); asked-before > 2*sizingAttempts {
					t.Fatalf("the menu caused %d corrections", (asked-before)/2)
				}
				// It didn't use up the normal window's attempts.
				f.set(normalWindow(500))
				time.Sleep(time.Second)
				if width, _ := f.state(); width != 390 {
					t.Fatalf("width %d", width)
				}
			})
		})
	}
}

func TestSizingLoop_MenusDoNotDelayANewCount(t *testing.T) {
	sizingLoop(t, func(asked, width int) int {
		if asked < sizingAttempts {
			return 500
		}
		return width
	}, func(t *testing.T, _ *runtime, f *sizingBrowser) {
		time.Sleep(8 * time.Second)
		if width, asked := f.state(); width != 390 || asked != sizingAttempts {
			t.Fatalf("width %d after %d attempts", width, asked)
		}
		for i := range 12 {
			menu := []xclip.Window{normalWindow(390)}
			if i%2 == 0 {
				menu = append(menu, xclip.Window{ID: 8, X: 10, Y: 10, Width: 100, Height: 100})
			}
			f.set(menu...)
			time.Sleep(5 * time.Second)
		}
		f.set(normalWindow(500))
		time.Sleep(time.Second)
		if width, _ := f.state(); width != 390 {
			t.Fatalf("width %d", width)
		}
	})
}
