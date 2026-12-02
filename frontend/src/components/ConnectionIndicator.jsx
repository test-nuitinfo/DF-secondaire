/** Indicateur de connexion : en ligne / instable / hors ligne + actions en attente. */
import Icon from './Icon.jsx';
import { useConnection } from '../offline/ConnectionProvider.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import './layout.css';

const ICONS = { online: 'wifi', unstable: 'wifi-weak', offline: 'wifi-off' };

export default function ConnectionIndicator({ compact = false }) {
  const { status, latency, pending, syncNow, probeNow } = useConnection();
  const { t } = useI18n();
  const label = t(`connection.${status}`);
  const details = [
    label,
    status !== 'offline' && latency != null ? t('connection.latency', { ms: latency }) : null,
    pending > 0 ? t('connection.pending', { count: pending }) : t('connection.synced'),
  ].filter(Boolean).join(' · ');

  return (
    <button
      type="button"
      className={`conn conn--${status}`}
      onClick={() => { probeNow(); syncNow(); }}
      title={details}
      aria-label={details}
      data-testid="connection-indicator"
      data-status={status}
    >
      <span className="conn__dot" aria-hidden="true" />
      <span className="conn__icon" aria-hidden="true"><Icon name={ICONS[status]} /></span>
      {!compact && <span className="conn__label">{label}</span>}
      {pending > 0 && <span className="conn__pending" aria-hidden="true">{pending}</span>}
    </button>
  );
}
