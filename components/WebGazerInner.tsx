'use client';

import { useEffect, useRef } from 'react';
import Script from 'next/script';
import { useGaze } from './GazeProvider';
import {
  type DwellState,
  type Rect,
  initialDwellState,
  processGazePoint,
  shouldAcceptTick,
} from '@/lib/gaze/dwell-latch';
import '@/lib/gaze/webgazer-types';

export function WebGazerInner() {
  const {
    setPermissionState,
    setCalibrated,
    selectByGaze,
    permissionState,
    setTrackerState,
    setTrackerError,
    enabled,
    debugVisible,
    trackerState,
    resetFocus,
  } = useGaze();

  const lastTickRef = useRef<number>(0);
  const dwellRef = useRef<DwellState>(initialDwellState);
  const rectsRef = useRef<Rect[]>([]);
  const startedRef = useRef<boolean>(false);

  // Recompute card rects on layout changes, cached.
  useEffect(() => {
    const recompute = () => {
      const nodes = document.querySelectorAll<HTMLElement>('[data-card-id]');
      const next: Rect[] = [];
      nodes.forEach((node) => {
        const id = node.dataset.cardId;
        if (!id) return;
        const r = node.getBoundingClientRect();
        next.push({ id, left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      });
      rectsRef.current = next;
    };
    recompute();

    const ro = new ResizeObserver(recompute);
    ro.observe(document.body);
    window.addEventListener('scroll', recompute, { passive: true, capture: true });
    window.addEventListener('resize', recompute, { passive: true });
    const mo = new MutationObserver(recompute);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener('scroll', recompute, true);
      window.removeEventListener('resize', recompute);
    };
  }, []);

  const startTracker = async () => {
    if (startedRef.current) return;
    const wg = window.webgazer;
    if (!wg) {
      setTrackerError('WebGazer script not loaded');
      setTrackerState('failed');
      return;
    }
    startedRef.current = true;
    setTrackerError(null);
    setTrackerState('starting');

    let firstDataSeen = false;
    const markRunningOnce = () => {
      if (firstDataSeen) return;
      firstDataSeen = true;
      setPermissionState('granted');
      setTrackerState('running');
      setTrackerError(null);
    };

    try {
      wg.setRegression('ridge')
        .saveDataAcrossSessions(true)
        .showVideoPreview(debugVisible)
        .showPredictionPoints(debugVisible)
        .showFaceOverlay(debugVisible)
        .showFaceFeedbackBox(debugVisible)
        .setGazeListener((data) => {
          if (!data) return;
          markRunningOnce();
          const now = performance.now();
          if (!shouldAcceptTick(lastTickRef.current, now)) return;
          lastTickRef.current = now;

          const result = processGazePoint(
            dwellRef.current,
            rectsRef.current,
            data.x,
            data.y,
            now,
          );
          dwellRef.current = result.state;
          if (result.focusChange) {
            selectByGaze(result.focusChange);
          }
        });

      // begin() can reject on a non-fatal MediaPipe init step while the gaze
      // loop still spins up via the TFJS fallback. So fire-and-forget: trust
      // the gaze listener, not the promise outcome.
      wg.begin().catch((err) => {
        if (firstDataSeen) return; // tracker is alive; ignore.
        const msg = err instanceof Error ? err.message : String(err);
        console.warn('[glass] WebGazer begin() rejected (deferring to data tick):', err);
        setTrackerError(msg);
      });

      // Confirm via gaze ticks within 5s; otherwise mark failed.
      window.setTimeout(async () => {
        if (firstDataSeen) return;
        startedRef.current = false;
        try {
          const p = await navigator.permissions.query({
            name: 'camera' as PermissionName,
          });
          setPermissionState(p.state === 'denied' ? 'denied' : 'granted');
        } catch {
          /* unsupported */
        }
        setTrackerState('failed');
      }, 5000);
    } catch (err) {
      startedRef.current = false;
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[glass] WebGazer setup threw synchronously:', err);
      setTrackerError(msg);
      setTrackerState('failed');
    }
  };

  // Expose a retry hook via window so the error UI can trigger it without prop drilling.
  useEffect(() => {
    window.__glassStartWebGazer = startTracker;
    return () => {
      delete window.__glassStartWebGazer;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track latest `enabled` for handleScriptReady, which Next/Script may invoke
  // long after mount with a stale closure if the script load is slow.
  const enabledRef = useRef(enabled);
  useEffect(() => {
    enabledRef.current = enabled;
  });

  const handleScriptReady = () => {
    if (!enabledRef.current) return;
    startTracker();
  };

  // Drive start / pause / resume from the action-bar toggle. We hold off the
  // first begin() (and therefore the camera prompt) until the user opts in.
  useEffect(() => {
    const wg = window.webgazer;
    if (!wg) return;
    if (enabled) {
      if (startedRef.current) {
        try {
          wg.resume();
        } catch {
          /* ignore */
        }
      } else {
        startTracker();
      }
    } else if (startedRef.current) {
      try {
        wg.pause();
      } catch {
        /* ignore */
      }
      resetFocus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, resetFocus]);

  // Live toggle of WebGazer's debug visualizations. Bypass showVideoPreview()
  // and call the four primitives directly: showVideoPreview(false) sets
  // params.showVideo=false internally, and a subsequent showVideoPreview(true)
  // ANDs with that stale flag (`true && params.showVideo`) so the video never
  // reappears. Setting each param explicitly avoids the AND.
  useEffect(() => {
    const wg = window.webgazer;
    if (!wg || trackerState !== 'running') return;
    try {
      wg.showVideo(debugVisible)
        .showPredictionPoints(debugVisible)
        .showFaceOverlay(debugVisible)
        .showFaceFeedbackBox(debugVisible);
    } catch {
      /* ignore */
    }
  }, [debugVisible, trackerState]);

  // Pick up persisted calibration flag once camera is granted.
  useEffect(() => {
    if (permissionState !== 'granted') return;
    if (typeof window === 'undefined') return;
    if (sessionStorage.getItem('gaze:calibrated') === '1') {
      setCalibrated(true);
    }
  }, [permissionState, setCalibrated]);

  // Release the camera cleanly on unload — matches WebGazer's official demo.
  // Without this, a hard reload can leave the stream in a zombie state and
  // the next begin() fails with "No stream" because getUserMedia rejects.
  useEffect(() => {
    const cleanup = () => {
      try {
        window.webgazer?.end();
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('beforeunload', cleanup);
    return () => window.removeEventListener('beforeunload', cleanup);
  }, []);

  // Passive training, scoped to elements where gaze ≈ click target.
  //   - Result cards (`[data-card-id]`): user is looking at the card to focus it.
  //   - Calibration dots: explicit, handled by GazeCalibration.
  // We deliberately skip generic clicks (recalibrate button, chat input, links
  // in the corner) since those click points are not where the user was gazing.
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const wg = window.webgazer;
      if (!wg) return;
      const target = e.target as Element | null;
      if (!target?.closest?.('[data-card-id]')) return;
      try {
        wg.recordScreenPosition(e.clientX, e.clientY, 'click');
      } catch {
        /* ignore */
      }
    };
    document.addEventListener('click', handler, true);
    return () => document.removeEventListener('click', handler, true);
  }, []);

  return (
    <Script
      src="/webgazer/webgazer.js"
      strategy="lazyOnload"
      onReady={handleScriptReady}
      onLoad={handleScriptReady}
    />
  );
}
