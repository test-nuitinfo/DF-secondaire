/**
 * Pause familiale : met la simulation en pause, propose minuteur,
 * respiration guidée, étirements, jeu calme et check-list.
 * À la reprise, la pause est enregistrée (outbox → POST /api/family/pauses).
 */
import { useEffect, useRef, useState } from 'react';
import { Button, Card, Segmented } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { navigate, ROUTES } from '../components/router.jsx';
import { useNotifications } from '../components/NotificationsProvider.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { submitFamilyPause } from '../api/endpoints.js';
import { useTraversee } from './TraverseeProvider.jsx';
import { formatDuration } from './journey.js';
import './pause.css';

const BREATH = [
  { key: 'in', s: 4 },
  { key: 'hold', s: 2 },
  { key: 'out', s: 4 },
];
const CHECKS = ['water', 'stretch', 'seat', 'mood'];

function useCountdown(initial) {
  const [left, setLeft] = useState(initial);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (left === 0) setRunning(false);
  }, [left]);
  return { left, running, start: () => left > 0 && setRunning(true), stop: () => setRunning(false), reset: (v) => { setRunning(false); setLeft(v); } };
}

function BreathingExercise() {
  const { t } = useI18n();
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const id = setTimeout(() => setStep((s) => (s + 1) % BREATH.length), BREATH[step].s * 1000);
    return () => clearTimeout(id);
  }, [active, step]);
  const phase = BREATH[step].key;
  return (
    <Card title={t('pause.breathing.title')} icon="wind">
      <p className="muted">{t('pause.breathing.text')}</p>
      <div className={`breath ${active ? `breath--${phase}` : ''}`} aria-live="polite">
        <div className="breath__circle" />
        <span className="breath__label">{active ? t(`pause.breathing.${phase}`) : '🐬'}</span>
      </div>
      <Button variant="secondary" block onClick={() => { setStep(0); setActive((a) => !a); }}>
        {active ? t('pause.breathing.stop') : t('pause.breathing.start')}
      </Button>
    </Card>
  );
}

export default function PausePage() {
  const { t } = useI18n();
  const j = useTraversee();
  const { notify } = useNotifications();
  const [minutes, setMinutes] = useState(5);
  const timer = useCountdown(5 * 60);
  const [checks, setChecks] = useState({});
  const [idea, setIdea] = useState(0);
  const startedAt = useRef(Date.now());
  const pausedByUs = useRef(false);
  const pauseFn = j.pause;

  // Met la traversée en pause à l'ouverture
  useEffect(() => {
    if (j.status === 'running') {
      pauseFn('family');
      pausedByUs.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (timer.left === 0) notify({ title: t('pause.done'), level: 'success', icon: 'timer' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer.left === 0]);

  const ideas = t('pause.game.ideas');
  const steps = t('pause.stretch.steps');

  const finish = () => {
    submitFamilyPause({
      startedAt: new Date(startedAt.current).toISOString(),
      endedAt: new Date().toISOString(),
      durationS: Math.round((Date.now() - startedAt.current) / 1000),
      checklist: CHECKS.filter((c) => checks[c]),
      progress: j.progress,
    }).catch(() => {});
    notify({ title: t('pause.logged'), level: 'success', icon: 'check', timeout: 3000 });
    if (j.status === 'paused') j.resume();
    navigate(j.status === 'idle' ? ROUTES.HOME : ROUTES.CROSSING);
  };

  return (
    <div className="page container pause-page">
      <header className="pause-hero">
        <div>
          <h1 className="page-title">{t('pause.title')}</h1>
          <p className="muted">{t('pause.subtitle')}</p>
        </div>
        <Button variant="accent" size="lg" icon="play" onClick={finish}>{t('pause.resume')}</Button>
      </header>

      <div className="grid">
        <Card title={t('pause.timer')} icon="timer">
          <div className={`pause-timer ${timer.left === 0 ? 'is-done' : ''}`} role="timer" aria-live="off">{formatDuration(timer.left)}</div>
          <Segmented
            name="pause-duration"
            value={minutes}
            onChange={(m) => { setMinutes(m); timer.reset(m * 60); }}
            options={[3, 5, 10].map((m) => ({ value: m, label: `${m} ${t('common.min')}` }))}
          />
          <div className="row" style={{ marginTop: 'var(--space-4)' }}>
            {timer.running ? (
              <Button icon="pause" onClick={timer.stop}>{t('pause.stopTimer')}</Button>
            ) : (
              <Button icon="play" onClick={timer.start} disabled={timer.left === 0}>{t('pause.startTimer')}</Button>
            )}
            <Button variant="ghost" icon="restart" onClick={() => timer.reset(minutes * 60)}>{t('pause.resetTimer')}</Button>
          </div>
        </Card>

        <BreathingExercise />

        <Card title={t('pause.checklist')} icon="users">
          <ul className="checklist">
            {CHECKS.map((c) => (
              <li key={c}>
                <label className={checks[c] ? 'is-checked' : ''}>
                  <input type="checkbox" checked={!!checks[c]} onChange={(e) => setChecks((s) => ({ ...s, [c]: e.target.checked }))} />
                  <span className="checklist__box"><Icon name="check" /></span>
                  {t(`pause.check.${c}`)}
                </label>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t('pause.stretch.title')} icon="stretch">
          <ol className="steps">
            {steps.map((s) => <li key={s}>{s}</li>)}
          </ol>
        </Card>

        <Card title={t('pause.game.title')} icon="eye">
          <p className="muted">{t('pause.game.text')}</p>
          <p className="idea" aria-live="polite">« {ideas[idea % ideas.length]} »</p>
          <Button variant="secondary" icon="sync" onClick={() => setIdea((i) => i + 1)}>{t('pause.game.another')}</Button>
        </Card>

        <Card title={t('pause.hydration.title')} icon="water">
          <p>{t('pause.hydration.text')}</p>
          <div className="water-glass" aria-hidden="true"><span /></div>
        </Card>
      </div>
    </div>
  );
}
