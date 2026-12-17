'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Archive, Dumbbell, ImagePlus, Library, Plus, Search, Video, X } from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { useDialog } from '@/components/DialogProvider';
import { ExerciseDetailModal } from '@/components/ExerciseDetailModal';
import { ExerciseListSkeleton, Skeleton } from '@/components/Skeleton';
import { EQUIPMENT_LABELS, MUSCLE_LABELS, equipmentLabel, muscleLabel } from '@/lib/labels';
import type { ExerciseTemplate } from '@/lib/types';
import { apiFetch, IS_BROWSER_STORAGE } from '@/lib/api-client';
import { foldSearch, t } from '@/lib/i18n';

export default function ExercisesPage() {
  const { activeProfileId } = useProfile();
  const { toast } = useDialog();
  const [exercises, setExercises] = useState<ExerciseTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('all');
  const [equipment, setEquipment] = useState('all');
  const [showArchived, setShowArchived] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newMuscle, setNewMuscle] = useState('chest');
  const [newEquipment, setNewEquipment] = useState('dumbbell');
  const [newType, setNewType] = useState('weight_reps');
  const [newDesc, setNewDesc] = useState('');
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [newImagePreview, setNewImagePreview] = useState<string | null>(null);
  const [newVideoFile, setNewVideoFile] = useState<File | null>(null);
  const [newVideoPreview, setNewVideoPreview] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const loadExercises = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/exercises?includeArchived=true', { cache: 'no-store' });
      const data = await res.json();
      setExercises(data.exercises || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  const archivedCount = useMemo(
    () => exercises.filter((ex) => Boolean(ex.is_archived)).length,
    [exercises]
  );

  const activeCount = exercises.length - archivedCount;

  const filtered = useMemo(() => {
    const q = foldSearch(query.trim());
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    return exercises.filter((ex) => {
      if (showArchived ? !ex.is_archived : Boolean(ex.is_archived)) return false;
      if (
        muscle !== 'all' &&
        ex.primary_muscle_group !== muscle &&
        !ex.secondary_muscle_groups.includes(muscle)
      ) {
        return false;
      }
      if (equipment !== 'all' && ex.equipment !== equipment) return false;
      if (tokens.length > 0) {
        const hay = foldSearch(`${ex.title} ${muscleLabel(ex.primary_muscle_group)} ${equipmentLabel(ex.equipment)}`);
        return tokens.every((token) => hay.includes(token));
      }
      return true;
    });
  }, [exercises, query, muscle, equipment, showArchived]);

  function handlePickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (newImagePreview) URL.revokeObjectURL(newImagePreview);
    setNewImageFile(file);
    setNewImagePreview(URL.createObjectURL(file));
  }

  function clearPickedImage() {
    if (newImagePreview) URL.revokeObjectURL(newImagePreview);
    setNewImageFile(null);
    setNewImagePreview(null);
  }

  function handlePickVideo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (newVideoPreview) URL.revokeObjectURL(newVideoPreview);
    setNewVideoFile(file);
    setNewVideoPreview(URL.createObjectURL(file));
  }

  function clearPickedVideo() {
    if (newVideoPreview) URL.revokeObjectURL(newVideoPreview);
    setNewVideoFile(null);
    setNewVideoPreview(null);
  }

  async function uploadMedia(file: File): Promise<string | null> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiFetch('/api/exercises/upload', { method: 'POST', body: formData });
    const data = await response.json();
    if (!response.ok || !data.url) {
      toast(data.error || t('Dosya yüklenemedi.'), 'error');
      return null;
    }
    return data.url as string;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || creating) return;
    setCreating(true);
    try {
      let localImageUrl: string | null = null;
      let localVideoUrl: string | null = null;
      if (newImageFile) {
        localImageUrl = await uploadMedia(newImageFile);
        if (!localImageUrl) return;
      }
      if (newVideoFile) {
        localVideoUrl = await uploadMedia(newVideoFile);
        if (!localVideoUrl) return;
      }

      const res = await apiFetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          primary_muscle_group: newMuscle,
          equipment: newEquipment,
          type: newType,
          description: newDesc.trim() || null,
          thumbnail_url: localImageUrl,
          video_url: localVideoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || t('Hareket oluşturulamadı.'), 'error');
        return;
      }
      if (data.exercise) {
        setExercises((prev) => [data.exercise, ...prev]);
        setCreateOpen(false);
        setNewTitle('');
        setNewDesc('');
        clearPickedImage();
        clearPickedVideo();
        toast(t('Özel hareket oluşturuldu.'), 'success');
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="px-4 pt-4 space-y-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
            <Library className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-fg">{t('Hareket Kütüphanesi')}</h1>
            {loading ? (
              <Skeleton className="mt-1 h-3.5 w-28" />
            ) : (
              <p className="text-xs text-muted">
                {showArchived
                  ? t('{n} arşivli hareket', { n: filtered.length })
                  : t('{shown} / {total} hareket', { shown: filtered.length, total: activeCount })}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1 rounded-xl bg-accent px-3 py-2 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          {t('Özel Hareket')}
        </button>
      </header>

      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Hareket ara...')}
            className="w-full rounded-xl border border-line bg-card py-2.5 pl-9 pr-3 text-sm text-fg outline-none focus:border-accent"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={muscle}
            onChange={(e) => setMuscle(e.target.value)}
            className="rounded-xl border border-line bg-card px-3 py-2 text-xs text-fg-secondary"
          >
            <option value="all">{t('Tüm Kaslar')}</option>
            {Object.entries(MUSCLE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {t(v)}
              </option>
            ))}
          </select>

          <select
            value={equipment}
            onChange={(e) => setEquipment(e.target.value)}
            className="rounded-xl border border-line bg-card px-3 py-2 text-xs text-fg-secondary"
          >
            <option value="all">{t('Tüm Ekipmanlar')}</option>
            {Object.entries(EQUIPMENT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {t(v)}
              </option>
            ))}
          </select>
        </div>

        {(archivedCount > 0 || showArchived) && (
          <div className="flex items-center justify-between rounded-xl border border-line bg-card px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-fg-secondary">
              <Archive className="h-3.5 w-3.5 text-amber-500" />
              {showArchived
                ? t('Arşivlenmiş hareketler ({n})', { n: archivedCount })
                : t('{n} arşivli hareket gizleniyor', { n: archivedCount })}
            </span>
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="font-bold text-accent-text hover:underline"
            >
              {showArchived ? t('Aktif Listeye Dön') : t('Arşivi Gör')}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <ExerciseListSkeleton />
      ) : (
        <div className="space-y-2">
          {filtered.slice(0, 200).map((ex) => {
            const img = ex.thumbnail_url;
            const video = ex.video_url;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setDetailId(ex.id)}
                className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card p-2.5 text-left transition-colors hover:border-strong"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line bg-white flex items-center justify-center">
                  {img ? (
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  ) : video ? (
                    <video
                      src={`${video}#t=0.1`}
                      preload="metadata"
                      muted
                      playsInline
                      className="pointer-events-none h-full w-full object-cover"
                    />
                  ) : (
                    <Dumbbell className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-fg">{ex.title}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <span>{muscleLabel(ex.primary_muscle_group)}</span>
                    <span>•</span>
                    <span>{equipmentLabel(ex.equipment)}</span>
                    {ex.is_custom && (
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-500">
                        {t('Özel')}
                      </span>
                    )}
                    {ex.is_archived && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-500">
                        {t('Arşivli')}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
          {filtered.length > 200 && (
            <div className="py-2 text-center text-xs text-muted">
              {t('İlk 200 sonuç gösteriliyor, arama yaparak daraltabilirsin.')}
            </div>
          )}
        </div>
      )}

      <ExerciseDetailModal
        exerciseId={detailId}
        profileId={activeProfileId}
        onClose={() => setDetailId(null)}
        onUpdated={(updated) =>
          setExercises((prev) => prev.map((e) => (e.id === updated.id ? updated : e)))
        }
        onDeleted={(deletedId) =>
          setExercises((prev) => prev.filter((e) => e.id !== deletedId))
        }
      />

      {createOpen && (
        <ViewportPortal
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center"
          onClick={() => setCreateOpen(false)}
          onBackClose={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92%] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-card p-5 space-y-3 sm:rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-fg">{t('Yeni Özel Hareket')}</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-full bg-subtle p-2 text-fg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-strong bg-subtle text-muted hover:border-accent hover:text-accent-text"
                title={t('Hareket görseli seç')}
              >
                {newImagePreview ? (
                  <img src={newImagePreview} alt="" className="h-full w-full object-cover" />
                ) : newVideoPreview ? (
                  <video
                    src={`${newVideoPreview}#t=0.1`}
                    preload="metadata"
                    muted
                    playsInline
                    className="pointer-events-none h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-5 w-5" />
                )}
              </button>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="text-xs font-semibold text-fg">{t('Görsel ve Video (opsiyonel)')}</div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="rounded-lg bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-text"
                  >
                    {newImagePreview ? t('Görseli Değiştir') : t('Görsel Seç')}
                  </button>
                  {newImagePreview && (
                    <button
                      type="button"
                      onClick={clearPickedImage}
                      className="rounded-lg bg-subtle px-2.5 py-1 text-[11px] font-semibold text-red-500"
                    >
                      {t('Görseli Kaldır')}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-text"
                  >
                    <Video className="h-3 w-3" />
                    {newVideoPreview ? t('Videoyu Değiştir') : t('Video Seç')}
                  </button>
                  {newVideoPreview && (
                    <button
                      type="button"
                      onClick={clearPickedVideo}
                      className="rounded-lg bg-subtle px-2.5 py-1 text-[11px] font-semibold text-red-500"
                    >
                      {t('Videoyu Kaldır')}
                    </button>
                  )}
                </div>
                <div className="text-[10px] text-muted">
                  {t('Görsel: JPG, PNG, WebP, GIF (maks 8 MB) · Video: MP4, MOV, WebM (maks {n} MB).', {
                    n: IS_BROWSER_STORAGE ? '8' : '50',
                  })}
                </div>
              </div>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handlePickImage}
                className="hidden"
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/quicktime,video/webm"
                onChange={handlePickVideo}
                className="hidden"
              />
            </div>

            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t('Hareket Adı')}
              className="w-full rounded-xl border border-line bg-input px-3 py-2.5 text-sm text-fg outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newMuscle}
                onChange={(e) => setNewMuscle(e.target.value)}
                className="rounded-xl border border-line bg-input px-3 py-2 text-xs text-fg"
              >
                {Object.entries(MUSCLE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {t(v)}
                  </option>
                ))}
              </select>
              <select
                value={newEquipment}
                onChange={(e) => setNewEquipment(e.target.value)}
                className="rounded-xl border border-line bg-input px-3 py-2 text-xs text-fg"
              >
                {Object.entries(EQUIPMENT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {t(v)}
                  </option>
                ))}
              </select>
            </div>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="w-full rounded-xl border border-line bg-input px-3 py-2 text-xs text-fg"
            >
              <option value="weight_reps">{t('Ağırlık & Tekrar')}</option>
              <option value="reps_only">{t('Tekrar (Ağırlıksız)')}</option>
              <option value="duration">{t('Süre (Saniye)')}</option>
              <option value="distance_duration">{t('Mesafe & Süre')}</option>
            </select>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder={t('Form açıklaması (opsiyonel)')}
              className="w-full rounded-xl border border-line bg-input px-3 py-2 text-xs text-fg outline-none"
            />
            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-2xl bg-accent py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {creating ? t('Oluşturuluyor...') : t('Hareketi Oluştur')}
            </button>
          </form>
        </ViewportPortal>
      )}
    </div>
  );
}
