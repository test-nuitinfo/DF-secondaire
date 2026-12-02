/** Barre de progression Folkestone → Coquelles avec repères (tunnel, mer, frontière, événements). */
import Icon from '../../components/Icon.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { BORDER_AT, EVENTS, TUNNEL, UNDERSEA, kmAt, ROUTE_KM } from '../journey.js';
import './traversee.css';

const pct = (x) => `${(x * 100).toFixed(2)}%`;

export default function ProgressBar({ progress, fired = [], status }) {
  const { t } = useI18n();
  const percent = Math.floor(progress * 100);
  return (
    <div className="journey-progress">
      <div className="jp-ends">
        <div>
          <span className="jp-end-label">{t('crossing.from')}</span>
          <strong>🇬🇧 Folkestone</strong>
        </div>
        <div className="jp-percent" aria-hidden="true">{percent}%</div>
        <div style={{ textAlign: 'right' }}>
          <span className="jp-end-label">{t('crossing.to')}</span>
          <strong>Coquelles 🇫🇷</strong>
        </div>
      </div>
      <div
        className="jp-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${t('crossing.progressLabel', { percent })} — ${kmAt(progress)} / ${ROUTE_KM} km`}
      >
        <span className="jp-zone jp-zone--tunnel" style={{ left: pct(TUNNEL.start), width: pct(TUNNEL.end - TUNNEL.start) }} />
        <span className="jp-zone jp-zone--sea" style={{ left: pct(UNDERSEA.start), width: pct(UNDERSEA.end - UNDERSEA.start) }} />
        <span className="jp-fill" style={{ width: pct(progress) }} />
        <span className="jp-border" style={{ left: pct(BORDER_AT) }} />
        {EVENTS.filter((e) => e.at < 1).map((e) => (
          <span key={e.id} className={`jp-marker ${fired.includes(e.id) ? 'is-done' : ''} jp-marker--${e.type}`} style={{ left: pct(e.at) }} title={t(`events.${e.type}.title`)} />
        ))}
        <span className={`jp-train ${status === 'running' ? 'is-running' : ''}`} style={{ left: pct(progress) }}>
          <Icon name="train" />
        </span>
      </div>
      <div className="jp-legend" aria-hidden="true">
        <span><i className="jp-dot jp-dot--tunnel" />Tunnel</span>
        <span><i className="jp-dot jp-dot--sea" />{t('crossing.phase.undersea')}</span>
        <span><i className="jp-dot jp-dot--border" />{t('crossing.phase.border')}</span>
      </div>
    </div>
  );
}
