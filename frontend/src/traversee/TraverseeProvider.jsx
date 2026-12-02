/**
 * TraverseeProvider — moteur temps réel du mode « Traversée sous la Manche ».
 *  - fait avancer la navette (vitesse : réelle 35 min / démo 3 min / rapide 1 min)
 *  - déclenche les événements (tunnel, remous, frontière, pause…) → notifications
 *  - enregistre chaque événement dans le journal + l'envoie au backend (outbox)
 *  - pilote la langue automatique (côté UK → EN, côté FR → FR)
 *  - pilote la zone réseau simulée (mode mock)
 *  - persiste l'état dans IndexedDB : on reprend où on en était après un rechargement
 *
 * Quand le backend fournira la position réelle (GPS/odométrie), il suffira
 * d'appeler `syncProgress(p)` au lieu du minuteur local.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  DURATIONS, depthAt, eventsBetween, factAt, isInTunnel, kmAt, networkZoneAt, phaseAt, remainingSeconds, sideAt, speedAt, turbulenceAt,
} from './journey.js';
import { kv } from '../offline/db.js';
import { submitJourneyEvent } from '../api/endpoints.js';
import { setNetworkZone } from '../api/mock/networkSim.js';
import { useSettings } from '../components/SettingsProvider.jsx';
import { useNotifications } from '../components/NotificationsProvider.jsx';
import { detectBrowserLanguage, translate, useI18n } from '../i18n/I18nProvider.jsx';
import { navigate, ROUTES } from '../components/router.jsx';

const STORAGE_KEY = 'journey.state';
const initialState = { status: 'idle', progress: 0, fired: [], log: [], startedAt: null, pauseReason: null, restored: false };

export function journeyReducer(state, action) {
  switch (action.type) {
    case 'RESTORE':
      return { ...initialState, ...action.state, restored: true };
    case 'START':
      return { ...initialState, status: 'running', startedAt: Date.now(), restored: true };
    case 'PAUSE':
      return state.status === 'running' ? { ...state, status: 'paused', pauseReason: action.reason || 'user' } : state;
    case 'RESUME':
      return state.status === 'paused' ? { ...state, status: 'running', pauseReason: null } : state;
    case 'RESET':
      return { ...initialState, restored: true };
    case 'SET_PROGRESS':
    case 'TICK': {
      if (action.type === 'TICK' && state.status !== 'running') return state;
      const to = Math.min(1, action.type === 'TICK' ? state.progress + action.delta : Math.max(0, action.progress));
      if (to < state.progress) return { ...state, progress: to };
      const newEvents = eventsBetween(state.progress, to, state.fired);
      return {
        ...state,
        progress: to,
        status: to >= 1 ? 'arrived' : state.status,
        fired: newEvents.length ? [...state.fired, ...newEvents.map((e) => e.id)] : state.fired,
        log: newEvents.length
          ? [...state.log, ...newEvents.map((e) => ({ id: e.id, type: e.type, level: e.level, icon: e.icon, progress: e.at, time: Date.now() }))]
          : state.log,
      };
    }
    default:
      return state;
  }
}

const TraverseeContext = createContext(null);

export function TraverseeProvider({ children }) {
  const [state, dispatch] = useReducer(journeyReducer, initialState);
  const { speed } = useSettings();
  const { notify } = useNotifications();
  const i18n = useI18n();
  const durationS = DURATIONS[speed] || DURATIONS.demo;
  const processedLog = useRef(0);
  const lastSave = useRef(0);
  const prevSide = useRef(null);
  const i18nRef = useRef(i18n);
  i18nRef.current = i18n;

  /* 1. Restauration depuis IndexedDB */
  useEffect(() => {
    kv.get(STORAGE_KEY)
      .then((saved) => {
        if (saved && saved.status && saved.status !== 'idle') {
          processedLog.current = saved.log?.length || 0;
          prevSide.current = sideAt(saved.progress);
          dispatch({ type: 'RESTORE', state: saved });
        } else dispatch({ type: 'RESTORE', state: {} });
      })
      .catch(() => dispatch({ type: 'RESTORE', state: {} }));
  }, []);

  /* 2. Horloge de simulation (basée sur le temps réel écoulé → robuste aux onglets en arrière-plan) */
  useEffect(() => {
    if (state.status !== 'running') return undefined;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      dispatch({ type: 'TICK', delta: dt / durationS });
    }, 250);
    return () => clearInterval(id);
  }, [state.status, durationS]);

  /* 3. Persistance (au changement de statut + toutes les 2 s) */
  useEffect(() => {
    if (!state.restored) return;
    const now = Date.now();
    if (state.status === 'running' && now - lastSave.current < 2000) return;
    lastSave.current = now;
    const { restored, ...toSave } = state;
    kv.set(STORAGE_KEY, toSave).catch(() => {});
  }, [state]);

  const active = state.status === 'running' || state.status === 'paused' || state.status === 'arrived';
  const side = sideAt(state.progress);

  /* 4. Langue automatique selon le côté de la frontière */
  useEffect(() => {
    if (!state.restored) return;
    const { setAutoLanguage, mode } = i18nRef.current;
    if (!active) {
      setAutoLanguage(detectBrowserLanguage());
      prevSide.current = null;
      return;
    }
    const lang = side === 'uk' ? 'en' : 'fr';
    setAutoLanguage(lang);
    if (prevSide.current && prevSide.current !== side && mode === 'auto') {
      notify({ title: translate(lang, 'events.lang_changed.title'), body: translate(lang, 'events.lang_changed.body'), level: 'info', icon: 'globe', dedupeKey: 'lang' });
    }
    prevSide.current = side;
  }, [active, side, state.restored, notify]);

  /* 5. Zone réseau simulée (utilisée seulement par le mock) */
  const zone = active && state.status !== 'arrived' ? networkZoneAt(state.progress) : 'good';
  useEffect(() => {
    setNetworkZone(zone);
  }, [zone]);

  /* 6. Traitement des nouveaux événements : notification + journal backend */
  useEffect(() => {
    const fresh = state.log.slice(processedLog.current);
    processedLog.current = state.log.length;
    if (!fresh.length) return;
    const { mode, lang } = i18nRef.current;
    fresh.forEach((ev) => {
      const evLang = mode === 'auto' ? (sideAt(ev.progress) === 'uk' ? 'en' : 'fr') : lang;
      const tr = (k) => translate(evLang, k);
      notify({
        title: tr(`events.${ev.type}.title`),
        body: tr(`events.${ev.type}.body`),
        level: ev.level,
        icon: ev.icon,
        timeout: ev.type === 'pause_suggest' ? 12000 : 6000,
        action: ev.type === 'pause_suggest' ? { label: tr('crossing.familyPause'), onClick: () => navigate(ROUTES.PAUSE) } : undefined,
      });
      if (ev.type === 'turbulence' && navigator.vibrate) navigator.vibrate([120, 60, 120, 60, 200]);
      submitJourneyEvent({
        eventId: ev.id, type: ev.type, progress: ev.progress, km: kmAt(ev.progress),
        occurredAt: new Date(ev.time).toISOString(), lang: evLang,
      }).catch(() => {});
    });
  }, [state.log, notify]);

  const start = useCallback(() => { processedLog.current = 0; dispatch({ type: 'START' }); }, []);
  const pause = useCallback((reason) => dispatch({ type: 'PAUSE', reason }), []);
  const resume = useCallback(() => dispatch({ type: 'RESUME' }), []);
  const reset = useCallback(() => { processedLog.current = 0; dispatch({ type: 'RESET' }); }, []);
  /** Point d'intégration : position réelle fournie par le backend */
  const syncProgress = useCallback((progress) => dispatch({ type: 'SET_PROGRESS', progress }), []);

  const p = state.progress;
  const value = useMemo(
    () => ({
      ...state,
      active,
      durationS,
      phase: state.status === 'idle' ? 'boarding' : phaseAt(p),
      km: kmAt(p),
      depth: depthAt(p),
      speedKmh: speedAt(p, state.status === 'running'),
      inTunnel: active && isInTunnel(p),
      side,
      turbulence: state.status === 'running' ? turbulenceAt(p) : null,
      fact: factAt(p),
      remainingS: remainingSeconds(p, durationS),
      elapsedS: Math.round(p * durationS),
      percent: Math.floor(p * 100),
      networkZone: zone,
      start, pause, resume, reset, syncProgress,
    }),
    [state, active, durationS, p, side, zone, start, pause, resume, reset, syncProgress],
  );

  return <TraverseeContext.Provider value={value}>{children}</TraverseeContext.Provider>;
}

export function useTraversee() {
  const ctx = useContext(TraverseeContext);
  if (!ctx) throw new Error('useTraversee doit être utilisé dans <TraverseeProvider>');
  return ctx;
}
