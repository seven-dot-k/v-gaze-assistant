'use client';

import { useEffect, useState } from 'react';
import { useGaze } from './GazeProvider';
import { Button } from '@/components/ui/button';

const POINTS = [
  { id: 'tl', x: '8%', y: '10%' },
  { id: 'tc', x: '50%', y: '10%' },
  { id: 'tr', x: '92%', y: '10%' },
  { id: 'ml', x: '8%', y: '50%' },
  { id: 'c', x: '50%', y: '50%' },
  { id: 'mr', x: '92%', y: '50%' },
  { id: 'bl', x: '8%', y: '90%' },
  { id: 'bc', x: '50%', y: '90%' },
  { id: 'br', x: '92%', y: '90%' },
] as const;

const CLICKS_PER_POINT = 5;

export function GazeCalibration() {
  const { permissionState, trackerState, calibrated, setCalibrated, recalibrateNonce } =
    useGaze();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [active, setActive] = useState(0);

  // Reset progress whenever the user requests a recalibration.
  useEffect(() => {
    setCounts({});
    setActive(0);
  }, [recalibrateNonce]);

  if (permissionState !== 'granted') return null;
  if (trackerState !== 'running') return null;
  if (calibrated) return null;

  const finish = () => {
    sessionStorage.setItem('gaze:calibrated', '1');
    setCalibrated(true);
  };

  const handleClick = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    if (typeof window !== 'undefined' && window.webgazer) {
      window.webgazer.recordScreenPosition(e.clientX, e.clientY, 'click');
    }
    setCounts((prev) => {
      const next = { ...prev, [id]: (prev[id] ?? 0) + 1 };
      const reachedMax = (next[id] ?? 0) >= CLICKS_PER_POINT;
      if (reachedMax) {
        const nextIdx = active + 1;
        if (nextIdx >= POINTS.length) {
          setTimeout(finish, 50);
        } else {
          setActive(nextIdx);
        }
      }
      return next;
    });
  };

  const totalDone = POINTS.filter((p) => (counts[p.id] ?? 0) >= CLICKS_PER_POINT).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Eye gaze calibration"
      className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm"
    >
      <div className="pointer-events-none absolute left-1/2 top-6 -translate-x-1/2 px-4 text-center text-sm">
        <p className="font-medium">Calibrate eye gaze</p>
        <p className="text-muted-foreground">
          Click each green dot {CLICKS_PER_POINT}× while looking directly at it. ({totalDone}/
          {POINTS.length} complete)
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Keep your head still and lighting bright on your face.
        </p>
      </div>

      {POINTS.map((p, i) => {
        const count = counts[p.id] ?? 0;
        const done = count >= CLICKS_PER_POINT;
        const isActive = i === active;
        return (
          <button
            key={p.id}
            type="button"
            onClick={(e) => handleClick(p.id, e)}
            disabled={done}
            style={{ left: p.x, top: p.y }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition ${
              done
                ? 'h-6 w-6 bg-emerald-500/40'
                : isActive
                  ? 'h-8 w-8 animate-pulse bg-emerald-500 shadow-[0_0_24px_4px_rgba(16,185,129,0.6)]'
                  : 'h-6 w-6 bg-emerald-500/30'
            }`}
            aria-label={`Calibration point ${p.id} (${count}/${CLICKS_PER_POINT})`}
          />
        );
      })}

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
        <Button type="button" variant="ghost" onClick={finish}>
          Skip
        </Button>
      </div>
    </div>
  );
}
