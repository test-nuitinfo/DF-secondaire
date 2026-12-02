/**
 * Réglages persistés dans IndexedDB : thème, vitesse de simulation,
 * réseau simulé (mode mock). La langue est gérée par I18nProvider.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { kv } from '../offline/db.js';
import { setNetworkOverride } from '../api/mock/networkSim.js';

const DEFAULTS = { themeMode: 'auto', speed: 'demo', networkOverride: 'auto' };
const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    kv.get('settings')
      .then((saved) => saved && setSettings((s) => ({ ...s, ...saved })))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    setNetworkOverride(settings.networkOverride);
  }, [settings.networkOverride]);

  const update = useCallback((patch) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      kv.set('settings', next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({ ...settings, loaded, update }), [settings, loaded, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings doit être utilisé dans <SettingsProvider>');
  return ctx;
}
