'use client';

import { EyeIcon } from 'lucide-react';

export function PrivacyNotice() {
  return (
    <div className="pointer-events-none flex items-center gap-2 whitespace-nowrap rounded-full border bg-background/80 px-3 py-1 text-xs text-muted-foreground shadow-sm backdrop-blur">
      <EyeIcon size={12} className="opacity-70" />
      <span>Gaze and voice stay on this device — no video or audio leaves your browser.</span>
    </div>
  );
}
