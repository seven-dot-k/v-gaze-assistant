export type Rect = {
  id: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
};

export type DwellState = {
  pendingId: string | null;
  pendingSince: number;
  focusedId: string | null;
};

export type DwellResult = {
  state: DwellState;
  focusChange: string | null; // non-null only on the tick that promotes focus
};

export const DEFAULT_DWELL_MS = 300;
export const DEFAULT_TICK_HZ = 10;

export const initialDwellState: DwellState = {
  pendingId: null,
  pendingSince: 0,
  focusedId: null,
};

/** First card whose rect contains the point, or null. Order = visual priority. */
export function findHit(rects: readonly Rect[], x: number, y: number): string | null {
  for (const r of rects) {
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
      return r.id;
    }
  }
  return null;
}

/**
 * Pure throttle check: have enough ms passed since the last accepted tick?
 * Returns true if this tick should be processed.
 */
export function shouldAcceptTick(lastTickMs: number, nowMs: number, hz = DEFAULT_TICK_HZ): boolean {
  return nowMs - lastTickMs >= 1000 / hz;
}

/**
 * Apply one gaze tick. Pure — caller owns time and state.
 *
 * Latch behavior:
 *  - If gaze hits no card (`hitId === null`), focus does NOT clear and the
 *    pending timer resets. Looking off-grid is a no-op.
 *  - A different `hitId` resets the pending timer.
 *  - When the same `hitId` has been pending for >= dwellMs, focus is promoted
 *    to it. `focusChange` is returned exactly once on that promotion tick.
 *  - Re-promotion of the already-focused card does NOT emit `focusChange`.
 */
export function processGazeTick(
  state: DwellState,
  hitId: string | null,
  nowMs: number,
  dwellMs = DEFAULT_DWELL_MS,
): DwellResult {
  if (hitId === null) {
    return {
      state: { ...state, pendingId: null, pendingSince: 0 },
      focusChange: null,
    };
  }

  if (state.pendingId !== hitId) {
    return {
      state: { ...state, pendingId: hitId, pendingSince: nowMs },
      focusChange: null,
    };
  }

  if (nowMs - state.pendingSince < dwellMs) {
    return { state, focusChange: null };
  }

  if (state.focusedId === hitId) {
    return { state, focusChange: null };
  }

  return {
    state: { ...state, focusedId: hitId },
    focusChange: hitId,
  };
}

/** Convenience wrapper for callers that have raw gaze coordinates + rects. */
export function processGazePoint(
  state: DwellState,
  rects: readonly Rect[],
  x: number,
  y: number,
  nowMs: number,
  dwellMs = DEFAULT_DWELL_MS,
): DwellResult {
  return processGazeTick(state, findHit(rects, x, y), nowMs, dwellMs);
}
