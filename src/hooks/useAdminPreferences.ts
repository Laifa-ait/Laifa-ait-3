import { useState, useEffect, useCallback } from "react";
import {
  AdminDensity,
  AdminWorkspacePreferences,
  AutoRefreshInterval,
  DEFAULT_ADMIN_PREFERENCES,
} from "../types/adminSettings";

const STORAGE_KEY = "olmart:admin:workspace_preferences:v2";
const SYNC_EVENT = "olmart:admin-prefs-updated";

const VALID_DENSITIES: ReadonlyArray<AdminDensity> = ["comfortable", "compact"];
const VALID_INTERVALS: ReadonlyArray<AutoRefreshInterval> = [0, 30, 60, 300];

export function sanitizeAdminPreferences(raw: unknown): AdminWorkspacePreferences {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_ADMIN_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;
  const density = VALID_DENSITIES.includes(obj.density as AdminDensity)
    ? (obj.density as AdminDensity)
    : DEFAULT_ADMIN_PREFERENCES.density;
  const autoRefreshSeconds = VALID_INTERVALS.includes(obj.autoRefreshSeconds as AutoRefreshInterval)
    ? (obj.autoRefreshSeconds as AutoRefreshInterval)
    : DEFAULT_ADMIN_PREFERENCES.autoRefreshSeconds;

  return {
    density,
    sidebarCollapsed:
      typeof obj.sidebarCollapsed === "boolean"
        ? obj.sidebarCollapsed
        : DEFAULT_ADMIN_PREFERENCES.sidebarCollapsed,
    autoRefreshSeconds,
    reducedAnimations:
      typeof obj.reducedAnimations === "boolean"
        ? obj.reducedAnimations
        : DEFAULT_ADMIN_PREFERENCES.reducedAnimations,
  };
}

export function readAdminPreferences(): AdminWorkspacePreferences {
  if (typeof window === "undefined" || !window.localStorage) {
    return { ...DEFAULT_ADMIN_PREFERENCES };
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return { ...DEFAULT_ADMIN_PREFERENCES };
    return sanitizeAdminPreferences(JSON.parse(stored));
  } catch {
    return { ...DEFAULT_ADMIN_PREFERENCES };
  }
}

export function writeAdminPreferences(next: AdminWorkspacePreferences): AdminWorkspacePreferences {
  const sanitized = sanitizeAdminPreferences(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota / private mode failures
    }
    window.dispatchEvent(new CustomEvent<AdminWorkspacePreferences>(SYNC_EVENT, { detail: sanitized }));
  }
  return sanitized;
}

export function useAdminPreferences() {
  const [preferences, setPreferences] = useState<AdminWorkspacePreferences>(() => readAdminPreferences());

  useEffect(() => {
    const handleSync = (evt: Event) => {
      const customEvt = evt as CustomEvent<AdminWorkspacePreferences>;
      if (customEvt.detail) {
        setPreferences(sanitizeAdminPreferences(customEvt.detail));
      } else {
        setPreferences(readAdminPreferences());
      }
    };

    const handleStorage = (evt: StorageEvent) => {
      if (evt.key === STORAGE_KEY) {
        setPreferences(readAdminPreferences());
      }
    };

    window.addEventListener(SYNC_EVENT, handleSync);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, handleSync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const updatePreferences = useCallback((patch: Partial<AdminWorkspacePreferences>) => {
    setPreferences((prev) => writeAdminPreferences({ ...prev, ...patch }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(writeAdminPreferences({ ...DEFAULT_ADMIN_PREFERENCES }));
  }, []);

  return {
    preferences,
    updatePreferences,
    resetPreferences,
  };
}
