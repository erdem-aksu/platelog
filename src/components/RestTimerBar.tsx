'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, Timer, X } from 'lucide-react';
import { t } from '@/lib/i18n';
import { readAlertPrefs, vibrate } from '@/lib/alert-prefs';
import { formatDurationSeconds } from '@/lib/labels';
import { useVisibleViewport } from '@/lib/use-visible-viewport';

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
    if (!readAlertPrefs().sound) return;
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    const pattern = [
      { freq: 987.77, delay: 0, duration: 0.24, peak: 0.42 },
      { freq: 987.77, delay: 0.2, duration: 0.24, peak: 0.42 },
      { freq: 1318.51, delay: 0.42, duration: 0.42, peak: 0.48 },
    ];

    pattern.forEach(({ freq, delay, duration, peak }) => {
      const start = now + delay;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const harmonicGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 1.5, start);
      harmonicGain.gain.setValueAtTime(0.3, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      harmonic.start(start);
      osc.stop(start + duration + 0.03);
      harmonic.stop(start + duration + 0.03);
    });
  } catch {
    // Audio playback blocked
  }
}

export function playPrChime() {
  try {
    if (!readAlertPrefs().sound) return;
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const notes = [
      { frequency: 523.25, delay: 0, duration: 0.16, peak: 0.28 },
      { frequency: 659.25, delay: 0.1, duration: 0.16, peak: 0.3 },
      { frequency: 783.99, delay: 0.2, duration: 0.18, peak: 0.34 },
      { frequency: 1046.5, delay: 0.31, duration: 0.48, peak: 0.4 },
    ];

    notes.forEach(({ frequency, delay, duration, peak }) => {
      const start = now + delay;
      const oscillator = ctx.createOscillator();
      const octave = ctx.createOscillator();
      const octaveGain = ctx.createGain();
      const gain = ctx.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, start);
      octave.type = 'sine';
      octave.frequency.setValueAtTime(frequency * 2, start);
      octaveGain.gain.setValueAtTime(0.22, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain);
      octave.connect(octaveGain);
      octaveGain.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start);
      octave.start(start);
      oscillator.stop(start + duration + 0.03);
      octave.stop(start + duration + 0.03);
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
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const { keyboardInset } = useVisibleViewport();
  const finishedRef = useRef(false);
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  useEffect(() => {
    setPortalRoot(document.body);
  }, []);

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
          vibrate([220, 100, 220]);
          try {
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              new Notification(t('Dinlenme Bitti!'), {
                body: t('Yeni sete geçebilirsin.'),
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

  useEffect(() => {
    if (!endsAt || remaining > 0) return;
    const dismissTimer = window.setTimeout(() => {
      onDismissRef.current();
    }, 1800);
    return () => window.clearTimeout(dismissTimer);
  }, [endsAt, remaining]);

  if (!endsAt || !portalRoot) return null;

  const safeTotal = Math.max(1, totalSeconds);
  const progress = remaining > 0 ? Math.min(100, Math.max(0, (remaining / safeTotal) * 100)) : 0;
  const isFinished = remaining <= 0;

  return createPortal(
    <div
      className="fixed left-3 right-3 z-50 mx-auto max-w-lg"
      style={{ bottom: `calc(1rem + ${keyboardInset}px)` }}
    >
      <div
        className={`overflow-hidden rounded-2xl border shadow-2xl transition-colors ${
          isFinished
            ? 'border-emerald-500/60 bg-emerald-500/20'
            : 'border-strong bg-card/95'
        }`}
      >
        <div className="h-1 w-full bg-subtle">
          <div
            className={`h-full w-full origin-left transition-transform duration-300 ${
              isFinished ? 'bg-emerald-500' : 'bg-accent'
            }`}
            style={{ transform: `scaleX(${isFinished ? 1 : progress / 100})` }}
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
                {isFinished ? t('Dinlenme Tamamlandı') : t('Dinlenme Sayacı')}
              </div>
              <div className="font-mono text-2xl font-bold text-fg">
                {isFinished ? t('HAZIR!') : formatDurationSeconds(remaining)}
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
              {isFinished ? t('Kapat') : t('Geç')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    portalRoot
  );
}
