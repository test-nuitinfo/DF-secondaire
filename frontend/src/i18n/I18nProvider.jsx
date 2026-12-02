/**
 * I18nProvider — traduction FR/EN avec changement AUTOMATIQUE.
 *  mode "auto" : langue du navigateur hors traversée ; pendant la traversée,
 *                la traversée appelle setAutoLanguage() selon le côté de la
 *                frontière (UK → en, France → fr).
 *  mode "fr" / "en" : choix manuel forcé.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import fr from './locales/fr.js';
import en from './locales/en.js';
import { kv } from '../offline/db.js';

export const DICTIONARIES = { fr, en };
export const SUPPORTED = ['fr', 'en'];

export function detectBrowserLanguage() {
  const langs = typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : [];
  for (const l of langs) {
    const short = String(l || '').slice(0, 2).toLowerCase();
    if (SUPPORTED.includes(short)) return short;
  }
  return 'fr';
}

function lookup(dict, key) {
  return key.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), dict);
}

export function translate(lang, key, params) {
  let value = lookup(DICTIONARIES[lang], key);
  if (value === undefined) value = lookup(DICTIONARIES.fr, key);
  if (value === undefined) {
    if (import.meta.env?.DEV) console.warn(`[i18n] clé manquante : ${key}`);
    return key;
  }
  if (typeof value === 'string' && params) {
    return value.replace(/\{(\w+)\}/g, (_, p) => (params[p] !== undefined ? params[p] : `{${p}}`));
  }
  return value;
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [mode, setModeState] = useState('auto');
  const [autoLang, setAutoLang] = useState(detectBrowserLanguage);

  useEffect(() => {
    kv.get('settings.langMode').then((m) => m && setModeState(m)).catch(() => {});
  }, []);

  const lang = mode === 'auto' ? autoLang : mode;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setMode = useCallback((m) => {
    setModeState(m);
    kv.set('settings.langMode', m).catch(() => {});
  }, []);

  const t = useCallback((key, params) => translate(lang, key, params), [lang]);
  /** Traduction dans l'autre langue (utile pour le quiz bilingue) */
  const tOther = useCallback((key, params) => translate(lang === 'fr' ? 'en' : 'fr', key, params), [lang]);

  const value = useMemo(
    () => ({ lang, mode, setMode, autoLang, setAutoLanguage: setAutoLang, t, tOther }),
    [lang, mode, setMode, autoLang, t, tOther],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n doit être utilisé dans <I18nProvider>');
  return ctx;
}
