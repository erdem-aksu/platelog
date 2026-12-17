'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Disc, Info, Layers, X } from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { t } from '@/lib/i18n';
import { displayName, formatKg } from '@/lib/labels';
import {
  DEFAULT_BAR_INVENTORY,
  DEFAULT_PLATE_INVENTORY,
  DEFAULT_STATION_PRESETS,
  calculateBarLoad,
  computeFreePlates,
  computeStationWeight,
  formatBarOptionLabel,
  getPlateStyle,
  isDumbbellBar,
} from '@/lib/plates';

interface PlateCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  initialWeight?: number;
  initialBarId?: string;
}

const PRESET_WEIGHTS = [45, 42.5, 40, 37, 32, 22, 17, 15, 13, 10.5, 6];

export function PlateCalculatorModal({
  open,
  onClose,
  initialWeight = 40,
  initialBarId = 'barbell',
}: PlateCalculatorModalProps) {
  const { activeProfile, activeGym } = useProfile();
  const [tab, setTab] = useState<'calc' | 'stations'>('calc');
  const [barId, setBarId] = useState<string>(initialBarId);
  const [targetWeight, setTargetWeight] = useState<string>(String(initialWeight));
  const [pairMode, setPairMode] = useState<boolean>(false);

  const bars = useMemo(
    () =>
      activeProfile?.bar_inventory && activeProfile.bar_inventory.length > 0
        ? activeProfile.bar_inventory
        : DEFAULT_BAR_INVENTORY,
    [activeProfile?.bar_inventory]
  );

  const inventory = useMemo(
    () => activeProfile?.plate_inventory ?? DEFAULT_PLATE_INVENTORY,
    [activeProfile?.plate_inventory]
  );

  const stations = useMemo(
    () => activeProfile?.station_presets ?? DEFAULT_STATION_PRESETS,
    [activeProfile?.station_presets]
  );

  useEffect(() => {
    if (!open) return;
    setTab('calc');
    const matchedBar = bars.find((b) => b.id === initialBarId) || bars[0];
    setBarId(matchedBar.id);
    setTargetWeight(String(initialWeight > 0 ? initialWeight : 40));
    setPairMode(Boolean(matchedBar.supports_pair));
  }, [open, initialWeight, initialBarId, bars]);

  const numericTarget = Number(targetWeight) || 0;

  const calculation = useMemo(
    () =>
      calculateBarLoad({
        barId,
        targetWeight: numericTarget,
        inventory,
        bars,
        stations,
        pairMode,
      }),
    [numericTarget, barId, inventory, bars, stations, pairMode]
  );

  const freeSummary = useMemo(
    () => computeFreePlates(inventory, bars, stations),
    [inventory, bars, stations]
  );

  const selectedBar = calculation.bar;
  const compatibleInventory = calculation.compatibleInventory;

  if (!open) return null;

  const [fixedBefore, fixedAfter] = t(
    'Bu salonda {mode} modu açık; antrenman ve rutin ekranlarında dambıl hareketleri için plaka çizimi gizlenir.'
  ).split('{mode}');
  const [editBefore, editAfter] = t(
    'Plaka, bar ve sabit istasyonları {section} bölümünden düzenleyebilirsin.'
  ).split('{section}');
  const [emptyBefore, emptyAfter] = t(
    'Henüz kayıtlı sabit istasyon yok. {section} sekmesinden ekleyebilirsin.'
  ).split('{section}');

  return (
    <ViewportPortal
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center"
      onClick={onClose}
      onBackClose={onClose}
    >
      <div
        className="flex max-h-[90%] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-line bg-card sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <Disc className="h-5 w-5 text-accent-text" />
            <h2 className="text-base font-extrabold text-fg">{t('Plaka & İstasyon Yardımcısı')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-subtle p-2 text-fg-secondary hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-subtle p-1">
            <button
              type="button"
              onClick={() => setTab('calc')}
              className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                tab === 'calc' ? 'bg-accent text-white' : 'text-muted'
              }`}
            >
              {t('Hesaplayıcı')}
            </button>
            <button
              type="button"
              onClick={() => setTab('stations')}
              className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                tab === 'stations' ? 'bg-accent text-white' : 'text-muted'
              }`}
            >
              {t('Sabit İstasyonlar ({n})', { n: stations.length })}
            </button>
          </div>

          {tab === 'calc' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-muted">
                    {t('Bar / Ekipman')}
                  </label>
                  <select
                    value={barId}
                    onChange={(e) => setBarId(e.target.value)}
                    className="w-full rounded-xl border border-line bg-input px-3 py-2.5 text-xs font-semibold text-fg outline-none"
                  >
                    {bars.map((b) => (
                      <option key={b.id} value={b.id}>
                        {formatBarOptionLabel(b, true)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-muted">
                    {t('Hedef Toplam Kilo (kg)')}
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    inputMode="decimal"
                    value={targetWeight}
                    onChange={(e) => setTargetWeight(e.target.value)}
                    className="w-full rounded-xl border border-line bg-input px-3 py-2 text-sm font-bold text-fg outline-none focus:border-accent"
                  />
                </div>
              </div>

              {selectedBar.supports_pair && (
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-subtle p-1">
                  <button
                    type="button"
                    onClick={() => setPairMode(false)}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                      !pairMode ? 'bg-card text-fg shadow-xs' : 'text-muted'
                    }`}
                  >
                    {t('Tek Dambıl (2 uç)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPairMode(true)}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                      pairMode ? 'bg-card text-fg shadow-xs' : 'text-muted'
                    }`}
                  >
                    {t('Çift Dambıl (4 uç)')}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {PRESET_WEIGHTS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setTargetWeight(String(w))}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                      Math.abs(numericTarget - w) < 0.01
                        ? 'bg-accent text-white'
                        : 'bg-subtle text-fg-secondary hover:text-fg'
                    }`}
                  >
                    {formatKg(w)} kg
                  </button>
                ))}
              </div>

              {/* Visual Plate Stack */}
              <div className="rounded-2xl border border-line bg-subtle/60 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-muted">
                    {t(selectedBar.single_sided ? 'Pime Takılacak Plakalar' : 'Her Bir Yana Takılacak')}
                  </span>
                  <span className="font-bold text-fg">
                    {formatKg(calculation.achievedPerSide)} kg
                    {calculation.remainderPerSide > 0 && ` / ${formatKg(calculation.perSide)} kg`}
                  </span>
                </div>

                <div className="flex min-h-20 items-center justify-center gap-1 rounded-xl bg-card p-3 border border-line overflow-x-auto">
                  <div className="h-3 w-12 shrink-0 rounded-l-full bg-slate-500" />
                  {calculation.plates.length === 0 ? (
                    <span className="px-3 text-xs text-muted">{t('Yalnızca boş bar')}</span>
                  ) : (
                    calculation.plates.map((p, idx) => {
                      const style = getPlateStyle(p);
                      return (
                        <div
                          key={idx}
                          className={`flex w-8 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold shadow-xs ${style.bg} ${style.h}`}
                        >
                          {formatKg(p)}
                        </div>
                      );
                    })
                  )}
                  <div className="h-3 w-4 shrink-0 rounded-r-full bg-slate-500" />
                </div>

                {calculation.grouped.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {calculation.grouped.map(([kg, cnt]) => (
                      <span
                        key={kg}
                        className="rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-bold text-fg"
                      >
                        {cnt}× {formatKg(kg)} kg
                      </span>
                    ))}
                  </div>
                )}

                {calculation.pinCapExceeded ? (
                  <div className="text-xs font-medium text-amber-500">
                    {t('{name} fiziksel olarak en fazla {kg} kg plaka alır.', {
                      name: displayName(selectedBar.name),
                      kg: formatKg(selectedBar.max_load_kg ?? 15),
                    })}
                  </div>
                ) : calculation.exceedsMax ? (
                  <div className="text-xs font-medium text-amber-500">
                    {t('Bu barla uyumlu plakalarla en fazla {kg} kg yapılabilir.', {
                      kg: formatKg(calculation.maxPossibleWeight),
                    })}
                  </div>
                ) : calculation.remainderPerSide > 0 ? (
                  <div className="text-xs font-medium text-amber-500">
                    {t('Uyumlu plakalarla en yakın {kg} kg yapılabiliyor (her yana {missing} kg eksik).', {
                      kg: formatKg(calculation.achievedTotalWeight),
                      missing: formatKg(calculation.remainderPerSide),
                    })}
                  </div>
                ) : null}
              </div>

              {calculation.stationHint && (
                <div
                  className={`flex items-start gap-2 rounded-2xl border p-3 text-xs ${
                    calculation.stationHint.tone === 'ready'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : calculation.stationHint.tone === 'borrow'
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'border-accent/30 bg-accent-soft text-accent-text'
                  }`}
                >
                  {calculation.stationHint.tone === 'borrow' ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span className="font-medium">{calculation.stationHint.detail}</span>
                </div>
              )}

              {activeProfile?.fixed_dumbbells && isDumbbellBar(selectedBar) && (
                <div className="flex items-start gap-2 rounded-2xl border border-accent/30 bg-accent-soft p-3 text-xs text-accent-text">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="font-medium">
                    {fixedBefore}
                    <strong>{t('Hazır Döküm Dambıl')}</strong>
                    {fixedAfter}
                  </span>
                </div>
              )}

              <div className="rounded-2xl border border-line bg-subtle/40 p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-fg-secondary">
                    {selectedBar.bore === 'wide'
                      ? t('Uyumlu Geniş Delikli Plakalar')
                      : selectedBar.bore === 'narrow'
                        ? t('Uyumlu Dar Delikli Plakalar')
                        : t('Kayıtlı Envanter ({name})', {
                            name: displayName(activeGym?.name || activeProfile?.name || 'Salon'),
                          })}
                  </span>
                  <span className="text-muted">
                    {t('Maks: {kg} kg', { kg: formatKg(calculation.maxPossibleWeight) })}
                  </span>
                </div>
                {compatibleInventory.length === 0 ? (
                  <div className="text-[11px] text-amber-500">{t('Bu barla uyumlu kayıtlı plaka bulunmuyor.')}</div>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {compatibleInventory.map((item) => (
                      <span
                        key={`${item.weight_kg}-${item.bore ?? 'wide'}`}
                        className="rounded-md bg-card px-1.5 py-0.5 text-[10px] font-semibold text-fg-secondary border border-line"
                      >
                        {item.count}× {formatKg(item.weight_kg)} kg
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1 border-t border-line/70 pt-2 text-[10px]">
                  <span className="font-bold text-muted">{t('Boşta:')}</span>
                  {freeSummary.free.length === 0 ? (
                    <span className="text-muted">{t('Tüm plakalar istasyonlarda takılı')}</span>
                  ) : (
                    freeSummary.free.map((item) => (
                      <span
                        key={`${item.weight_kg}-${item.bore ?? 'wide'}`}
                        className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-bold text-emerald-600 dark:text-emerald-400"
                      >
                        {item.count}× {formatKg(item.weight_kg)} kg
                        {item.bore === 'narrow' ? ` (${t('Dar')})` : ''}
                      </span>
                    ))
                  )}
                </div>

                <div className="text-[10px] text-muted">
                  {editBefore}
                  <strong>{t('Profil → Ekipman & Plaka')}</strong>
                  {editAfter}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {stations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-subtle/40 p-5 text-center text-xs text-muted">
                  {emptyBefore}
                  <strong>{t('Profil → Ekipman & Plaka → İstasyonlar')}</strong>
                  {emptyAfter}
                </div>
              ) : (
                stations.map((st) => {
                  const { bar, totalWeight } = computeStationWeight(st, bars);
                  const groupedMap = new Map<number, number>();
                  for (const p of st.plates_per_side) {
                    groupedMap.set(p, (groupedMap.get(p) ?? 0) + 1);
                  }
                  const setupStr =
                    groupedMap.size > 0
                      ? Array.from(groupedMap.entries())
                          .sort((a, b) => b[0] - a[0])
                          .map(([kg, cnt]) => `${cnt}×${formatKg(kg)} kg`)
                          .join(' + ')
                      : t('Yalnızca boş bar');

                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setBarId(bar.id);
                        setTargetWeight(String(totalWeight));
                        setPairMode(st.quantity >= 2 && Boolean(bar.supports_pair));
                        setTab('calc');
                      }}
                      className="w-full rounded-2xl border border-line bg-subtle/50 p-3 text-left space-y-1.5 transition-colors hover:border-accent/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0 text-xs font-bold text-fg">
                          <Layers className="h-3.5 w-3.5 text-accent-text shrink-0" />
                          <span className="truncate">{displayName(st.name)}</span>
                        </div>
                        <span className="shrink-0 rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[11px] font-extrabold text-emerald-500">
                          {st.quantity > 1 ? `${st.quantity}× ` : ''}
                          {formatKg(totalWeight)} kg
                        </span>
                      </div>

                      <div className="text-[11px] font-medium text-accent-text">
                        {t(bar.single_sided ? '{bar} + Pimde {setup}' : '{bar} + Her yana {setup}', {
                          bar: formatBarOptionLabel(bar),
                          setup: setupStr,
                        })}
                      </div>

                      {st.plates_per_side.length > 0 && (
                        <div className="flex items-center gap-0.5 pt-0.5 overflow-x-auto">
                          <span className="h-1.5 w-3 rounded-l-full bg-slate-500 shrink-0" />
                          {st.plates_per_side.map((p, idx) => {
                            const style = getPlateStyle(p);
                            return (
                              <span
                                key={idx}
                                className={`inline-flex h-5 min-w-6 shrink-0 items-center justify-center rounded px-1 text-[9px] font-extrabold ${style.bg}`}
                              >
                                {formatKg(p)}
                              </span>
                            );
                          })}
                          <span className="h-1.5 w-1.5 rounded-r-full bg-slate-500 shrink-0" />
                        </div>
                      )}

                      {st.usage && <div className="text-[11px] text-muted">{st.usage}</div>}
                    </button>
                  );
                })
              )}

              <div className="rounded-xl border border-line bg-subtle/30 p-3 space-y-1.5 text-[11px]">
                <div className="font-bold text-fg-secondary">{t('Boşta Kalan Plakalar (Dinamik)')}</div>
                {freeSummary.free.length === 0 ? (
                  <div className="text-muted">{t('Tüm kayıtlı plakalar istasyonlarda kurulu.')}</div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {freeSummary.free.map((item) => (
                      <span
                        key={`${item.weight_kg}-${item.bore ?? 'wide'}`}
                        className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400"
                      >
                        {item.count}× {formatKg(item.weight_kg)} kg{' '}
                        <span className="opacity-75">
                          ({t(item.bore === 'narrow' ? 'Dar' : 'Geniş')})
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                {freeSummary.shortages.length > 0 && (
                  <div className="flex items-start gap-1.5 pt-1 text-amber-500 font-medium">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      {t('Envanter aşımı:')}{' '}
                      {freeSummary.shortages
                        .map((s) => t('{n}× {kg} kg eksik', { n: s.missing, kg: formatKg(s.weight_kg) }))
                        .join(', ')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </ViewportPortal>
  );
}
