import Icon from '../../components/Icon.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { kmAt } from '../journey.js';

export default function EventLog({ log }) {
  const { t, lang } = useI18n();
  if (!log.length) return <p className="muted">{t('crossing.logEmpty')}</p>;
  const fmt = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return (
    <ol className="event-log">
      {[...log].reverse().map((e) => (
        <li key={e.id} className={`event-log__item event-log__item--${e.level}`}>
          <span className="event-log__icon" aria-hidden="true"><Icon name={e.icon} /></span>
          <div>
            <strong>{t(`events.${e.type}.title`)}</strong>
            <div className="muted event-log__meta">km {kmAt(e.progress)} · {fmt.format(e.time)}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
