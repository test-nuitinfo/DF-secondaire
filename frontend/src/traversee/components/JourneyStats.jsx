import { Stat } from '../../components/ui.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { formatDuration, ROUTE_KM } from '../journey.js';

export default function JourneyStats({ km, depth, speedKmh, remainingS }) {
  const { t } = useI18n();
  return (
    <div className="journey-stats">
      <Stat icon="route" label={t('crossing.distance')} value={km.toFixed(1)} unit={`/ ${ROUTE_KM} km`} />
      <Stat icon="depth" label={t('crossing.depth')} value={depth} unit={`m ${t('crossing.belowSea')}`} />
      <Stat icon="gauge" label={t('crossing.speed')} value={speedKmh} unit={t('common.kmh')} />
      <Stat icon="clock" label={t('crossing.remaining')} value={formatDuration(remainingS)} unit={t('common.min')} />
    </div>
  );
}
