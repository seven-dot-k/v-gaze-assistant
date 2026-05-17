import { describe, expect, it } from 'vitest';
import {
  type DwellState,
  type Rect,
  DEFAULT_DWELL_MS,
  findHit,
  initialDwellState,
  processGazePoint,
  processGazeTick,
  shouldAcceptTick,
} from './dwell-latch';

const RECTS: Rect[] = [
  { id: 'a', left: 0, top: 0, right: 100, bottom: 100 },
  { id: 'b', left: 100, top: 0, right: 200, bottom: 100 },
  { id: 'c', left: 0, top: 100, right: 100, bottom: 200 },
];

describe('findHit', () => {
  it('returns null when no rect contains the point', () => {
    expect(findHit(RECTS, 500, 500)).toBeNull();
    expect(findHit(RECTS, -10, -10)).toBeNull();
  });

  it('returns the id of the rect that contains the point', () => {
    expect(findHit(RECTS, 50, 50)).toBe('a');
    expect(findHit(RECTS, 150, 50)).toBe('b');
    expect(findHit(RECTS, 50, 150)).toBe('c');
  });

  it('treats rect edges as inclusive (top-left)', () => {
    expect(findHit(RECTS, 0, 0)).toBe('a');
  });

  it('treats rect edges as inclusive (bottom-right)', () => {
    expect(findHit(RECTS, 100, 100)).toBe('a');
  });

  it('returns the first matching rect when overlaps exist', () => {
    const overlap: Rect[] = [
      { id: 'over', left: 50, top: 50, right: 150, bottom: 150 },
      { id: 'under', left: 0, top: 0, right: 200, bottom: 200 },
    ];
    expect(findHit(overlap, 75, 75)).toBe('over');
  });

  it('returns null for an empty rect list', () => {
    expect(findHit([], 50, 50)).toBeNull();
  });
});

describe('shouldAcceptTick', () => {
  it('rejects ticks closer than the throttle interval', () => {
    expect(shouldAcceptTick(1000, 1050, 10)).toBe(false); // 50ms < 100ms
  });

  it('accepts ticks at or beyond the throttle interval', () => {
    expect(shouldAcceptTick(1000, 1100, 10)).toBe(true);
    expect(shouldAcceptTick(1000, 9999, 10)).toBe(true);
  });

  it('always accepts when there has been no prior tick (lastTick=0)', () => {
    expect(shouldAcceptTick(0, 50, 10)).toBe(false); // strict: 50 - 0 < 100
    expect(shouldAcceptTick(0, 1000, 10)).toBe(true);
  });

  it('respects a custom hz', () => {
    expect(shouldAcceptTick(1000, 1499, 2)).toBe(false); // 2hz = 500ms gap
    expect(shouldAcceptTick(1000, 1500, 2)).toBe(true);
  });
});

describe('processGazeTick — off-grid latch', () => {
  it('does NOT clear focus when gaze is off-grid', () => {
    const state: DwellState = {
      pendingId: null,
      pendingSince: 0,
      focusedId: 'a',
    };
    const result = processGazeTick(state, null, 1000);
    expect(result.state.focusedId).toBe('a');
    expect(result.focusChange).toBeNull();
  });

  it('resets the pending timer when going off-grid', () => {
    const state: DwellState = {
      pendingId: 'b',
      pendingSince: 500,
      focusedId: 'a',
    };
    const result = processGazeTick(state, null, 1000);
    expect(result.state.pendingId).toBeNull();
    expect(result.state.pendingSince).toBe(0);
    expect(result.state.focusedId).toBe('a'); // latch holds
  });
});

describe('processGazeTick — dwell timer', () => {
  it('starts the pending timer the first time a card is seen', () => {
    const result = processGazeTick(initialDwellState, 'a', 1000);
    expect(result.state.pendingId).toBe('a');
    expect(result.state.pendingSince).toBe(1000);
    expect(result.focusChange).toBeNull();
  });

  it('does NOT promote focus before dwell elapses', () => {
    const start: DwellState = { pendingId: 'a', pendingSince: 1000, focusedId: null };
    const result = processGazeTick(start, 'a', 1000 + DEFAULT_DWELL_MS - 1);
    expect(result.focusChange).toBeNull();
    expect(result.state.focusedId).toBeNull();
  });

  it('promotes focus exactly when dwell elapses', () => {
    const start: DwellState = { pendingId: 'a', pendingSince: 1000, focusedId: null };
    const result = processGazeTick(start, 'a', 1000 + DEFAULT_DWELL_MS);
    expect(result.focusChange).toBe('a');
    expect(result.state.focusedId).toBe('a');
  });

  it('emits focusChange exactly once on promotion', () => {
    const start: DwellState = { pendingId: 'a', pendingSince: 1000, focusedId: null };
    const promote = processGazeTick(start, 'a', 1000 + DEFAULT_DWELL_MS);
    const next = processGazeTick(promote.state, 'a', 1000 + DEFAULT_DWELL_MS + 50);
    expect(promote.focusChange).toBe('a');
    expect(next.focusChange).toBeNull();
  });

  it('respects a custom dwellMs', () => {
    const start: DwellState = { pendingId: 'a', pendingSince: 0, focusedId: null };
    const earlier = processGazeTick(start, 'a', 99, 100);
    const at = processGazeTick(start, 'a', 100, 100);
    expect(earlier.focusChange).toBeNull();
    expect(at.focusChange).toBe('a');
  });
});

describe('processGazeTick — switching cards', () => {
  it('resets the dwell timer when looking at a different card', () => {
    const start: DwellState = { pendingId: 'a', pendingSince: 1000, focusedId: null };
    const result = processGazeTick(start, 'b', 1200);
    expect(result.state.pendingId).toBe('b');
    expect(result.state.pendingSince).toBe(1200);
    expect(result.focusChange).toBeNull();
  });

  it('requires a fresh full dwell on the new card', () => {
    let s: DwellState = { pendingId: 'a', pendingSince: 0, focusedId: 'a' };
    s = processGazeTick(s, 'b', 100).state; // start new pending at t=100
    const before = processGazeTick(s, 'b', 100 + DEFAULT_DWELL_MS - 1);
    expect(before.focusChange).toBeNull();
    expect(before.state.focusedId).toBe('a'); // latch keeps old until promotion
    const at = processGazeTick(s, 'b', 100 + DEFAULT_DWELL_MS);
    expect(at.focusChange).toBe('b');
    expect(at.state.focusedId).toBe('b');
  });

  it('does not double-promote when re-fixating the already-focused card', () => {
    const start: DwellState = { pendingId: 'a', pendingSince: 0, focusedId: 'a' };
    const result = processGazeTick(start, 'a', 10_000);
    expect(result.focusChange).toBeNull();
    expect(result.state.focusedId).toBe('a');
  });
});

describe('processGazePoint — integration', () => {
  it('runs hit-test then dwell logic in one call', () => {
    const t0 = 1000;
    let s = initialDwellState;

    // Tick 1: gaze enters card "a" → starts pending timer.
    const r1 = processGazePoint(s, RECTS, 50, 50, t0);
    expect(r1.state.pendingId).toBe('a');
    expect(r1.focusChange).toBeNull();
    s = r1.state;

    // Tick 2: gaze stays in "a" but only 100ms later → still pending.
    const r2 = processGazePoint(s, RECTS, 60, 60, t0 + 100);
    expect(r2.focusChange).toBeNull();
    s = r2.state;

    // Tick 3: gaze still in "a" past dwell threshold → promote.
    const r3 = processGazePoint(s, RECTS, 70, 70, t0 + DEFAULT_DWELL_MS);
    expect(r3.focusChange).toBe('a');
    expect(r3.state.focusedId).toBe('a');
    s = r3.state;

    // Tick 4: gaze drifts off-grid → focus latches.
    const r4 = processGazePoint(s, RECTS, 999, 999, t0 + DEFAULT_DWELL_MS + 50);
    expect(r4.state.focusedId).toBe('a');
    expect(r4.focusChange).toBeNull();
    s = r4.state;

    // Tick 5: gaze enters card "b" → new pending.
    const r5 = processGazePoint(s, RECTS, 150, 50, t0 + DEFAULT_DWELL_MS + 100);
    expect(r5.state.pendingId).toBe('b');
    expect(r5.focusChange).toBeNull();
    s = r5.state;

    // Tick 6: gaze stays in "b" past dwell → promote to b.
    const r6 = processGazePoint(s, RECTS, 160, 60, t0 + 2 * DEFAULT_DWELL_MS + 100);
    expect(r6.focusChange).toBe('b');
    expect(r6.state.focusedId).toBe('b');
  });

  it('off-grid → off-grid does not change anything observable', () => {
    const s: DwellState = { pendingId: null, pendingSince: 0, focusedId: 'a' };
    const r = processGazePoint(s, RECTS, 999, 999, 5_000);
    expect(r.state).toEqual(s);
    expect(r.focusChange).toBeNull();
  });
});
