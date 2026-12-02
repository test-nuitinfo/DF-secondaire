/** Réglages : thème, langue, simulation, réseau simulé, file d'attente hors ligne. */
import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, Segmented } from './ui.jsx';
import { useSettings } from './SettingsProvider.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { useConnection } from '../offline/ConnectionProvider.jsx';
import { listOutbox, removeEntry, retryFailed, subscribeOutbox } from '../offline/outbox.js';
import { getApiConfig } from '../api/client.js';
import { useTraversee } from '../traversee/TraverseeProvider.jsx';

function OutboxList() {
  const { t, lang } = useI18n();
  const { syncNow } = useConnection();
  const [items, setItems] = useState([]);
  const refresh = useCallback(() => listOutbox().then(setItems).catch(() => {}), []);
  useEffect(() => {
    refresh();
    return subscribeOutbox(refresh);
  }, [refresh]);
  const fmt = new Intl.DateTimeFormat(lang, { timeStyle: 'medium' });
  const hasFailed = items.some((i) => i.status === 'failed');

  return (
    <Card title={t('settings.sync')} icon="sync" actions={<Badge tone={items.length ? 'warning' : 'success'}>{items.length}</Badge>}>
      {items.length === 0 ? (
        <p className="muted">{t('settings.syncEmpty')}</p>
      ) : (
        <ul className="outbox-list" data-testid="outbox-list">
          {items.map((i) => (
            <li key={i.idempotencyKey}>
              <div>
                <strong>{i.method} {i.path}</strong>{' '}
                <Badge tone={i.status === 'failed' ? 'danger' : 'warning'}>{t(`settings.status.${i.status}`)}</Badge>
                <div className="muted outbox-list__meta">
                  {fmt.format(i.createdAt)} · {t('settings.attempts', { n: i.attempts })} · <code title="Idempotency-Key">{i.idempotencyKey.slice(0, 8)}…</code>
                  {i.lastError && <> · {i.lastError}</>}
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => removeEntry(i.idempotencyKey)} aria-label={t('settings.removeItem')}>✕</button>
            </li>
          ))}
        </ul>
      )}
      <div className="row" style={{ marginTop: 'var(--space-4)' }}>
        <Button icon="sync" onClick={syncNow} disabled={!items.length}>{t('settings.syncNow')}</Button>
        {hasFailed && <Button variant="secondary" onClick={retryFailed}>{t('settings.retryFailed')}</Button>}
      </div>
    </Card>
  );
}

export default function SettingsPage() {
  const { t, mode, setMode } = useI18n();
  const s = useSettings();
  const j = useTraversee();
  const api = getApiConfig();

  return (
    <div className="page container">
      <h1 className="page-title">{t('settings.title')}</h1>
      <div className="grid settings-grid">
        <Card>
          <div className="stack">
            <Segmented name="theme" label={t('settings.theme')} value={s.themeMode} onChange={(v) => s.update({ themeMode: v })}
              options={[
                { value: 'auto', label: t('settings.themeAuto'), icon: 'tunnel' },
                { value: 'light', label: t('settings.themeLight'), icon: 'sun' },
                { value: 'dark', label: t('settings.themeDark'), icon: 'moon' },
              ]} />
            <Segmented name="lang" label={t('settings.language')} value={mode} onChange={setMode}
              options={[
                { value: 'auto', label: t('settings.langAuto'), icon: 'globe' },
                { value: 'fr', label: t('settings.langFr') },
                { value: 'en', label: t('settings.langEn') },
              ]} />
          </div>
        </Card>

        <Card title={t('settings.simulation')} icon="train">
          <div className="stack">
            <Segmented name="speed" label={t('settings.speed')} value={s.speed} onChange={(v) => s.update({ speed: v })}
              options={[
                { value: 'real', label: t('settings.speedReal') },
                { value: 'demo', label: t('settings.speedDemo') },
                { value: 'fast', label: t('settings.speedFast') },
              ]} />
            {api.mode === 'mock' && (
              <>
                <Segmented name="net" label={t('settings.network')} value={s.networkOverride} onChange={(v) => s.update({ networkOverride: v })}
                  options={[
                    { value: 'auto', label: t('settings.netAuto') },
                    { value: 'good', label: t('settings.netGood') },
                    { value: 'unstable', label: t('settings.netUnstable') },
                    { value: 'offline', label: t('settings.netOffline') },
                  ]} />
              </>
            )}
            <p className="muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>{t('settings.networkHint')}</p>
            <div><Button variant="ghost" icon="restart" onClick={j.reset}>{t('settings.resetJourney')}</Button></div>
          </div>
        </Card>

        <OutboxList />

        <Card title={t('settings.about')} icon="info">
          <ul className="about-list">
            <li>{t('settings.apiMode', { mode: api.mode === 'mock' ? 'mock (données fictives)' : `réel → ${api.baseUrl}` })}</li>
            <li>Timeout : {api.timeoutMs} ms · Idempotency-Key : UUID v4</li>
            <li>{t('settings.version', { v: import.meta.env.VITE_APP_VERSION || '0.1.0' })}</li>
            <li><Badge>{t('common.temporary')}</Badge> logo, icônes, palette, animations CSS</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
