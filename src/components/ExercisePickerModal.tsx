'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Dumbbell, ImagePlus, Plus, Search, Video, X } from 'lucide-react';
import { useDialog } from '@/components/DialogProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { EQUIPMENT_LABELS, MUSCLE_LABELS, equipmentLabel, muscleLabel } from '@/lib/labels';
import type { ExerciseTemplate } from '@/lib/types';
import { apiFetch, IS_BROWSER_STORAGE } from '@/lib/api-client';
import { foldSearch, t } from '@/lib/i18n';

interface ExercisePickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (exercises: ExerciseTemplate[]) => void;
  multi?: boolean;
}

export function ExercisePickerModal({
  open,
  onClose,
  onSelect,
  multi = true,
}: ExercisePickerModalProps) {
  const { toast } = useDialog();
  const [allExercises, setAllExercises] = useState<ExerciseTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [submittingCustom, setSubmittingCustom] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMuscle, setNewMuscle] = useState('chest');
  const [newEquipment, setNewEquipment] = useState('dumbbell');
  const [newType, setNewType] = useState('weight_reps');
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [newImagePreview, setNewImagePreview] = useState<string | null>(null);
  const [newVideoFile, setNewVideoFile] = useState<File | null>(null);
  const [newVideoPreview, setNewVideoPreview] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedIds([]);
    setCreating(false);
    if (allExercises.length === 0) {
      setLoading(true);
      apiFetch('/api/exercises')
        .then((r) => r.json())
        .then((data) => setAllExercises(data.exercises || []))
        .finally(() => setLoading(false));
    }
  }, [open, allExercises.length]);

  const filtered = useMemo(() => {
    const q = foldSearch(query.trim());
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    return allExercises.filter((ex) => {
      if (
        muscle !== 'all' &&
        ex.primary_muscle_group !== muscle &&
        !ex.secondary_muscle_groups.includes(muscle)
      ) {
        return false;
      }
      if (tokens.length > 0) {
        const hay = foldSearch(`${ex.title} ${muscleLabel(ex.primary_muscle_group)} ${equipmentLabel(ex.equipment)}`);
        return tokens.every((token) => hay.includes(token));
      }
      return true;
    });
  }, [allExercises, query, muscle]);

  if (!open) return null;

  function toggleItem(ex: ExerciseTemplate) {
    if (!multi) {
      onSelect([ex]);
      onClose();
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(ex.id) ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]
    );
  }

  function handleConfirm() {
    const chosen = selectedIds
      .map((id) => allExercises.find((e) => e.id === id))
      .filter((e): e is ExerciseTemplate => Boolean(e));
    onSelect(chosen);
    onClose();
  }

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

  async function handleCreateCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || submittingCustom) return;
    setSubmittingCustom(true);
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
        setAllExercises((prev) => [data.exercise, ...prev]);
        setCreating(false);
        setNewTitle('');
        clearPickedImage();
        clearPickedVideo();
        if (!multi) {
          onSelect([data.exercise]);
          onClose();
        } else {
          setSelectedIds((prev) => [...prev, data.exercise.id]);
        }
      }
    } finally {
      setSubmittingCustom(false);
    }
  }

  return (
    <ViewportPortal className="fixed inset-0 z-50 flex flex-col bg-app text-fg" onBackClose={onClose}>
      <div className="flex items-center justify-between border-b border-line bg-card px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl p-2 text-muted hover:bg-subtle hover:text-fg"
        >
          <X className="h-5 w-5" />
        </button>
        <h2 className="text-base font-bold text-fg">{t('Hareket Seç')}</h2>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1 rounded-xl bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-text"
        >
          <Plus className="h-4 w-4" />
          {t('Özel')}
        </button>
      </div>

      {creating ? (
        <form onSubmit={handleCreateCustom} className="space-y-3 p-4">
          <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
            <h3 className="text-sm font-bold text-fg">{t('Yeni Özel Hareket')}</h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-strong bg-subtle text-muted hover:border-accent hover:text-accent-text"
                title={t('Görsel seç')}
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
                  {t('MP4, MOV, WebM (maks {n} MB).', { n: IS_BROWSER_STORAGE ? '8' : '50' })}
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
              placeholder={t('Hareket adı (ör. Topuk Yükseltmeli Squat)')}
              className="w-full rounded-xl border border-line bg-input px-3 py-2.5 text-sm text-fg outline-none focus:border-accent"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newMuscle}
                onChange={(e) => setNewMuscle(e.target.value)}
                className="rounded-xl border border-line bg-input px-3 py-2 text-sm text-fg"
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
                className="rounded-xl border border-line bg-input px-3 py-2 text-sm text-fg"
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
              className="w-full rounded-xl border border-line bg-input px-3 py-2 text-sm text-fg"
            >
              <option value="weight_reps">{t('Ağırlık & Tekrar')}</option>
              <option value="reps_only">{t('Tekrar (Ağırlıksız)')}</option>
              <option value="duration">{t('Süre (Saniye)')}</option>
              <option value="distance_duration">{t('Mesafe & Süre')}</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-xl bg-subtle px-4 py-2 text-xs font-semibold text-fg-secondary"
              >
                {t('İptal')}
              </button>
              <button
                type="submit"
                disabled={submittingCustom}
                className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {submittingCustom ? t('Oluşturuluyor...') : t('Oluştur')}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <>
          <div className="space-y-2 border-b border-line bg-card px-4 py-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Hareket ara (ör. Bench, Curl, Squat...)')}
                className="w-full rounded-xl border border-line bg-input py-2.5 pl-9 pr-3 text-sm text-fg outline-none focus:border-accent"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setMuscle('all')}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                  muscle === 'all' ? 'bg-accent text-white' : 'bg-subtle text-muted'
                }`}
              >
                {t('Tümü ({n})', { n: allExercises.length })}
              </button>
              {Object.entries(MUSCLE_LABELS).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMuscle(k)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                    muscle === k ? 'bg-accent text-white' : 'bg-subtle text-muted'
                  }`}
                >
                  {t(label)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5 pb-24">
            {loading ? (
              <div className="py-12 text-center text-sm text-muted">{t('Hareketler yükleniyor...')}</div>
            ) : (
              filtered.slice(0, 150).map((ex) => {
                const isSelected = selectedIds.includes(ex.id);
                const img = ex.thumbnail_url;
                const video = ex.video_url;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => toggleItem(ex)}
                    data-testid="exercise-option"
                    className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent-soft'
                        : 'border-line bg-card hover:border-strong'
                    }`}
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
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                        <span>{muscleLabel(ex.primary_muscle_group)}</span>
                        <span>•</span>
                        <span>{equipmentLabel(ex.equipment)}</span>
                      </div>
                    </div>
                    {multi && (
                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-accent bg-accent text-white'
                            : 'border-strong text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {multi && selectedIds.length > 0 && (
            <div className="absolute bottom-4 left-4 right-4 mx-auto max-w-lg">
              <button
                type="button"
                onClick={handleConfirm}
                className="w-full rounded-2xl bg-accent py-3.5 text-sm font-bold text-white shadow-xl active:scale-[0.99]"
              >
                {t('{n} Hareketi Ekle', { n: selectedIds.length })}
              </button>
            </div>
          )}
        </>
      )}
    </ViewportPortal>
  );
}
