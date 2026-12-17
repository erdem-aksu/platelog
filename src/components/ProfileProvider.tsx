'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  DEFAULT_BAR_INVENTORY,
  normalizeBarInventory,
  normalizePlateInventory,
  normalizeStationPresets,
} from '@/lib/plates';
import { normalizeNutritionGoals } from '@/lib/nutrition';
import type {
  ActiveWorkoutDraft,
  BarInventoryItem,
  Gym,
  NutritionGoals,
  PlateInventoryItem,
  Profile,
  StationPreset,
  ThemeMode,
} from '@/lib/types';
import { apiFetch } from '@/lib/api-client';

interface ProfileContextValue {
  profiles: Profile[];
  gyms: Gym[];
  activeProfileId: string;
  activeProfile: Profile | null;
  activeGym: Gym | null;
  setActiveProfileId: (id: string) => void;
  refreshProfiles: () => Promise<void>;
  activeDraft: ActiveWorkoutDraft | null;
  saveDraft: (draft: ActiveWorkoutDraft | null) => void;
  loadingProfiles: boolean;
  theme: ThemeMode;
  setProfileTheme: (theme: ThemeMode) => Promise<void>;
  setProfileActiveGym: (gymId: string) => Promise<void>;
  createGym: (input: {
    name: string;
    preset?: 'home' | 'commercial';
    copy_from_gym_id?: string;
    activate?: boolean;
  }) => Promise<Gym | null>;
  updateGym: (
    gymId: string,
    patch: Partial<
      Pick<
        Gym,
        'name' | 'plate_inventory' | 'bar_inventory' | 'station_presets' | 'fixed_dumbbells'
      >
    >
  ) => Promise<void>;
  deleteGym: (gymId: string) => Promise<boolean>;
  setProfilePlateInventory: (items: PlateInventoryItem[]) => Promise<void>;
  setProfileBarInventory: (items: BarInventoryItem[]) => Promise<void>;
  setProfileStationPresets: (items: StationPreset[]) => Promise<void>;
  setProfileNutritionGoals: (goals: NutritionGoals) => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

const PROFILE_KEY = 'platelog_profile_id';
const THEME_KEY = 'platelog_theme';
const draftKeyFor = (profileId: string) => `platelog_draft_${profileId}`;

function applyThemeToDocument(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  const color = theme === 'dark' ? '#0b0d12' : '#f4f6fa';
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length > 0) {
    metas.forEach((m) => m.setAttribute('content', color));
  } else {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = color;
    document.head.appendChild(meta);
  }
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [activeProfileId, setActiveProfileIdState] = useState<string>('');
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const profilesLoadedRef = useRef(false);
  const pendingThemeRef = useRef<ThemeMode | null>(null);

  const loadDraftFromStorage = useCallback((pid: string) => {
    if (!pid) {
      setActiveDraft(null);
      return;
    }
    try {
      const raw = window.localStorage.getItem(draftKeyFor(pid));
      if (!raw) {
        setActiveDraft(null);
        return;
      }
      setActiveDraft(JSON.parse(raw) as ActiveWorkoutDraft);
    } catch {
      setActiveDraft(null);
    }
  }, []);

  const refreshProfiles = useCallback(async () => {
    let storedId = '';
    try {
      storedId = window.localStorage.getItem(PROFILE_KEY) || '';
    } catch {
      storedId = '';
    }
    if (storedId) {
      setActiveProfileIdState(storedId);
      loadDraftFromStorage(storedId);
    }

    try {
      const [res, gRes] = await Promise.all([
        apiFetch('/api/profiles', { cache: 'no-store' }),
        apiFetch('/api/gyms', { cache: 'no-store' }),
      ]);
      const data = await res.json();
      const gymData = gRes.ok ? await gRes.json() : { gyms: [] };
      let list: Profile[] = data.profiles || [];
      const validProfile = list.find((p) => p.id === storedId) || list[0];

      // A theme tap made before the profiles arrived wins over the stored theme and is saved now.
      const pendingTheme = pendingThemeRef.current;
      pendingThemeRef.current = null;
      if (pendingTheme && validProfile) {
        list = list.map((p) => (p.id === validProfile.id ? { ...p, theme: pendingTheme } : p));
        apiFetch(`/api/profiles/${encodeURIComponent(validProfile.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ theme: pendingTheme }),
        }).catch((err) => console.error('Tema kaydedilemedi:', err));
      }
      profilesLoadedRef.current = true;
      setProfiles(list);
      setGyms(gymData.gyms || []);

      const validId = validProfile?.id || storedId;
      if (validId !== storedId) {
        setActiveProfileIdState(validId);
        loadDraftFromStorage(validId);
        if (validId) {
          try {
            window.localStorage.setItem(PROFILE_KEY, validId);
          } catch {
            // ignore storage error
          }
        }
      }
      if (validProfile) {
        applyThemeToDocument(pendingTheme ?? validProfile.theme === 'dark' ? 'dark' : 'light');
      }
    } catch (err) {
      console.error('Profiller yüklenemedi:', err);
    } finally {
      setLoadingProfiles(false);
    }
  }, [loadDraftFromStorage]);

  useEffect(() => {
    refreshProfiles();
  }, [refreshProfiles]);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;
  const activeGym =
    gyms.find((g) => g.id === activeProfile?.active_gym_id) || gyms[0] || null;
  const theme: ThemeMode = activeProfile?.theme === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    if (activeProfile) {
      applyThemeToDocument(activeProfile.theme === 'dark' ? 'dark' : 'light');
    }
  }, [activeProfile, pathname]);

  const setActiveProfileId = useCallback(
    (id: string) => {
      setActiveProfileIdState(id);
      try {
        window.localStorage.setItem(PROFILE_KEY, id);
      } catch {
        // ignore storage error
      }
      loadDraftFromStorage(id);
      const p = profiles.find((x) => x.id === id);
      if (p) {
        applyThemeToDocument(p.theme === 'dark' ? 'dark' : 'light');
      }
    },
    [loadDraftFromStorage, profiles]
  );

  const setProfileTheme = useCallback(
    async (nextTheme: ThemeMode) => {
      applyThemeToDocument(nextTheme);
      if (!profilesLoadedRef.current) {
        pendingThemeRef.current = nextTheme;
        return;
      }
      setProfiles((prev) =>
        prev.map((p) => (p.id === activeProfileId ? { ...p, theme: nextTheme } : p))
      );
      try {
        await apiFetch(`/api/profiles/${encodeURIComponent(activeProfileId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ theme: nextTheme }),
        });
      } catch (err) {
        console.error('Tema kaydedilemedi:', err);
      }
    },
    [activeProfileId]
  );

  const applyGymToLocalState = useCallback((updatedGym: Gym) => {
    setGyms((prev) => {
      const exists = prev.some((g) => g.id === updatedGym.id);
      return exists ? prev.map((g) => (g.id === updatedGym.id ? updatedGym : g)) : [...prev, updatedGym];
    });
    setProfiles((prev) =>
      prev.map((p) =>
        p.active_gym_id === updatedGym.id
          ? {
              ...p,
              plate_inventory: updatedGym.plate_inventory,
              bar_inventory: updatedGym.bar_inventory,
              station_presets: updatedGym.station_presets,
              fixed_dumbbells: updatedGym.fixed_dumbbells,
            }
          : p
      )
    );
  }, []);

  const setProfileActiveGym = useCallback(
    async (gymId: string) => {
      const targetGym = gyms.find((g) => g.id === gymId);
      if (targetGym) {
        setProfiles((prev) =>
          prev.map((p) =>
            p.id === activeProfileId
              ? {
                  ...p,
                  active_gym_id: targetGym.id,
                  plate_inventory: targetGym.plate_inventory,
                  bar_inventory: targetGym.bar_inventory,
                  station_presets: targetGym.station_presets,
                  fixed_dumbbells: targetGym.fixed_dumbbells,
                }
              : p
          )
        );
      }
      try {
        const res = await apiFetch(`/api/profiles/${encodeURIComponent(activeProfileId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ active_gym_id: gymId }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.profile) {
            setProfiles((prev) =>
              prev.map((p) => (p.id === activeProfileId ? data.profile : p))
            );
          }
        }
      } catch (err) {
        console.error('Aktif salon güncellenemedi:', err);
      }
    },
    [activeProfileId, gyms]
  );

  const createGym = useCallback(
    async (input: {
      name: string;
      preset?: 'home' | 'commercial';
      copy_from_gym_id?: string;
      activate?: boolean;
    }) => {
      try {
        const res = await apiFetch('/api/gyms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: input.name,
            preset: input.preset,
            copy_from_gym_id: input.copy_from_gym_id,
            profile_id: input.activate !== false ? activeProfileId : undefined,
          }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        const created = data.gym as Gym | undefined;
        if (!created) return null;
        setGyms((prev) => [...prev, created]);
        if (input.activate !== false) {
          setProfiles((prev) =>
            prev.map((p) =>
              p.id === activeProfileId
                ? {
                    ...p,
                    active_gym_id: created.id,
                    plate_inventory: created.plate_inventory,
                    bar_inventory: created.bar_inventory,
                    station_presets: created.station_presets,
                    fixed_dumbbells: created.fixed_dumbbells,
                  }
                : p
            )
          );
        }
        return created;
      } catch (err) {
        console.error('Salon oluşturulamadı:', err);
        return null;
      }
    },
    [activeProfileId]
  );

  const updateGym = useCallback(
    async (
      gymId: string,
      patch: Partial<
        Pick<
          Gym,
          'name' | 'plate_inventory' | 'bar_inventory' | 'station_presets' | 'fixed_dumbbells'
        >
      >
    ) => {
      const existing = gyms.find((g) => g.id === gymId);
      if (existing) {
        applyGymToLocalState({ ...existing, ...patch });
      }
      try {
        const res = await apiFetch(`/api/gyms/${encodeURIComponent(gymId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.gym) applyGymToLocalState(data.gym as Gym);
        }
      } catch (err) {
        console.error('Salon güncellenemedi:', err);
      }
    },
    [applyGymToLocalState, gyms]
  );

  const deleteGym = useCallback(
    async (gymId: string) => {
      try {
        const res = await apiFetch(`/api/gyms/${encodeURIComponent(gymId)}`, {
          method: 'DELETE',
        });
        if (!res.ok) return false;
        await refreshProfiles();
        return true;
      } catch (err) {
        console.error('Salon silinemedi:', err);
        return false;
      }
    },
    [refreshProfiles]
  );

  const setProfilePlateInventory = useCallback(
    async (items: PlateInventoryItem[]) => {
      const normalized = normalizePlateInventory(items);
      const targetGymId = activeProfile?.active_gym_id || activeGym?.id;
      if (targetGymId) {
        await updateGym(targetGymId, { plate_inventory: normalized });
        return;
      }
      setProfiles((prev) =>
        prev.map((p) => (p.id === activeProfileId ? { ...p, plate_inventory: normalized } : p))
      );
      try {
        await apiFetch(`/api/profiles/${encodeURIComponent(activeProfileId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plate_inventory: normalized }),
        });
      } catch (err) {
        console.error('Plaka envanteri kaydedilemedi:', err);
      }
    },
    [activeGym?.id, activeProfile?.active_gym_id, activeProfileId, updateGym]
  );

  const setProfileBarInventory = useCallback(
    async (items: BarInventoryItem[]) => {
      const normalized = normalizeBarInventory(items);
      const nextBars =
        normalized.length > 0 ? normalized : DEFAULT_BAR_INVENTORY.map((b) => ({ ...b }));
      const targetGymId = activeProfile?.active_gym_id || activeGym?.id;
      if (targetGymId) {
        await updateGym(targetGymId, { bar_inventory: nextBars });
        return;
      }
      setProfiles((prev) =>
        prev.map((p) => (p.id === activeProfileId ? { ...p, bar_inventory: nextBars } : p))
      );
      try {
        await apiFetch(`/api/profiles/${encodeURIComponent(activeProfileId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bar_inventory: nextBars }),
        });
      } catch (err) {
        console.error('Bar envanteri kaydedilemedi:', err);
      }
    },
    [activeGym?.id, activeProfile?.active_gym_id, activeProfileId, updateGym]
  );

  const setProfileStationPresets = useCallback(
    async (items: StationPreset[]) => {
      const normalized = normalizeStationPresets(items);
      const targetGymId = activeProfile?.active_gym_id || activeGym?.id;
      if (targetGymId) {
        await updateGym(targetGymId, { station_presets: normalized });
        return;
      }
      setProfiles((prev) =>
        prev.map((p) => (p.id === activeProfileId ? { ...p, station_presets: normalized } : p))
      );
      try {
        await apiFetch(`/api/profiles/${encodeURIComponent(activeProfileId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ station_presets: normalized }),
        });
      } catch (err) {
        console.error('Sabit istasyonlar kaydedilemedi:', err);
      }
    },
    [activeGym?.id, activeProfile?.active_gym_id, activeProfileId, updateGym]
  );

  const setProfileNutritionGoals = useCallback(
    async (goals: NutritionGoals) => {
      const normalized = normalizeNutritionGoals(goals);
      setProfiles((prev) =>
        prev.map((p) => (p.id === activeProfileId ? { ...p, nutrition_goals: normalized } : p))
      );
      try {
        await apiFetch(`/api/profiles/${encodeURIComponent(activeProfileId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nutrition_goals: normalized }),
        });
      } catch (err) {
        console.error('Beslenme hedefleri kaydedilemedi:', err);
      }
    },
    [activeProfileId]
  );

  const saveDraft = useCallback(
    (draft: ActiveWorkoutDraft | null) => {
      setActiveDraft((prev) => {
        const targetId = draft?.profile_id || prev?.profile_id || activeProfileId;
        try {
          if (draft) {
            window.localStorage.setItem(draftKeyFor(targetId), JSON.stringify(draft));
          } else {
            window.localStorage.removeItem(draftKeyFor(targetId));
          }
        } catch {
          // ignore storage error
        }
        return draft;
      });
    },
    [activeProfileId]
  );

  return (
    <ProfileContext.Provider
      value={{
        profiles,
        gyms,
        activeProfileId,
        activeProfile,
        activeGym,
        setActiveProfileId,
        refreshProfiles,
        activeDraft,
        saveDraft,
        loadingProfiles,
        theme,
        setProfileTheme,
        setProfileActiveGym,
        createGym,
        updateGym,
        deleteGym,
        setProfilePlateInventory,
        setProfileBarInventory,
        setProfileStationPresets,
        setProfileNutritionGoals,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside ProfileProvider');
  return ctx;
}
