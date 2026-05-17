'use client';

import dynamic from 'next/dynamic';
import { useGaze } from './GazeProvider';
import { Button } from '@/components/ui/button';

const WebGazerInner = dynamic(
  () => import('./WebGazerInner').then((m) => ({ default: m.WebGazerInner })),
  { ssr: false },
);

const GazeCalibration = dynamic(
  () => import('./GazeCalibration').then((m) => ({ default: m.GazeCalibration })),
  { ssr: false },
);

export function GazeMount() {
  const { permissionState, trackerState, trackerError } = useGaze();

  const retry = () => window.__glassStartWebGazer?.();

  return (
    <>
      <WebGazerInner />
      <GazeCalibration />

      {trackerState === 'starting' ? (
        <div className="pointer-events-none fixed bottom-3 right-3 z-30 rounded-md border bg-background/90 px-3 py-2 text-xs text-muted-foreground shadow">
          Starting eye tracker…
        </div>
      ) : null}

      {trackerState === 'failed' ? (
        <div className="fixed bottom-3 right-3 z-30 flex max-w-xs flex-col gap-2 rounded-md border bg-background/95 px-3 py-2 text-xs shadow">
          <div className="font-medium">
            {permissionState === 'denied'
              ? 'Camera unavailable'
              : 'Eye tracker failed to start'}
          </div>
          {trackerError ? (
            <div className="text-muted-foreground break-words">{trackerError}</div>
          ) : null}
          <div className="text-muted-foreground">
            {permissionState === 'denied'
              ? 'Click cards to select, or grant camera access and retry.'
              : 'Click cards to select, or try again.'}
          </div>
          <Button type="button" size="sm" variant="outline" onClick={retry}>
            Retry
          </Button>
        </div>
      ) : null}
    </>
  );
}
