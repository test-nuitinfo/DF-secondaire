/**
 * Notifications (toasts) + région ARIA live pour les lecteurs d'écran.
 * notify({ title, body, level: 'info'|'success'|'warning'|'danger', icon, action:{label,onClick}, timeout })
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import './notifications.css';

const NotificationsContext = createContext(null);
const MAX_VISIBLE = 4;

export function NotificationsProvider({ children }) {
  const [items, setItems] = useState([]);
  const counter = useRef(0);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setItems((list) => list.filter((n) => n.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const notify = useCallback(
    ({ timeout = 6000, level = 'info', dedupeKey, ...rest }) => {
      const id = ++counter.current;
      setItems((list) => {
        const filtered = dedupeKey ? list.filter((n) => n.dedupeKey !== dedupeKey) : list;
        return [...filtered, { id, level, dedupeKey, ...rest }].slice(-MAX_VISIBLE);
      });
      if (timeout > 0) timers.current.set(id, setTimeout(() => dismiss(id), timeout));
      return id;
    },
    [dismiss],
  );

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);
  return (
    <NotificationsContext.Provider value={value}>
      {children}
      <Toaster items={items} onDismiss={dismiss} />
    </NotificationsContext.Provider>
  );
}

function Toaster({ items, onDismiss }) {
  const { t } = useI18n();
  return (
    <div className="toaster" role="region" aria-label="Notifications">
      <div aria-live="polite" className="visually-hidden">
        {items.length ? `${items[items.length - 1].title}. ${items[items.length - 1].body || ''}` : ''}
      </div>
      {items.map((n) => (
        <div key={n.id} className={`toast toast--${n.level}`} role={n.level === 'danger' ? 'alert' : 'status'}>
          <span className="toast__icon" aria-hidden="true"><Icon name={n.icon || n.level} /></span>
          <div className="toast__content">
            <strong className="toast__title">{n.title}</strong>
            {n.body && <p className="toast__body">{n.body}</p>}
            {n.action && (
              <button type="button" className="toast__action" onClick={() => { n.action.onClick(); onDismiss(n.id); }}>
                {n.action.label}
              </button>
            )}
          </div>
          <button type="button" className="toast__close" onClick={() => onDismiss(n.id)} aria-label={t('common.close')}>
            <Icon name="close" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications doit être utilisé dans <NotificationsProvider>');
  return ctx;
}
