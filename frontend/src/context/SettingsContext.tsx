import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_UNITS, type UnitPreference } from '@/utils/units';
import type { UserPreferences } from '@/types/weather';

export type Theme = 'dark' | 'light' | 'system';

interface SettingsContextValue {
  theme: Theme;
  units: UnitPreference;
  setTheme: (theme: Theme) => void;
  setUnits: (units: Partial<UnitPreference>) => void;
  applyRemotePreferences: (prefs: Partial<UserPreferences>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

function resolveSystemTheme(): 'dark' | 'light' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => (localStorage.getItem('skyvanta.theme') as Theme) || 'dark');
  const [units, setUnitsState] = useState<UnitPreference>(() => readStored<UnitPreference>('skyvanta.units', DEFAULT_UNITS));

  useEffect(() => {
    const applied = theme === 'system' ? resolveSystemTheme() : theme;
    document.documentElement.classList.toggle('dark', applied === 'dark');
    localStorage.setItem('skyvanta.theme', theme);
  }, [theme]);

  useEffect(() => {
    if (theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => document.documentElement.classList.toggle('dark', media.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [theme]);

  const setUnits = useCallback((next: Partial<UnitPreference>) => {
    setUnitsState((current) => {
      const updated = { ...current, ...next };
      localStorage.setItem('skyvanta.units', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const applyRemotePreferences = useCallback((prefs: Partial<UserPreferences>) => {
    if (prefs.temperature_unit || prefs.wind_unit || prefs.pressure_unit || prefs.precipitation_unit) {
      setUnits({
        temperature_unit: prefs.temperature_unit ?? units.temperature_unit,
        wind_unit: prefs.wind_unit ?? units.wind_unit,
        pressure_unit: prefs.pressure_unit ?? units.pressure_unit,
        precipitation_unit: prefs.precipitation_unit ?? units.precipitation_unit,
      });
    }
    if (prefs.theme) setThemeState(prefs.theme);
  }, [setUnits, units]);

  const value = useMemo(() => ({ theme, units, setTheme: setThemeState, setUnits, applyRemotePreferences }), [theme, units, setUnits, applyRemotePreferences]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within SettingsProvider');
  return context;
}
