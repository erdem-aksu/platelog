'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
  NutritionGoals,
  PlateInventoryItem,
  Profile,
  StationPreset,
  ThemeMode,
} from '@/lib/types';
import { apiFetch } from '@/lib/api-client';

interface ProfileContextValue {
  profiles: Profile[];
  activeProfileId: string;
  activeProfile: Profile | null;
  setActiveProfileId: (id: string) => void;
  refreshProfiles: () => Promise<void>;
  activeDraft: ActiveWorkoutDraft | null;
  saveDraft: (draft: ActiveWorkoutDraft | null) => void;
  loadingProfiles: boolean;
  theme: ThemeMode;
  setProfileTheme: (theme: ThemeMode) => Promise<void>;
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
  const [activeProfileId, setActiveProfileIdState] = useState<string>('');
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [loadingProfiles, setLoadingProfiles] = useState(true);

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
      const res = await apiFetch('/api/profiles', { cache: 'no-store' });
      const data = await res.json();
      const list: Profile[] = data.profiles || [];
      setProfiles(list);

      const validProfile = list.find((p) => p.id === storedId) || list[0];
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
        applyThemeToDocument(validProfile.theme === 'dark' ? 'dark' : 'light');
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

  const setProfilePlateInventory = useCallback(
    async (items: PlateInventoryItem[]) => {
      const normalized = normalizePlateInventory(items);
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
    [activeProfileId]
  );

  const setProfileBarInventory = useCallback(
    async (items: BarInventoryItem[]) => {
      const normalized = normalizeBarInventory(items);
      const nextBars =
        normalized.length > 0 ? normalized : DEFAULT_BAR_INVENTORY.map((b) => ({ ...b }));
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
    [activeProfileId]
  );

  const setProfileStationPresets = useCallback(
    async (items: StationPreset[]) => {
      const normalized = normalizeStationPresets(items);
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
    [activeProfileId]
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
        activeProfileId,
        activeProfile,
        setActiveProfileId,
        refreshProfiles,
        activeDraft,
        saveDraft,
        loadingProfiles,
        theme,
        setProfileTheme,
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
