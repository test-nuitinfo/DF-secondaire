/** Page d'accueil : présentation du projet Eurotunnel et entrée dans la traversée. */
import { Button, Card } from './ui.jsx';
import Icon from './Icon.jsx';
import ModelSlot from '../three/ModelSlot.jsx';
import { navigate, ROUTES } from './router.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { useTraversee } from '../traversee/TraverseeProvider.jsx';
import { useInstallPrompt } from './useInstallPrompt.js';
import './home.css';

const FEATURES = [
  { key: 'progress', icon: 'route' },
  { key: 'offline', icon: 'wifi-off' },
  { key: 'quiz', icon: 'quiz' },
  { key: 'pause', icon: 'heart' },
];

export default function HomePage() {
  const { t, lang } = useI18n();
  const j = useTraversee();
  const { canInstall, install } = useInstallPrompt();
  const inProgress = j.status === 'running' || j.status === 'paused';
  const nf = new Intl.NumberFormat(lang);

  const startCrossing = () => {
    if (!inProgress) j.start();
    navigate(ROUTES.CROSSING);
  };

  const stats = [
    { value: nf.format(50.45), unit: 'km', label: t('home.stat.length') },
    { value: nf.format(37.9), unit: 'km', label: t('home.stat.undersea') },
    { value: '75', unit: 'm', label: t('home.stat.depth') },
    { value: '35', unit: 'min', label: t('home.stat.duration') },
  ];

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__text">
            <p className="hero__kicker">{t('home.kicker')}</p>
            <h1 className="hero__title">{t('home.title')}</h1>
            <p className="hero__subtitle">{t('home.subtitle')}</p>
            <div className="row">
              <Button variant="accent" size="lg" icon="play" onClick={startCrossing} data-testid="start-crossing">
                {inProgress ? t('home.resume', { percent: j.percent }) : t('home.start')}
              </Button>
              <Button variant="on-dark" size="lg" icon="quiz" onClick={() => navigate(ROUTES.QUIZ)}>{t('home.quiz')}</Button>
            </div>
          </div>
          <div className="hero__visual">
            <ModelSlot name="hero" sceneState={{ progress: inProgress ? j.progress : 0.45 }} label={t('home.statsTitle')} />
          </div>
        </div>
        <div className="hero__waves" aria-hidden="true" />
      </section>

      <div className="container page">
        <section aria-labelledby="stats-title" className="stats-band">
          <h2 id="stats-title" className="visually-hidden">{t('home.statsTitle')}</h2>
          {stats.map((s) => (
            <div key={s.label} className="stats-band__item">
              <span className="stats-band__value">{s.value}<small> {s.unit}</small></span>
              <span className="stats-band__label">{s.label}</span>
            </div>
          ))}
        </section>

        <h2 className="section-title">{t('home.featuresTitle')}</h2>
        <div className="grid features">
          {FEATURES.map((f) => (
            <Card key={f.key} className="feature">
              <span className="feature__icon"><Icon name={f.icon} /></span>
              <h3>{t(`home.features.${f.key}.title`)}</h3>
              <p className="muted">{t(`home.features.${f.key}.text`)}</p>
            </Card>
          ))}
        </div>

        <Card className="install-card">
          <Icon name="download" size={28} />
          <p>{t('home.installHint')}</p>
          {canInstall && <Button variant="secondary" onClick={install}>{t('home.install')}</Button>}
        </Card>
      </div>
    </div>
  );
}
