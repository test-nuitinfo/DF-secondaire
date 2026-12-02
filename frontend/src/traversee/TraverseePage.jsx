/** Interface principale du mode « Traversée sous la Manche ». */
import { Badge, Button, Card } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { navigate, ROUTES } from '../components/router.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import ModelSlot from '../three/ModelSlot.jsx';
import { useTraversee } from './TraverseeProvider.jsx';
import ProgressBar from './components/ProgressBar.jsx';
import JourneyStats from './components/JourneyStats.jsx';
import EventLog from './components/EventLog.jsx';
import TurbulenceZone from './components/TurbulenceZone.jsx';
import './components/traversee.css';

export default function TraverseePage() {
  const j = useTraversee();
  const { t, lang } = useI18n();
  const sceneState = {
    progress: j.progress, phase: j.phase, inTunnel: j.inTunnel, turbulence: j.turbulence,
    running: j.status === 'running', speedKmh: j.speedKmh, depth: j.depth,
  };

  const openPause = () => navigate(ROUTES.PAUSE);

  return (
    <div className="page container">
      <TurbulenceZone turbulence={j.turbulence}>
        <div className="crossing-head">
          <h1>{t('crossing.title')}</h1>
          <Badge tone={j.inTunnel ? 'info' : 'neutral'}>{t(`crossing.phase.${j.phase}`)}</Badge>
          {j.active && <Badge tone={j.side === 'uk' ? 'neutral' : 'success'}>{j.side === 'uk' ? '🇬🇧' : '🇫🇷'} {t(`crossing.side.${j.side}`)}</Badge>}
        </div>

        <div className="crossing-layout">
          <div className="crossing-layout__main stack">
            <Card className="scene-card">
              <div className="scene-card__overlay">
                <span className="scene-chip">{t(`crossing.phase.${j.phase}`)}</span>
                {j.turbulence && <span className="scene-chip scene-chip--warning">⚠ {t('events.turbulence.title')}</span>}
              </div>
              <ModelSlot name="crossing" sceneState={sceneState} label={t(`crossing.phase.${j.phase}`)} />
            </Card>

            <Card>
              <ProgressBar progress={j.progress} fired={j.fired} status={j.status} />
            </Card>

            {j.status === 'idle' && (
              <Card className="idle-hero">
                <p className="muted" style={{ margin: 0 }}>{t('crossing.notStarted')}</p>
                <Button variant="accent" size="lg" icon="play" onClick={j.start}>{t('crossing.start')}</Button>
              </Card>
            )}

            {j.status === 'arrived' && (
              <Card className="arrived-card">
                <div className="arrived-card__emoji" aria-hidden="true">🎉</div>
                <h2>{t('crossing.arrivedTitle')}</h2>
                <p>{t('crossing.arrivedText')}</p>
                <div className="row" style={{ justifyContent: 'center' }}>
                  <Button icon="quiz" onClick={() => navigate(ROUTES.QUIZ)}>{t('crossing.playQuiz')}</Button>
                  <Button variant="secondary" icon="restart" onClick={j.start}>{t('crossing.restart')}</Button>
                </div>
              </Card>
            )}

            {j.status !== 'idle' && (
              <Card>
                <JourneyStats km={j.km} depth={j.depth} speedKmh={j.speedKmh} remainingS={j.remainingS} />
              </Card>
            )}

            {(j.status === 'running' || j.status === 'paused') && (
              <div className="controls">
                {j.status === 'running' ? (
                  <Button icon="pause" onClick={() => j.pause('user')}>{t('crossing.pause')}</Button>
                ) : (
                  <Button icon="play" onClick={j.resume}>{t('crossing.resume')}</Button>
                )}
                <Button variant="accent" icon="heart" onClick={openPause}>{t('crossing.familyPause')}</Button>
                <Button variant="secondary" icon="quiz" onClick={() => navigate(ROUTES.QUIZ)}>{t('crossing.playQuiz')}</Button>
                <Button variant="ghost" icon="restart" onClick={j.reset}>{t('crossing.restart')}</Button>
              </div>
            )}

            {j.status === 'paused' && (
              <div className="status-banner" role="status"><Icon name="pause" />{t('crossing.paused')}</div>
            )}
            {j.inTunnel && (
              <div className="status-banner" role="status"><Icon name="moon" />{t('crossing.tunnelMode')}</div>
            )}
          </div>

          <aside className="crossing-layout__side stack">
            <Card className="fact-card">
              <div className="fact-card__label">💡 {t('crossing.fact')}</div>
              <p>{j.fact[lang]}</p>
            </Card>
            <Card title={t('crossing.depth')} icon="depth">
              <ModelSlot name="profile" sceneState={sceneState} label={`${j.depth} m`} />
            </Card>
            <Card title={t('crossing.logTitle')} icon="flag">
              <EventLog log={j.log} />
            </Card>
          </aside>
        </div>
      </TurbulenceZone>
    </div>
  );
}
