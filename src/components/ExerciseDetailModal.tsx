'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BarChart3,
  Camera,
  Check,
  Dumbbell,
  Edit3,
  History,
  ImagePlus,
  ListOrdered,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  Video,
  X,
} from 'lucide-react';
import { useDialog } from '@/components/DialogProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import {
  EXERCISE_TYPE_LABELS,
  equipmentLabel,
  formatKg,
  formatDateTime,
  getWorkingSetNumbers,
  muscleLabel,
} from '@/lib/labels';
import type { ExerciseStats, ExerciseTemplate, WorkoutSet } from '@/lib/types';
import { apiFetch, IS_BROWSER_STORAGE } from '@/lib/api-client';
import { localeTag, t } from '@/lib/i18n';

export type ExerciseDetailTab = 'guide' | 'history' | 'stats';

interface ExerciseDetailModalProps {
  exerciseId: string | null;
  profileId: string;
  initialTab?: ExerciseDetailTab;
  onClose: () => void;
  onUpdated?: (updated: ExerciseTemplate) => void;
  onDeleted?: (deletedId: string) => void;
}

interface HistoryEntry {
  workout_id: string;
  workout_title: string;
  start_time: string;
  notes: string | null;
  sets: WorkoutSet[];
}

type StatsChartMetric = 'weight' | 'e1rm' | 'volume' | 'reps';

function formatShortDate(iso: string | null): string {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat(localeTag(), {
      day: 'numeric',
      month: 'short',
      year: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function formatAxisDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(localeTag(), {
      day: 'numeric',
      month: 'short',
    }).format(new Date(iso));
  } catch {
    return iso.slice(5, 10);
  }
}

function formatVolumeCompact(kg: number): string {
  if (kg >= 10000) return `${(kg / 1000).toFixed(1).replace(/\.0$/, '')} t`;
  return `${formatKg(Math.round(kg))} kg`;
}

export function ExerciseDetailModal({
  exerciseId,
  profileId,
  initialTab = 'guide',
  onClose,
  onUpdated,
  onDeleted,
}: ExerciseDetailModalProps) {
  const { confirm, toast } = useDialog();
  const [exercise, setExercise] = useState<ExerciseTemplate | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [stats, setStats] = useState<ExerciseStats | null>(null);
  const [chartMetric, setChartMetric] = useState<StatsChartMetric>('weight');
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<ExerciseDetailTab>(initialTab);
  const [editing, setEditing] = useState(false);
  const [descInput, setDescInput] = useState('');
  const [instInput, setInstInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [thumbnailPickerOpen, setThumbnailPickerOpen] = useState(false);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const thumbnailVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!exerciseId) return;
    setTab(initialTab);
    setSelectedPointIdx(null);
    setLoading(true);
    setEditing(false);
    setVideoFailed(false);
    setThumbnailPickerOpen(false);
    apiFetch(
      `/api/exercises/${encodeURIComponent(exerciseId)}?profileId=${encodeURIComponent(profileId)}`,
      { cache: 'no-store' }
    )
      .then((r) => r.json())
      .then((data) => {
        if (data.exercise) {
          setExercise(data.exercise);
          setDescInput(data.exercise.description || '');
          setInstInput((data.exercise.instructions || []).join('\n'));
          setHistory(data.history || []);
          setStats(data.stats || null);
          if (data.stats && data.stats.max_weight <= 0 && data.stats.total_reps > 0) {
            setChartMetric('reps');
          } else {
            setChartMetric('weight');
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [exerciseId, profileId, initialTab]);

  const progressPoints = useMemo(() => {
    if (!stats?.sessions || stats.sessions.length === 0) return [];
    return stats.sessions
      .map((s) => {
        const value =
          chartMetric === 'weight'
            ? s.max_weight
            : chartMetric === 'e1rm'
              ? s.max_e1rm
              : chartMetric === 'volume'
                ? s.session_volume
                : s.total_reps;
        return {
          workoutId: s.workout_id,
          workoutTitle: s.workout_title,
          startTime: s.start_time,
          dateLabel: formatAxisDate(s.start_time),
          fullDate: formatShortDate(s.start_time),
          value,
        };
      })
      .filter((p) => p.value > 0);
  }, [stats, chartMetric]);

  const sessionComparison = useMemo(() => {
    if (!stats?.sessions || stats.sessions.length < 2) return null;
    const latest = stats.sessions[stats.sessions.length - 1];
    const prev = stats.sessions[stats.sessions.length - 2];
    return {
      latest,
      prev,
      weightDiff: Math.round((latest.max_weight - prev.max_weight) * 100) / 100,
      volumeDiff: Math.round((latest.session_volume - prev.session_volume) * 10) / 10,
      repsDiff: latest.total_reps - prev.total_reps,
    };
  }, [stats]);

  if (!exerciseId) return null;

  const videoSrc = !videoFailed ? exercise?.video_url : null;
  const imgSrc = exercise?.thumbnail_url || null;

  const formatMetricValue = (v: number): string => {
    if (chartMetric === 'reps') return t('{n} tekrar', { n: Math.round(v) });
    return `${formatKg(v)} kg`;
  };

  async function handleSaveGuide() {
    if (!exercise) return;
    setSaving(true);
    try {
      const instructions = instInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiFetch(`/api/exercises/${encodeURIComponent(exercise.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: descInput.trim() || null,
          instructions,
        }),
      });
      const data = await res.json();
      if (data.exercise) {
        setExercise(data.exercise);
        setEditing(false);
        onUpdated?.(data.exercise);
        toast(t('Hareket bilgileri güncellendi.'), 'success');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadMedia(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !exercise) return;

    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const upRes = await apiFetch('/api/exercises/upload', { method: 'POST', body: fd });
      const upData = await upRes.json();
      if (!upRes.ok || !upData.url) {
        toast(upData.error || t('Dosya yüklenemedi.'), 'error');
        return;
      }

      const isVideo = upData.kind === 'video';
      const patchRes = await apiFetch(`/api/exercises/${encodeURIComponent(exercise.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isVideo ? { video_url: upData.url } : { thumbnail_url: upData.url }),
      });
      const patchData = await patchRes.json();
      if (!patchRes.ok || !patchData.exercise) {
        toast(patchData.error || t('Hareket medyası kaydedilemedi.'), 'error');
        return;
      }
      setVideoFailed(false);
      setExercise(patchData.exercise);
      onUpdated?.(patchData.exercise);
      toast(isVideo ? t('Hareket videosu güncellendi.') : t('Hareket görseli güncellendi.'), 'success');
    } catch {
      toast(t('Hareket medyası kaydedilirken bir hata oluştu.'), 'error');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleRemoveMedia(kind: 'image' | 'video') {
    if (!exercise) return;
    setUploadingImage(true);
    try {
      const field = kind === 'image' ? 'thumbnail_url' : 'video_url';
      const res = await apiFetch(`/api/exercises/${encodeURIComponent(exercise.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: null }),
      });
      const data = await res.json();
      if (!res.ok || !data.exercise) {
        toast(data.error || t('Dosya kaldırılamadı.'), 'error');
        return;
      }
      setExercise(data.exercise);
      onUpdated?.(data.exercise);
      toast(kind === 'image' ? t('Hareket görseli kaldırıldı.') : t('Hareket videosu kaldırıldı.'), 'success');
    } catch {
      toast(t('Dosya kaldırılırken bir hata oluştu.'), 'error');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleCaptureVideoThumbnail() {
    const video = thumbnailVideoRef.current;
    const videoUrl = exercise?.video_url;
    if (
      !videoUrl ||
      !(videoUrl.startsWith('/api/uploads/') || videoUrl.startsWith('data:')) ||
      !video
    ) {
      return;
    }
    if (!video.videoWidth || !video.videoHeight) {
      toast(t('Video henüz hazır değil. Biraz bekleyip tekrar deneyin.'), 'warning');
      return;
    }

    setUploadingImage(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (!context) {
        toast(t('Video karesi alınamadı.'), 'error');
        return;
      }
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9)
      );
      if (!blob) {
        toast(t('Video karesi görsele dönüştürülemedi.'), 'error');
        return;
      }

      const formData = new FormData();
      formData.append('file', new File([blob], 'exercise-thumbnail.jpg', { type: 'image/jpeg' }));
      const uploadRes = await apiFetch('/api/exercises/upload', {
        method: 'POST',
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData.url) {
        toast(uploadData.error || t('Küçük resim kaydedilemedi.'), 'error');
        return;
      }

      const patchRes = await apiFetch(`/api/exercises/${encodeURIComponent(exercise.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thumbnail_url: uploadData.url }),
      });
      const patchData = await patchRes.json();
      if (!patchRes.ok || !patchData.exercise) {
        toast(patchData.error || t('Küçük resim kaydedilemedi.'), 'error');
        return;
      }
      setExercise(patchData.exercise);
      onUpdated?.(patchData.exercise);
      setThumbnailPickerOpen(false);
      toast(t('Video karesi hareket küçük resmi yapıldı.'), 'success');
    } catch {
      toast(t('Video karesi kaydedilirken bir hata oluştu.'), 'error');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleToggleArchive(explicitNext?: boolean) {
    if (!exercise) return;
    const nextArchived = explicitNext !== undefined ? explicitNext : !exercise.is_archived;
    if (nextArchived && explicitNext === undefined) {
      const ok = await confirm({
        title: t('Hareketi Arşivle / Gizle'),
        message: t('"{title}" hareket kütüphanesinden ve hareket seçiciden gizlenecek. Geçmiş antrenmanların ve istatistiklerin aynen korunur.', { title: exercise.title }),
        confirmLabel: t('Arşivle'),
        tone: 'primary',
      });
      if (!ok) return;
    }

    setArchiving(true);
    try {
      const res = await apiFetch(`/api/exercises/${encodeURIComponent(exercise.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_archived: nextArchived }),
      });
      const data = await res.json();
      if (!res.ok || !data.exercise) {
        toast(data.error || t('İşlem başarısız.'), 'error');
        return;
      }
      setExercise(data.exercise);
      onUpdated?.(data.exercise);
      toast(
        nextArchived
          ? t('Hareket arşivlendi (geçmiş verilerin korundu).')
          : t('Hareket arşivden çıkarıldı.'),
        'info'
      );
      if (nextArchived) {
        onClose();
      }
    } catch {
      toast(t('Arşivleme sırasında bir hata oluştu.'), 'error');
    } finally {
      setArchiving(false);
    }
  }

  async function handleDeleteCustom() {
    if (!exercise || !exercise.is_custom) return;
    const ok = await confirm({
      title: t('Özel Hareketi Sil'),
      message: t('"{title}" özel hareketi kalıcı olarak silinsin mi?', { title: exercise.title }),
      confirmLabel: t('Sil'),
      tone: 'danger',
    });
    if (!ok) return;

    setDeleting(true);
    try {
      const res = await apiFetch(`/api/exercises/${encodeURIComponent(exercise.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        if (!exercise.is_archived && res.status === 400) {
          const archiveInstead = await confirm({
            title: t('Geçmişte Kullanılmış'),
            message:
              t('Bu özel hareket bir rutinde veya geçmiş antrenmanda kayıtlı olduğu için silinemiyor. Geçmişini bozmadan kütüphaneden gizlemek (arşivlemek) ister misin?'),
            confirmLabel: t('Arşivle / Gizle'),
            tone: 'primary',
          });
          if (archiveInstead) {
            await handleToggleArchive(true);
          }
          return;
        }
        toast(data.error || t('Hareket silinemedi.'), 'error');
        return;
      }
      toast(t('Özel hareket silindi.'), 'info');
      onDeleted?.(exercise.id);
      onClose();
    } catch {
      toast(t('Hareket silinirken bir hata oluştu.'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <ViewportPortal
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center"
        onClick={onClose}
        onBackClose={onClose}
      >
        <div
          className="flex max-h-[92%] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-line bg-card sm:rounded-3xl"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="min-w-0 pr-3">
            <h2 className="truncate text-lg font-bold text-fg">
              {exercise?.title || t('Yükleniyor...')}
            </h2>
            {exercise && (
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-md bg-accent-soft px-2 py-0.5 font-medium text-accent-text">
                  {muscleLabel(exercise.primary_muscle_group)}
                </span>
                <span className="rounded-md bg-subtle px-2 py-0.5 text-fg-secondary">
                  {equipmentLabel(exercise.equipment)}
                </span>
                <span className="rounded-md bg-subtle px-2 py-0.5 text-muted">
                  {t(EXERCISE_TYPE_LABELS[exercise.type] || exercise.type)}
                </span>
                {exercise.is_custom && (
                  <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-emerald-500">
                    {t('Özel')}
                  </span>
                )}
                {exercise.is_archived && (
                  <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-amber-500">
                    {t('Arşivli')}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {exercise && (
              <button
                type="button"
                disabled={archiving}
                onClick={() => handleToggleArchive()}
                className={`rounded-full p-2 disabled:opacity-50 ${
                  exercise.is_archived
                    ? 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                    : 'bg-subtle text-fg-secondary hover:text-amber-500'
                }`}
                title={exercise.is_archived ? t('Arşivden Çıkar') : t('Arşivle / Gizle')}
                aria-label={exercise.is_archived ? t('Arşivden Çıkar') : t('Arşivle / Gizle')}
              >
                {exercise.is_archived ? (
                  <ArchiveRestore className="h-4 w-4" />
                ) : (
                  <Archive className="h-4 w-4" />
                )}
              </button>
            )}
            {exercise?.is_custom && (
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteCustom}
                className="rounded-full bg-red-500/15 p-2 text-red-500 hover:bg-red-500/25 disabled:opacity-50"
                title={t('Özel Hareketi Sil')}
                aria-label={t('Özel Hareketi Sil')}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-subtle p-2 text-fg-secondary hover:text-fg"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-sm text-muted">{t('Hareket bilgileri yükleniyor...')}</div>
          ) : exercise ? (
            <>
              <div className="relative overflow-hidden rounded-2xl border border-line bg-white">
                {videoSrc ? (
                  <video
                    key={videoSrc}
                    src={videoSrc}
                    poster={imgSrc || undefined}
                    autoPlay
                    loop
                    muted
                    playsInline
                    disablePictureInPicture
                    onError={() => setVideoFailed(true)}
                    className="pointer-events-none max-h-60 w-full object-contain bg-white select-none"
                  />
                ) : imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={exercise.title}
                    className="max-h-56 w-full object-contain bg-white"
                  />
                ) : (
                  <div className="flex h-36 flex-col items-center justify-center gap-2 bg-subtle text-muted">
                    <Dumbbell className="h-8 w-8" />
                    <span className="text-xs">{t('Görsel / video mevcut değil')}</span>
                  </div>
                )}

              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => imageInputRef.current?.click()}
                  className="rounded-lg bg-subtle px-2.5 py-2 text-[11px] font-semibold text-fg disabled:opacity-50"
                >
                  {imgSrc ? t('Görsel Değiştir') : t('Görsel Ekle')}
                </button>
                {exercise.thumbnail_url && (
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={() => handleRemoveMedia('image')}
                    className="rounded-lg bg-subtle px-2.5 py-2 text-[11px] font-semibold text-red-500 disabled:opacity-50"
                  >
                    {t('Görseli Kaldır')}
                  </button>
                )}
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => videoInputRef.current?.click()}
                  title={t('Video ekle (maks {n} MB)', { n: IS_BROWSER_STORAGE ? '8' : '50' })}
                  className="rounded-lg bg-subtle px-2.5 py-2 text-[11px] font-semibold text-fg disabled:opacity-50"
                >
                  {exercise.video_url ? t('Video Değiştir') : t('Video Ekle')}
                </button>
                {exercise.video_url && (
                  <>
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => setThumbnailPickerOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-2 text-[11px] font-semibold text-accent-text disabled:opacity-50"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {t('Küçük resmi seç')}
                    </button>
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => handleRemoveMedia('video')}
                      className="rounded-lg bg-subtle px-2.5 py-2 text-[11px] font-semibold text-red-500 disabled:opacity-50"
                    >
                      {t('Videoyu Kaldır')}
                    </button>
                  </>
                )}
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleUploadMedia}
                  className="hidden"
                />
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  onChange={handleUploadMedia}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-3 gap-1 rounded-xl bg-subtle p-1">
                <button
                  type="button"
                  onClick={() => setTab('guide')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    tab === 'guide' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
                  }`}
                >
                  <ListOrdered className="h-3.5 w-3.5" />
                  {t('Talimatlar')}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('history')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    tab === 'history' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  {t('Geçmiş ({n})', { n: history.length })}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('stats')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    tab === 'stats' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  {t('İstatistik')}
                </button>
              </div>

              {tab === 'guide' && (
                <div className="space-y-3">
                  {exercise.secondary_muscle_groups.length > 0 && (
                    <div className="text-xs text-muted">
                      <span className="font-medium text-fg-secondary">{t('İkincil Kaslar:')} </span>
                      {exercise.secondary_muscle_groups.map(muscleLabel).join(', ')}
                    </div>
                  )}

                  {editing ? (
                    <div className="space-y-3 rounded-2xl border border-line bg-subtle p-4">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-fg-secondary">
                          {t('Kısa Açıklama / Form İpucu')}
                        </label>
                        <textarea
                          rows={2}
                          value={descInput}
                          onChange={(e) => setDescInput(e.target.value)}
                          placeholder={t('Örn: Dirsekler 45° gövdeye yakın, kontrollü nefes...')}
                          className="w-full rounded-xl border border-line bg-input px-3 py-2 text-sm text-fg outline-none focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-fg-secondary">
                          {t('Adım Adım Talimatlar (Her satır bir adım)')}
                        </label>
                        <textarea
                          rows={5}
                          value={instInput}
                          onChange={(e) => setInstInput(e.target.value)}
                          placeholder={t('1. Adım...')}
                          className="w-full rounded-xl border border-line bg-input px-3 py-2 text-sm text-fg outline-none focus:border-accent"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(false)}
                          className="rounded-xl bg-card px-3 py-2 text-xs font-semibold text-fg-secondary"
                        >
                          {t('İptal')}
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleSaveGuide}
                          className="inline-flex items-center gap-1 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {saving ? t('Kaydediliyor...') : t('Kaydet')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-2xl border border-line bg-subtle/60 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                          {t('Yapılış Talimatları')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditing(true)}
                          className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-text"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          {t('Düzenle')}
                        </button>
                      </div>

                      {exercise.description && (
                        <p className="whitespace-pre-line rounded-xl border border-line bg-card p-3 text-sm text-fg">
                          {exercise.description}
                        </p>
                      )}

                      {exercise.instructions.length > 0 ? (
                        <ol className="space-y-2">
                          {exercise.instructions.map((step, i) => (
                            <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-fg-secondary">
                              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-bold text-accent-text">
                                {i + 1}
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      ) : !exercise.description ? (
                        <p className="text-xs text-muted">
                          {t('Bu hareket için kayıtlı talimat yok. "Düzenle" ile kendi notunu veya adımları ekleyebilirsin.')}
                        </p>
                      ) : null}
                    </div>
                  )}
                </div>
              )}

              {tab === 'history' && (
                <div className="space-y-2.5">
                  {history.length === 0 ? (
                    <div className="rounded-2xl border border-line bg-subtle p-6 text-center text-xs text-muted">
                      {t('Bu profilde henüz kayıtlı geçmiş yok.')}
                    </div>
                  ) : (
                    history.map((h) => (
                      <div
                        key={h.workout_id}
                        className="rounded-2xl border border-line bg-subtle/60 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="truncate text-sm font-semibold text-fg">
                            {h.workout_title}
                          </div>
                          <div className="shrink-0 text-[11px] text-muted">
                            {formatDateTime(h.start_time)}
                          </div>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(() => {
                            const workingNums = getWorkingSetNumbers(h.sets);
                            return h.sets.map((s, idx) => (
                              <span
                                key={idx}
                                className="rounded-lg border border-line bg-card px-2.5 py-1 text-xs text-fg-secondary"
                              >
                                {s.type === 'warmup' ? `${t('Isınma')}: ` : `${t('set_no::{n}.', { n: workingNums[idx] })} `}
                                {s.weight_kg !== null ? `${formatKg(s.weight_kg)} kg` : ''}
                                {s.weight_kg !== null && s.reps !== null ? ' × ' : ''}
                                {s.reps !== null ? t('{n} tek.', { n: s.reps }) : ''}
                                {s.duration_seconds !== null ? t('{n} sn', { n: s.duration_seconds }) : ''}
                              </span>
                            ));
                          })()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'stats' && (
                <div className="space-y-3.5">
                  {!stats || stats.total_sessions === 0 ? (
                    <div className="rounded-2xl border border-line bg-subtle p-6 text-center text-xs text-muted">
                      {t('Bu profilde bu hareket için henüz istatistik verisi bulunmuyor.')}
                    </div>
                  ) : (
                    <>
                      {/* 2x2 Personal Records Grid */}
                      {stats.max_weight > 0 && (
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-0.5">
                            <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-amber-500">
                              <Trophy className="h-3 w-3" /> {t('En Ağır Kilo')}
                            </div>
                            <div className="text-base font-extrabold text-fg">
                              {formatKg(stats.max_weight)} kg
                            </div>
                            <div className="text-[10px] text-muted">
                              {formatShortDate(stats.max_weight_date)}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-0.5">
                            <div className="text-[10px] font-bold uppercase text-amber-500">
                              {t('Tahmini 1RM')}
                            </div>
                            <div className="text-base font-extrabold text-fg">
                              {stats.max_e1rm > 0 ? `${formatKg(stats.max_e1rm)} kg` : '-'}
                            </div>
                            <div className="text-[10px] text-muted">
                              {formatShortDate(stats.max_e1rm_date)}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-line bg-subtle/60 p-3 space-y-0.5">
                            <div className="text-[10px] font-bold uppercase text-muted">
                              {t('En İyi Tek Set')}
                            </div>
                            <div className="text-sm font-extrabold text-fg">
                              {stats.best_set_label || '-'}
                            </div>
                            <div className="text-[10px] text-muted">
                              {stats.best_set_volume > 0 ? t('{kg} kg hacim', { kg: formatKg(stats.best_set_volume) }) : '-'}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-line bg-subtle/60 p-3 space-y-0.5">
                            <div className="text-[10px] font-bold uppercase text-muted">
                              {t('En İyi Seans Hacmi')}
                            </div>
                            <div className="text-sm font-extrabold text-fg">
                              {formatKg(stats.best_session_volume)} kg
                            </div>
                            <div className="text-[10px] text-muted">
                              {formatShortDate(stats.best_session_date)}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Cumulative Totals Strip */}
                      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-line bg-subtle/50 p-3 text-center">
                        <div>
                          <div className="text-[10px] uppercase text-muted">{t('Seans')}</div>
                          <div className="text-sm font-extrabold text-fg">{stats.total_sessions}</div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-muted">{t('istatistik::Set')}</div>
                          <div className="text-sm font-extrabold text-fg">{stats.total_sets}</div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-muted">{t('Tekrar')}</div>
                          <div className="text-sm font-extrabold text-fg">{stats.total_reps}</div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-muted">{t('Tonaj')}</div>
                          <div className="text-sm font-extrabold text-accent-text">
                            {stats.total_volume_kg > 0 ? formatVolumeCompact(stats.total_volume_kg) : '-'}
                          </div>
                        </div>
                      </div>

                      {/* Interactive Progression Chart */}
                      <div className="rounded-2xl border border-line bg-subtle/50 p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                            {t('Gelişim Grafiği')}
                          </span>
                          <div className="flex gap-0.5 rounded-lg bg-card p-0.5 border border-line text-[10px]">
                            {(
                              [
                                { id: 'weight', label: 'Max KG' },
                                { id: 'e1rm', label: '1RM' },
                                { id: 'volume', label: t('Hacim') },
                                { id: 'reps', label: t('Tekrar') },
                              ] as const
                            ).map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setChartMetric(m.id);
                                  setSelectedPointIdx(null);
                                }}
                                className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                                  chartMetric === m.id
                                    ? 'bg-accent text-white'
                                    : 'text-muted hover:text-fg'
                                }`}
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {progressPoints.length < 2 ? (
                          <div className="py-5 text-center text-xs text-muted">
                            {t('Grafik için en az 2 seans verisi gerekli.')}
                          </div>
                        ) : (
                          (() => {
                            const vals = progressPoints.map((p) => p.value);
                            const minV = Math.min(...vals);
                            const maxV = Math.max(...vals);
                            const span = maxV - minV || 1;
                            const W = 320;
                            const H = 104;
                            const padX = 14;
                            const padY = 14;

                            const coords = progressPoints.map((p, idx) => {
                              const x =
                                padX +
                                (idx / Math.max(1, progressPoints.length - 1)) * (W - padX * 2);
                              const y =
                                H - padY - ((p.value - minV) / span) * (H - padY * 2);
                              return { x, y, ...p };
                            });

                            const activeIdx =
                              selectedPointIdx !== null && selectedPointIdx < coords.length
                                ? selectedPointIdx
                                : coords.length - 1;
                            const activePoint = coords[activeIdx];
                            const firstVal = coords[0].value;
                            const lastVal = coords[coords.length - 1].value;
                            const totalDelta = Math.round((lastVal - firstVal) * 100) / 100;
                            const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');

                            return (
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between rounded-xl bg-card px-2.5 py-1.5 border border-line text-[11px]">
                                  <span className="font-semibold text-fg">
                                    {activePoint.fullDate}:{' '}
                                    <strong className="text-accent-text">
                                      {formatMetricValue(activePoint.value)}
                                    </strong>
                                  </span>
                                  <span
                                    className={`font-bold ${
                                      totalDelta > 0
                                        ? 'text-emerald-500'
                                        : totalDelta < 0
                                          ? 'text-amber-500'
                                          : 'text-muted'
                                    }`}
                                  >
                                    {totalDelta > 0 ? '+' : ''}
                                    {formatMetricValue(totalDelta)}
                                  </span>
                                </div>

                                <div className="flex justify-between text-[10px] text-muted px-1">
                                  <span>Min: {formatMetricValue(minV)}</span>
                                  <span>Max: {formatMetricValue(maxV)}</span>
                                </div>

                                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-28 overflow-visible">
                                  <polyline
                                    fill="none"
                                    stroke="#0ea5e9"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    points={polyline}
                                  />
                                  {coords.map((c, idx) => {
                                    const isActive = idx === activeIdx;
                                    return (
                                      <g
                                        key={c.workoutId}
                                        onClick={() => setSelectedPointIdx(idx)}
                                        className="cursor-pointer"
                                      >
                                        <circle cx={c.x} cy={c.y} r="11" fill="transparent" />
                                        <circle
                                          cx={c.x}
                                          cy={c.y}
                                          r={isActive ? '5.5' : '3.8'}
                                          fill={isActive ? '#0284c7' : '#0ea5e9'}
                                          stroke="#ffffff"
                                          strokeWidth="1.8"
                                        >
                                          <title>{`${c.fullDate}: ${formatMetricValue(c.value)}`}</title>
                                        </circle>
                                      </g>
                                    );
                                  })}
                                </svg>

                                <div className="flex justify-between text-[10px] text-muted px-1">
                                  <span>{coords[0].dateLabel}</span>
                                  <span className="opacity-70">{t('Detay için noktaya dokun')}</span>
                                  <span>{coords[coords.length - 1].dateLabel}</span>
                                </div>
                              </div>
                            );
                          })()
                        )}
                      </div>

                      {/* Latest vs Previous Session Comparison */}
                      {sessionComparison && (
                        <div className="rounded-2xl border border-line bg-subtle/50 p-3 space-y-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold uppercase tracking-wider text-muted">
                              {t('Son İki Seans Karşılaştırması')}
                            </span>
                            <span className="text-muted">
                              {formatShortDate(sessionComparison.prev.start_time)} →{' '}
                              {formatShortDate(sessionComparison.latest.start_time)}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="rounded-xl bg-card p-2 border border-line">
                              <div className="text-[10px] text-muted">Max KG</div>
                              <div
                                className={`mt-0.5 inline-flex items-center gap-0.5 text-xs font-extrabold ${
                                  sessionComparison.weightDiff > 0
                                    ? 'text-emerald-500'
                                    : sessionComparison.weightDiff < 0
                                      ? 'text-amber-500'
                                      : 'text-fg'
                                }`}
                              >
                                {sessionComparison.weightDiff > 0 && (
                                  <TrendingUp className="h-3 w-3" />
                                )}
                                {sessionComparison.weightDiff < 0 && (
                                  <TrendingDown className="h-3 w-3" />
                                )}
                                {sessionComparison.weightDiff > 0 ? '+' : ''}
                                {formatKg(sessionComparison.weightDiff)} kg
                              </div>
                            </div>
                            <div className="rounded-xl bg-card p-2 border border-line">
                              <div className="text-[10px] text-muted">{t('Hacim')}</div>
                              <div
                                className={`mt-0.5 text-xs font-extrabold ${
                                  sessionComparison.volumeDiff > 0
                                    ? 'text-emerald-500'
                                    : sessionComparison.volumeDiff < 0
                                      ? 'text-amber-500'
                                      : 'text-fg'
                                }`}
                              >
                                {sessionComparison.volumeDiff > 0 ? '+' : ''}
                                {formatKg(sessionComparison.volumeDiff)} kg
                              </div>
                            </div>
                            <div className="rounded-xl bg-card p-2 border border-line">
                              <div className="text-[10px] text-muted">{t('Tekrar')}</div>
                              <div
                                className={`mt-0.5 text-xs font-extrabold ${
                                  sessionComparison.repsDiff > 0
                                    ? 'text-emerald-500'
                                    : sessionComparison.repsDiff < 0
                                      ? 'text-amber-500'
                                      : 'text-fg'
                                }`}
                              >
                                {sessionComparison.repsDiff > 0 ? '+' : ''}
                                {sessionComparison.repsDiff}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
      </ViewportPortal>
      {thumbnailPickerOpen && exercise?.video_url && (
        <ViewportPortal
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4"
          onBackClose={() => setThumbnailPickerOpen(false)}
        >
          <div className="max-h-[92%] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-card p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-fg">{t('Videodan küçük resim seç')}</h3>
              <button
                type="button"
                onClick={() => setThumbnailPickerOpen(false)}
                className="rounded-full bg-subtle p-2 text-fg-secondary"
                aria-label={t('Kapat')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <video
              ref={thumbnailVideoRef}
              src={exercise.video_url}
              controls
              playsInline
              preload="metadata"
              className="max-h-[55%] w-full rounded-xl bg-black"
            />
            <button
              type="button"
              disabled={uploadingImage}
              onClick={handleCaptureVideoThumbnail}
              className="mt-3 w-full rounded-xl bg-accent px-3 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {uploadingImage ? t('Kaydediliyor...') : t('Bu Kareyi Kullan')}
            </button>
          </div>
        </ViewportPortal>
      )}
    </>
  );
}
