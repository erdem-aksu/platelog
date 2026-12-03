'use client';

import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Timer, X } from 'lucide-react';
import { formatDurationSeconds } from '@/lib/labels';

interface RestTimerBarProps {
  endsAt: number | null;
  totalSeconds: number;
  onAdjust: (deltaSeconds: number) => void;
  onDismiss: () => void;
}

let sharedAudioCtx: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function unlockTimerAudio() {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // ignore audio unlock errors
  }
}

export function playTimerChime() {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    [880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.25, now + idx * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.28);
    });
  } catch {
    // Audio playback blocked
  }
}

export function RestTimerBar({
  endsAt,
  totalSeconds,
  onAdjust,
  onDismiss,
}: RestTimerBarProps) {
  const [remaining, setRemaining] = useState<number>(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (!endsAt) {
      setRemaining(0);
      finishedRef.current = false;
      return;
    }

    finishedRef.current = false;
    const tick = () => {
      const diff = Math.ceil((endsAt - Date.now()) / 1000);
      if (diff <= 0) {
        setRemaining(0);
        if (!finishedRef.current) {
          finishedRef.current = true;
          playTimerChime();
          try {
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate([220, 100, 220]);
            }
          } catch {
            // ignore
          }
          try {
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              new Notification('Dinlenme Bitti!', {
                body: 'Yeni sete geçebilirsin.',
              });
            }
          } catch {
            // ignore notification error on non-HTTPS
          }
        }
      } else {
        setRemaining(diff);
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  if (!endsAt) return null;

  const safeTotal = Math.max(1, totalSeconds);
  const progress = remaining > 0 ? Math.min(100, Math.max(0, (remaining / safeTotal) * 100)) : 0;
  const isFinished = remaining <= 0;

  return (
    <div className="fixed bottom-4 left-3 right-3 z-50 mx-auto max-w-lg">
      <div
        className={`overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-md transition-colors ${
          isFinished
            ? 'border-emerald-500/60 bg-emerald-500/20'
            : 'border-strong bg-card/95'
        }`}
      >
        <div className="h-1 w-full bg-subtle">
          <div
            className={`h-full transition-all duration-300 ${
              isFinished ? 'bg-emerald-500' : 'bg-accent'
            }`}
            style={{ width: `${isFinished ? 100 : progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                isFinished ? 'bg-emerald-500/20 text-emerald-500' : 'bg-accent-soft text-accent-text'
              }`}
            >
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wide text-muted">
                {isFinished ? 'Dinlenme Tamamlandı' : 'Dinlenme Sayacı'}
              </div>
              <div className="font-mono text-2xl font-bold text-fg">
                {isFinished ? 'HAZIR!' : formatDurationSeconds(remaining)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!isFinished && (
              <>
                <button
                  type="button"
                  onClick={() => onAdjust(-15)}
                  className="flex items-center gap-0.5 rounded-xl border border-line bg-subtle px-2.5 py-2 text-xs font-semibold text-fg active:scale-95"
                >
                  <Minus className="h-3.5 w-3.5" />
                  15s
                </button>
                <button
                  type="button"
                  onClick={() => onAdjust(15)}
                  className="flex items-center gap-0.5 rounded-xl border border-line bg-subtle px-2.5 py-2 text-xs font-semibold text-fg active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  15s
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold active:scale-95 ${
                isFinished ? 'bg-emerald-500 text-white' : 'bg-accent text-white'
              }`}
            >
              <X className="h-3.5 w-3.5" />
              {isFinished ? 'Kapat' : 'Geç'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
