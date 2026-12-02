/**
 * ConnectionProvider — expose l'état de connexion (online/unstable/offline),
 * la latence, le nombre d'actions en attente, et déclenche la synchronisation
 * de l'outbox au retour du réseau. Notifie l'utilisateur des changements.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createConnectionMonitor, STATUS } from './connection.js';
import { flush, pendingCount, startAutoSync, subscribeOutbox } from './outbox.js';
import { requestBackgroundSync } from './registerSW.js';
import { useNotifications } from '../components/NotificationsProvider.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { subscribeNetworkSim } from '../api/mock/networkSim.js';

const ConnectionContext = createContext(null);

export function ConnectionProvider({ children }) {
  const { notify } = useNotifications();
  const { t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;
  const [conn, setConn] = useState({ status: STATUS.ONLINE, latency: null, lastCheck: null });
  const [pending, setPending] = useState(0);
  const monitorRef = useRef(null);

  useEffect(() => {
    const monitor = createConnectionMonitor({ intervalMs: 5000 });
    monitorRef.current = monitor;
    const unsub = monitor.subscribe((state, prev) => {
      setConn(state);
      if (state.status === prev) return;
      const key = { offline: 'net_offline', unstable: 'net_unstable', online: 'net_online' }[state.status];
      const level = { offline: 'danger', unstable: 'warning', online: 'success' }[state.status];
      const icon = { offline: 'wifi-off', unstable: 'wifi-weak', online: 'wifi' }[state.status];
      notify({ title: tRef.current(`events.${key}.title`), body: tRef.current(`events.${key}.body`), level, icon, dedupeKey: 'network' });
      if (state.status === STATUS.ONLINE) flush().catch(() => {});
      if (state.status === STATUS.OFFLINE) requestBackgroundSync();
    });
    monitor.start();
    // Quand la zone réseau simulée change, on re-sonde immédiatement
    const unsubSim = subscribeNetworkSim(() => monitor.probeNow());
    return () => { unsub(); unsubSim(); monitor.stop(); };
  }, [notify]);

  useEffect(() => {
    const stopSync = startAutoSync({ intervalMs: 10000 });
    pendingCount().then(setPending).catch(() => {});
    const unsub = subscribeOutbox(async (e) => {
      setPending(await pendingCount());
      if (e.type === 'flushed' && e.sent > 0) {
        notify({
          title: tRef.current('events.sync_done.title'),
          body: tRef.current('events.sync_done.body', { count: e.sent }),
          level: 'success', icon: 'sync', dedupeKey: 'sync', timeout: 4000,
        });
      }
    });
    return () => { stopSync(); unsub(); };
  }, [notify]);

  const syncNow = useCallback(() => flush(), []);
  const probeNow = useCallback(() => monitorRef.current?.probeNow(), []);
  const value = useMemo(() => ({ ...conn, pending, syncNow, probeNow }), [conn, pending, syncNow, probeNow]);
  return <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>;
}

export function useConnection() {
  const ctx = useContext(ConnectionContext);
  if (!ctx) throw new Error('useConnection doit être utilisé dans <ConnectionProvider>');
  return ctx;
}
