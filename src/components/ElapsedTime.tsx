'use client';

import { useEffect, useState } from 'react';
import { formatDurationSeconds } from '@/lib/labels';

/**
 * A value derived from the elapsed time. The caller re-renders only when that value changes, which
 * keeps the workout screen from re-rendering every second. `select` must be stable.
 */
export function useElapsed(startTime: string | undefined, select: (seconds: number) => number): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!startTime) return;
    const startMs = new Date(startTime).getTime();
    const tick = () => setValue(select(Math.max(0, Math.floor((Date.now() - startMs) / 1000))));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [startTime, select]);

  return value;
}

const toSeconds = (seconds: number) => seconds;

export function ElapsedTime({ startTime }: { startTime: string }) {
  return <>{formatDurationSeconds(useElapsed(startTime, toSeconds))}</>;
}