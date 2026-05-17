'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

export type PermissionState = 'unknown' | 'granted' | 'denied';
export type TrackerState = 'idle' | 'starting' | 'running' | 'failed';
export type SelectionSource = 'gaze' | 'click';

type GazeContextValue = {
  focusedCardId: string | null;
  selectionSource: SelectionSource | null;
  permissionState: PermissionState;
  trackerState: TrackerState;
  trackerError: string | null;
  calibrated: boolean;
  enabled: boolean;
  debugVisible: boolean;
  register: (id: string, ref: RefObject<HTMLElement | null>) => void;
  unregister: (id: string) => void;
  selectManually: (id: string | null) => void;
  selectByGaze: (id: string) => void;
  resetFocus: () => void;
  requestRecalibrate: () => void | Promise<void>;
  recalibrateNonce: number;
  setPermissionState: (s: PermissionState) => void;
  setTrackerState: (s: TrackerState) => void;
  setTrackerError: (msg: string | null) => void;
  setCalibrated: (c: boolean) => void;
  setEnabled: (b: boolean) => void;
  setDebugVisible: (b: boolean) => void;
};

const GazeContext = createContext<GazeContextValue | null>(null);

export function useGaze(): GazeContextValue {
  const ctx = useContext(GazeContext);
  if (!ctx) throw new Error('useGaze must be used inside <GazeProvider>');
  return ctx;
}

export function GazeProvider({ children }: { children: ReactNode }) {
  const [focusedCardId, setFocusedCardId] = useState<string | null>(null);
  const [selectionSource, setSelectionSource] = useState<SelectionSource | null>(null);
  const [permissionState, setPermissionState] = useState<PermissionState>('unknown');
  const [trackerState, setTrackerState] = useState<TrackerState>('idle');
  const [trackerError, setTrackerError] = useState<string | null>(null);
  const [calibrated, setCalibrated] = useState<boolean>(false);
  const [recalibrateNonce, setRecalibrateNonce] = useState<number>(0);
  // Default off so we don't request camera permission on first paint — the user
  // opts in via the action bar.
  const [enabled, setEnabled] = useState<boolean>(false);
  const [debugVisible, setDebugVisible] = useState<boolean>(false);

  // Honor ?gaze-debug=1 as an initial value, but only after mount — reading
  // window.location during render would diverge from SSR and trip hydration.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('gaze-debug') === '1') {
      setDebugVisible(true);
    }
  }, []);
  const registry = useRef<Map<string, RefObject<HTMLElement | null>>>(new Map());

  const register = useCallback((id: string, ref: RefObject<HTMLElement | null>) => {
    registry.current.set(id, ref);
  }, []);

  const unregister = useCallback((id: string) => {
    registry.current.delete(id);
  }, []);

  const selectManually = useCallback((id: string | null) => {
    setFocusedCardId(id);
    setSelectionSource(id ? 'click' : null);
  }, []);

  const selectByGaze = useCallback((id: string) => {
    setFocusedCardId(id);
    setSelectionSource('gaze');
  }, []);

  const resetFocus = useCallback(() => {
    setFocusedCardId(null);
    setSelectionSource(null);
  }, []);

  // Reset training and recalibrate, per WebGazer's documented API:
  // clearData() empties localforage and re-inits each regression module. The
  // gaze listener stays attached. Predictions will resume after the first ~9
  // click samples from the calibration overlay land, so the dot is briefly
  // frozen at its last position (covered by the overlay anyway).
  const requestRecalibrate = useCallback(async () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('gaze:calibrated');
      try {
        await window.webgazer?.clearData?.();
      } catch {
        /* ignore */
      }
    }
    setCalibrated(false);
    setRecalibrateNonce((n) => n + 1);
    // Surface the camera + face overlay during recalibration so the user can
    // see whether their face is well-framed for the dots they're about to click.
    setDebugVisible(true);
  }, []);

  const value = useMemo<GazeContextValue>(
    () => ({
      focusedCardId,
      selectionSource,
      permissionState,
      trackerState,
      trackerError,
      calibrated,
      enabled,
      debugVisible,
      register,
      unregister,
      selectManually,
      selectByGaze,
      resetFocus,
      requestRecalibrate,
      recalibrateNonce,
      setPermissionState,
      setTrackerState,
      setTrackerError,
      setCalibrated,
      setEnabled,
      setDebugVisible,
    }),
    [
      focusedCardId,
      selectionSource,
      permissionState,
      trackerState,
      trackerError,
      calibrated,
      enabled,
      debugVisible,
      recalibrateNonce,
      register,
      unregister,
      selectManually,
      selectByGaze,
      resetFocus,
      requestRecalibrate,
    ],
  );

  return <GazeContext.Provider value={value}>{children}</GazeContext.Provider>;
}
