'use client';

import { AlertPrefsSection } from '@/components/AlertPrefsSection';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Disc,
  Download,
  Edit2,
  HardDrive,
  Moon,
  RotateCcw,
  Sparkles,
  Plus,
  Smartphone,
  Sun,
  TrendingUp,
  Upload,
  User,
  UserCheck,
} from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { useDialog } from '@/components/DialogProvider';
import { PlateInventoryEditor } from '@/components/PlateInventoryEditor';
import { ProfileStatsSection } from '@/components/ProfileStatsSection';
import { PlateCalculatorModal } from '@/components/PlateCalculatorModal';
import { ExerciseDetailModal } from '@/components/ExerciseDetailModal';
import { ProfilePageSkeleton, Skeleton } from '@/components/Skeleton';
import { apiFetch, IS_BROWSER_STORAGE } from '@/lib/api-client';
import { getBrowserDbMeta, resetBrowserDbToClean, resetBrowserDbToDemo } from '@/lib/browser-db';
import { displayName, formatKg } from '@/lib/labels';
import { getLocale, localeTag, setLocale, t } from '@/lib/i18n';
import type { AuditItem } from '@/lib/types';

interface SystemInfo {
  isLocal?: boolean;
  port?: string;
  dbPath?: string;
  addresses?: Array<{ name: string; address: string; url: string }>;
  counts: {
    profiles: number;
    exercises: number;
    images: number;
    videos: number;
    routines: number;
    workouts: number;
  };
  backup?: {
    health: 'missing' | 'healthy' | 'corrupt';
    lastBackupAt: string | null;
    fileName: string | null;
    sizeBytes: number | null;
  };
}

export default function ProfilePage() {
  const { confirm, toast } = useDialog();
  const {
    profiles,
    activeProfileId,
    activeProfile,
    setActiveProfileId,
    refreshProfiles,
    saveDraft,
    loadingProfiles,
    theme,
    setProfileTheme,
  } = useProfile();

  const [auditItems, setAuditItems] = useState<AuditItem[]>([]);
  const [loadedProfileId, setLoadedProfileId] = useState<string>('');
  const [loadingProfileData, setLoadingProfileData] = useState(true);
  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [newProfileName, setNewProfileName] = useState('');
  const [addingProfile, setAddingProfile] = useState(false);
  const [plateCalcOpen, setPlateCalcOpen] = useState(false);
  const [auditDetailExId, setAuditDetailExId] = useState<string | null>(null);
  const [applyingAuditKey, setApplyingAuditKey] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [isDemoData, setIsDemoData] = useState(false);
  const [resettingMode, setResettingMode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (activeProfileId && activeProfileId !== loadedProfileId) {
      setAuditItems([]);
      setLoadingProfileData(true);
    }
  }, [activeProfileId, loadedProfileId]);

  const loadData = useCallback(async (pid: string) => {
    setLoadingProfileData(true);
    try {
      const [auditRes, infoRes] = await Promise.all([
        apiFetch(`/api/audit?profileId=${encodeURIComponent(pid)}`, { cache: 'no-store' }),
        apiFetch('/api/system/info', { cache: 'no-store' }),
      ]);
      const auditData = await auditRes.json();
      const infoData = await infoRes.json();
      setAuditItems(auditData.items || []);
      setSysInfo(infoData);
      setLoadedProfileId(pid);
      if (IS_BROWSER_STORAGE) {
        const meta = await getBrowserDbMeta();
        setIsDemoData(meta.isDemoData);
      }
    } finally {
      setLoadingProfileData(false);
    }
  }, []);

  useEffect(() => {
    if (activeProfileId) {
      loadData(activeProfileId);
    }
  }, [activeProfileId, loadData]);

  async function handleRename() {
    if (!activeProfile || !nameInput.trim()) return;
    await apiFetch(`/api/profiles/${encodeURIComponent(activeProfile.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: nameInput.trim() }),
    });
    setEditingName(false);
    refreshProfiles();
  }

  async function handleCreateProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    const res = await apiFetch('/api/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newProfileName.trim(), theme }),
    });
    const data = await res.json();
    setNewProfileName('');
    setAddingProfile(false);
    await refreshProfiles();
    if (data.profile?.id) {
      setActiveProfileId(data.profile.id);
    }
  }

  async function handleApplyAuditWeight(item: AuditItem, targetWeight: number, key: string) {
    const ok = await confirm({
      title: t('Rutini Güncelle'),
      message: t('"{routine}" rutinindeki "{exercise}" hareketinin çalışma setleri {from} kg → {to} kg olarak güncellensin mi?', {
        routine: item.routine_title,
        exercise: item.exercise_title,
        from: formatKg(item.routine_max_weight),
        to: formatKg(targetWeight),
      }),
      confirmLabel: t('{kg} kg Uygula', { kg: formatKg(targetWeight) }),
      tone: 'primary',
    });
    if (!ok) return;

    setApplyingAuditKey(key);
    try {
      const res = await apiFetch('/api/audit/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          routine_id: item.routine_id,
          exercise_template_id: item.exercise_template_id,
          new_weight_kg: targetWeight,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || t('Rutin güncellenemedi.'), 'error');
        return;
      }
      toast(
        t('"{exercise}" → {kg} kg olarak rutine uygulandı.', {
          exercise: item.exercise_title,
          kg: formatKg(targetWeight),
        }),
        'success'
      );
      if (activeProfileId) {
        await loadData(activeProfileId);
      }
    } catch {
      toast(t('Rutin güncellenirken bir hata oluştu.'), 'error');
    } finally {
      setApplyingAuditKey(null);
    }
  }

  async function handleDownloadBackup() {
    setDownloadingBackup(true);
    try {
      const res = await apiFetch('/api/backup', { cache: 'no-store' });
      if (!res.ok) {
        toast(t('Yedek oluşturulamadı.'), 'error');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `platelog-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast(t('Yedek indirilirken bir hata oluştu.'), 'error');
    } finally {
      setDownloadingBackup(false);
    }
  }

  async function handleCleanStart() {
    const ok = await confirm({
      title: t('Temiz Başla'),
      message:
        t('Tüm örnek veya mevcut rutinler, antrenmanlar, kilo ve beslenme kayıtları silinip yalnızca standart egzersiz ve besin kütüphaneleri ile boş bir profil oluşturulacak. Devam edilsin mi?'),
      confirmLabel: t('Temiz Başla'),
      tone: 'danger',
    });
    if (!ok) return;

    setResettingMode(true);
    try {
      await resetBrowserDbToClean();
      saveDraft(null);
      setIsDemoData(false);
      await refreshProfiles();
      await loadData('sporcu-1');
      toast(t('Temiz profil hazırlandı.'), 'success');
    } finally {
      setResettingMode(false);
    }
  }

  async function handleLoadDemo() {
    const ok = await confirm({
      title: t('Örnek Veriyi Yükle'),
      message:
        t('Mevcut tarayıcı verilerinin üzerine örnek rutinler, tamamlanmış antrenmanlar, kilo trendi ve beslenme kayıtları yüklensin mi?'),
      confirmLabel: t('Örnek Veriyi Yükle'),
      tone: 'primary',
    });
    if (!ok) return;

    setResettingMode(true);
    try {
      await resetBrowserDbToDemo();
      saveDraft(null);
      setIsDemoData(true);
      await refreshProfiles();
      await loadData('sporcu-1');
      toast(t('Örnek veriler yüklendi.'), 'success');
    } finally {
      setResettingMode(false);
    }
  }

  async function handleRestoreBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const ok = await confirm({
      title: t('JSON Yedeğini Geri Yükle'),
      message: t('"{file}" yedeği geri yüklensin mi? Mevcut veritabanının otomatik bir güvenlik yedeği alındıktan sonra kayıtlar güncellenecektir.', { file: file.name }),
      confirmLabel: t('Geri Yükle'),
      tone: 'primary',
    });
    if (!ok) return;

    setRestoring(true);
    setRestoreMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await apiFetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || t('Yedek geri yüklenemedi.'), 'error');
        return;
      }
      const s = data.summary;
      const nutParts = [];
      if (s.measurements) nutParts.push(t('{n} tartı', { n: s.measurements }));
      if (s.nutritionLogs) nutParts.push(t('{n} öğün', { n: s.nutritionLogs }));
      if (s.calorieBurnLogs) nutParts.push(t('{n} aktivite', { n: s.calorieBurnLogs }));
      const extra = nutParts.length > 0 ? `, ${nutParts.join(', ')}` : '';
      const msg = t('Geri yüklendi: {profiles} profil, {routines} rutin, {workouts} antrenman{extra}.', {
        profiles: s.profiles,
        routines: s.routines,
        workouts: s.workouts,
        extra,
      });
      setRestoreMessage(msg);
      toast(msg, 'success');
      await refreshProfiles();
      if (activeProfileId) {
        await loadData(activeProfileId);
      }
    } catch {
      toast(t('Seçilen dosya geçerli bir PlateLog JSON yedeği değil.'), 'error');
    } finally {
      setRestoring(false);
    }
  }

  if (loadingProfiles || !activeProfile) {
    return <ProfilePageSkeleton />;
  }

  return (
    <div className="px-4 pt-4 space-y-5">
      <header className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
          <User className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-fg">{t('Profil & Sistem')}</h1>
          <p className="text-xs text-muted">
            {IS_BROWSER_STORAGE
              ? t('Sporcu değiştir, tema seç, ilerleme analizi ve yerel veri yönetimi')
              : t('Sporcu değiştir, tema seç, ilerleme analizi ve LAN bağlantısı')}
          </p>
        </div>
      </header>

      {/* Profiles Card */}
      <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted">{t('Profiller')}</h2>
          <button
            type="button"
            onClick={() => setAddingProfile((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text"
          >
            <Plus className="h-3.5 w-3.5" /> {t('Yeni Profil')}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {profiles.map((p) => {
            const active = p.id === activeProfileId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveProfileId(p.id)}
                className={`flex items-center gap-2 rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent-soft text-fg'
                    : 'border-line bg-subtle/60 text-fg-secondary'
                }`}
              >
                <UserCheck className="h-4 w-4 shrink-0 text-accent-text" />
                <span className="truncate text-sm font-bold">{displayName(p.name)}</span>
              </button>
            );
          })}
        </div>

        {activeProfile && (
          <div className="border-t border-line pt-3">
            {editingName ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 rounded-xl border border-line bg-input px-3 py-2 text-xs text-fg"
                />
                <button
                  type="button"
                  onClick={handleRename}
                  className="rounded-xl bg-accent px-3 py-2 text-xs font-bold text-white"
                >
                  {t('Kaydet')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameInput(activeProfile.name);
                  setEditingName(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-fg"
              >
                <Edit2 className="h-3.5 w-3.5" />
                {t('"{name}" adını değiştir', { name: displayName(activeProfile.name) })}
              </button>
            )}
          </div>
        )}

        {addingProfile && (
          <form onSubmit={handleCreateProfile} className="flex gap-2 pt-1">
            <input
              type="text"
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              placeholder={t('Yeni profil adı...')}
              className="flex-1 rounded-xl border border-line bg-input px-3 py-2 text-xs text-fg"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-white"
            >
              {t('Ekle')}
            </button>
          </form>
        )}
      </section>

      {/* Theme Selector Card */}
      <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
            {t('Görünüm Teması ({name})', {
              name: activeProfile?.name ? displayName(activeProfile.name) : t('Profil'),
            })}
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setProfileTheme('light')}
            className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-bold transition-colors ${
              theme === 'light'
                ? 'border-accent bg-accent-soft text-accent-text'
                : 'border-line bg-subtle/60 text-fg-secondary'
            }`}
          >
            <Sun className="h-4 w-4 text-amber-500" />
            {t('Açık (Beyaz)')}
          </button>
          <button
            type="button"
            onClick={() => setProfileTheme('dark')}
            className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-bold transition-colors ${
              theme === 'dark'
                ? 'border-accent bg-accent-soft text-accent-text'
                : 'border-line bg-subtle/60 text-fg-secondary'
            }`}
          >
            <Moon className="h-4 w-4 text-blue-400" />
            {t('Koyu (Dark)')}
          </button>
        </div>
      </section>

      <AlertPrefsSection />

      {/* Language Selector Card */}
      <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted">{t('Dil')}</h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: 'tr', label: 'Türkçe' },
              { value: 'en', label: 'English' },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              lang={option.value}
              aria-pressed={getLocale() === option.value}
              onClick={() => setLocale(option.value)}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-bold transition-colors ${
                getLocale() === option.value
                  ? 'border-accent bg-accent-soft text-accent-text'
                  : 'border-line bg-subtle/60 text-fg-secondary'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <PlateInventoryEditor onOpenCalculator={() => setPlateCalcOpen(true)} />

      <ProfileStatsSection profileId={activeProfileId} />

      {/* Progressive Overload Audit */}
      <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-500" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-fg-secondary">
            {t('Progresif Yüklenme Denetimi')}{' '}
            {loadingProfileData || loadedProfileId !== activeProfileId
              ? ''
              : `(${auditItems.length})`}
          </h2>
        </div>

        {loadingProfileData || loadedProfileId !== activeProfileId ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : auditItems.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl bg-subtle p-3 text-xs text-muted">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            {t('Son antrenmanlar ile rutin hedefleri uyumlu görünüyor.')}
          </div>
        ) : (
          <div className="space-y-2">
            {auditItems.map((item, idx) => {
              const itemKey = `${item.routine_id}-${item.exercise_template_id}-${idx}`;
              const isApplying = applyingAuditKey === itemKey;
              return (
                <div
                  key={itemKey}
                  role="button"
                  tabIndex={0}
                  onClick={() => setAuditDetailExId(item.exercise_template_id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setAuditDetailExId(item.exercise_template_id);
                    }
                  }}
                  className="w-full cursor-pointer rounded-xl border border-line bg-subtle/50 p-3 text-left space-y-1 transition-colors hover:border-accent/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-fg">
                      {item.exercise_title}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          item.tag === 'KİLO ARTIR'
                            ? 'bg-emerald-500/20 text-emerald-500'
                            : item.tag === 'ARTIŞ'
                              ? 'bg-accent-soft text-accent-text'
                              : item.tag === 'DÜŞÜŞ'
                                ? 'bg-amber-500/20 text-amber-500'
                                : 'bg-subtle text-fg-secondary'
                        }`}
                      >
                        {t(item.tag)}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted" />
                    </div>
                  </div>
                  <div className="text-[11px] text-muted">
                    {item.routine_title} ({item.workout_date})
                  </div>
                  <div className="text-[11px] text-fg-secondary">{t('Son: {summary}', { summary: item.workout_summary })}</div>
                  <div className="text-[11px] text-muted">{t('Hedef: {summary}', { summary: item.routine_summary })}</div>
                  {item.note && <div className="text-[11px] text-emerald-500">{item.note}</div>}

                  {item.tag === 'KİLO ARTIR' &&
                    (item.recommended_weight_kg !== null &&
                    item.recommended_weight_kg !== undefined ? (
                      <div className="mt-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          <span>
                            {t('Öneri: {from} → {to} kg', {
                              from: formatKg(item.workout_max_weight),
                              to: formatKg(item.recommended_weight_kg),
                            })}
                          </span>
                          {item.recommended_pct !== null && item.recommended_pct !== undefined && (
                            <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px]">
                              {t('+%{pct}', { pct: item.recommended_pct })}
                            </span>
                          )}
                        </div>
                        {item.recommended_plate_hint && (
                          <div className="text-[10px] text-fg-secondary">
                            {item.recommended_plate_hint}
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={isApplying}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleApplyAuditWeight(item, item.recommended_weight_kg!, itemKey);
                          }}
                          className="w-full rounded-lg bg-emerald-500 py-1.5 text-[11px] font-extrabold text-white transition-transform hover:bg-emerald-600 active:scale-[0.99] disabled:opacity-50"
                        >
                          {isApplying
                            ? t('Güncelleniyor...')
                            : t('Rutine Uygula ({kg} kg)', { kg: formatKg(item.recommended_weight_kg) })}
                        </button>
                      </div>
                    ) : item.at_equipment_limit && item.recommended_plate_hint ? (
                      <div className="mt-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                        {item.recommended_plate_hint}
                      </div>
                    ) : null)}

                  {item.tag === 'ARTIŞ' && item.workout_max_weight > item.routine_max_weight && (
                    <div className="pt-1">
                      <button
                        type="button"
                        disabled={isApplying}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyAuditWeight(item, item.workout_max_weight, itemKey);
                        }}
                        className="w-full rounded-lg bg-accent-soft py-1.5 text-[11px] font-bold text-accent-text transition-transform hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
                      >
                        {isApplying
                          ? t('Güncelleniyor...')
                          : t('Rutini {kg} kg Olarak Eşitle', { kg: formatKg(item.workout_max_weight) })}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* System / Browser Mode & Backup */}
      {sysInfo && (
        <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {IS_BROWSER_STORAGE || !sysInfo.isLocal ? (
                <HardDrive className="h-4 w-4 text-accent-text" />
              ) : (
                <Smartphone className="h-4 w-4 text-accent-text" />
              )}
              <h2 className="text-xs font-bold uppercase tracking-wider text-fg-secondary">
                {IS_BROWSER_STORAGE
                  ? t('Tarayıcı Modu & Veri Yönetimi')
                  : sysInfo.isLocal
                    ? t('Android / Yerel Ağ Erişimi')
                    : t('Sistem & Veri Yönetimi')}
              </h2>
            </div>
            {IS_BROWSER_STORAGE && isDemoData && (
              <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent-text">
                {t('Örnek Veri')}
              </span>
            )}
          </div>

          {IS_BROWSER_STORAGE ? (
            <p className="rounded-xl bg-subtle px-3 py-2.5 text-xs leading-relaxed text-fg-secondary">
              {t('Tüm kayıtların bu cihazın tarayıcısında (IndexedDB) saklanır. Telefonunun ana ekranına ekleyerek tam ekran PWA olarak kullanabilir, istediğin zaman JSON yedek indirip kendi Docker sunucuna taşıyabilirsin.')}
            </p>
          ) : sysInfo.isLocal ? (
            <div className="space-y-1.5">
              {!sysInfo.addresses || sysInfo.addresses.length === 0 ? (
                <div className="text-xs text-muted">http://localhost:{sysInfo.port || '3000'}</div>
              ) : (
                sysInfo.addresses.map((a) => (
                  <div
                    key={a.address}
                    className="flex items-center justify-between rounded-xl bg-subtle px-3 py-2 text-xs"
                  >
                    <span className="text-muted">{a.name}</span>
                    <code className="font-mono font-bold text-accent-text">{a.url}</code>
                  </div>
                ))
              )}
            </div>
          ) : null}

          <div className="grid grid-cols-3 gap-2 pt-1 text-center text-[11px]">
            <div className="rounded-xl bg-subtle p-2">
              <div className="font-bold text-fg">{sysInfo.counts.exercises}</div>
              <div className="text-muted">{t('sayac::Hareket')}</div>
            </div>
            <div className="rounded-xl bg-subtle p-2">
              <div className="font-bold text-fg">{sysInfo.counts.routines}</div>
              <div className="text-muted">{t('sayac::Rutin')}</div>
            </div>
            <div className="rounded-xl bg-subtle p-2">
              <div className="font-bold text-fg">{sysInfo.counts.workouts}</div>
              <div className="text-muted">{t('sayac::Antrenman')}</div>
            </div>
          </div>

          {!IS_BROWSER_STORAGE && sysInfo.backup && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                sysInfo.backup.health === 'healthy'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                  : sysInfo.backup.health === 'corrupt'
                    ? 'border-red-500/30 bg-red-500/10 text-red-500'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-600'
              }`}
            >
              <div className="font-bold">
                {sysInfo.backup.health === 'healthy'
                  ? t('Veritabanı yedeği doğrulandı')
                  : sysInfo.backup.health === 'corrupt'
                    ? t('Son veritabanı yedeği doğrulanamadı')
                    : t('Henüz veritabanı yedeği yok')}
              </div>
              {sysInfo.backup.lastBackupAt && (
                <div className="mt-0.5">
                  {t('Son yedek:')}{' '}
                  {new Intl.DateTimeFormat(localeTag(), {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(sysInfo.backup.lastBackupAt))}
                  {sysInfo.backup.sizeBytes !== null &&
                    ` · ${(sysInfo.backup.sizeBytes / (1024 * 1024)).toLocaleString(localeTag(), {
                      maximumFractionDigits: 1,
                    })} MB`}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPlateCalcOpen(true)}
              className="col-span-2 flex w-full items-center justify-center gap-2 rounded-xl bg-accent-soft py-2.5 text-xs font-bold text-accent-text hover:opacity-90"
            >
              <Disc className="h-4 w-4" />
              {t('Plaka Hesaplayıcı')}
            </button>
            <button
              type="button"
              disabled={downloadingBackup}
              onClick={handleDownloadBackup}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-subtle py-2.5 text-xs font-bold text-fg hover:opacity-90 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloadingBackup ? t('İndiriliyor...') : t('JSON Yedeği İndir')}
            </button>
            <button
              type="button"
              disabled={restoring}
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-subtle py-2.5 text-xs font-bold text-fg hover:opacity-90 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {restoring ? t('Yükleniyor...') : t('JSON Geri Yükle')}
            </button>
            {IS_BROWSER_STORAGE && (
              <>
                <button
                  type="button"
                  disabled={resettingMode}
                  onClick={handleCleanStart}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-card py-2.5 text-xs font-bold text-fg hover:bg-subtle disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t('Temiz Başla')}
                </button>
                <button
                  type="button"
                  disabled={resettingMode}
                  onClick={handleLoadDemo}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-card py-2.5 text-xs font-bold text-accent-text hover:bg-subtle disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('Örnek Veriyi Yükle')}
                </button>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreBackup}
              className="hidden"
            />
          </div>

          {restoreMessage && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] font-medium text-emerald-500">
              {restoreMessage}
            </div>
          )}
        </section>
      )}

      <PlateCalculatorModal
        open={plateCalcOpen}
        onClose={() => setPlateCalcOpen(false)}
      />

      <ExerciseDetailModal
        exerciseId={auditDetailExId}
        profileId={activeProfileId}
        initialTab="stats"
        onClose={() => setAuditDetailExId(null)}
      />
    </div>
  );
}
