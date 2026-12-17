'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Search, X } from 'lucide-react';
import { ViewportPortal } from '@/components/ViewportPortal';
import { t } from '@/lib/i18n';

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onBarcodeDetected: (barcode: string) => void;
}

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>;
}

export function BarcodeScannerModal({
  open,
  onClose,
  onBarcodeDetected,
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setManualCode('');
      setCameraError(null);
      setCameraActive(false);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let rafId = 0;

    async function startCamera() {
      if (typeof window === 'undefined') return;
      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          t('Tarayıcı kamera erişimi bu bağlantıda kullanılamıyor (HTTP LAN). Barkod numarasını aşağıya elle girebilirsiniz.')
        );
        return;
      }
      if (!DetectorCtor) {
        setCameraError(
          t('Bu tarayıcıda yerleşik kamera barkod okuyucu desteklenmiyor. Barkod numarasını aşağıya elle yazabilirsiniz.')
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
        setCameraError(null);

        const detector = new DetectorCtor({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
        });

        let lastTick = 0;
        const scanLoop = async (ts: number) => {
          if (cancelled) return;
          if (ts - lastTick >= 280 && videoRef.current && videoRef.current.readyState >= 2) {
            lastTick = ts;
            try {
              const results = await detector.detect(videoRef.current);
              const hit = results.find((r) => r.rawValue && r.rawValue.trim().length >= 6);
              if (hit?.rawValue) {
                onBarcodeDetected(hit.rawValue.trim());
                return;
              }
            } catch {
              // ignore transient detect error
            }
          }
          rafId = requestAnimationFrame(scanLoop);
        };
        rafId = requestAnimationFrame(scanLoop);
      } catch {
        setCameraError(
          t('Kamera başlatılamadı (izin verilmedi veya güvenli bağlantı gerekli). Barkodu aşağıya elle girin.')
        );
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
    };
  }, [open, onBarcodeDetected]);

  if (!open) return null;

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = manualCode.replace(/\s+/g, '').trim();
    if (!cleaned) return;
    onBarcodeDetected(cleaned);
  }

  return (
    <ViewportPortal
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      onBackClose={onClose}
    >
      <div className="max-h-[92%] w-full max-w-md overflow-y-auto rounded-t-2xl border border-line bg-card p-4 shadow-xl sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-accent-text" />
            <h3 className="text-base font-semibold text-fg">{t('Barkod Tara / Ara')}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-fg"
            aria-label={t('Kapat')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mb-3 overflow-hidden rounded-xl border border-line bg-subtle">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`aspect-video w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
          />
          {cameraActive && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-24 w-3/4 rounded-lg border-2 border-accent/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
            </div>
          )}
          {!cameraActive && (
            <div className="flex flex-col items-center justify-center px-4 py-6 text-center">
              <Camera className="mb-2 h-7 w-7 text-muted" />
              <p className="text-xs leading-relaxed text-muted">
                {cameraError || t('Kamera hazırlanıyor...')}
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleManualSubmit} className="space-y-2">
          <label className="block text-xs font-medium text-fg-secondary">
            {t('Barkod Numarası (EAN-13 / EAN-8)')}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder={t('Örn: 8690504012345')}
              className="flex-1 rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={!manualCode.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              <Search className="h-4 w-4" />
              {t('Bul')}
            </button>
          </div>
          <p className="text-[11px] text-muted">
            {t('Önce yerel kayıtlı ürünlerde arar, bulunamazsa Open Food Facts Türkiye üzerinden sorgular.')}
          </p>
        </form>
      </div>
    </ViewportPortal>
  );
}
