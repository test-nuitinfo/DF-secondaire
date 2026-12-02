/**
 * Quiz familial bilingue, plusieurs joueurs en « hot-seat ».
 * Les résultats sont stockés dans IndexedDB puis envoyés via l'outbox
 * (POST /api/quiz/scores avec Idempotency-Key), même hors connexion.
 */
import { useCallback, useEffect, useState } from 'react';
import { Badge, Card } from '../components/ui.jsx';
import { navigate, ROUTES } from '../components/router.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { STORES, dbGetAll, dbPut } from '../offline/db.js';
import { uuidv4 } from '../offline/uuid.js';
import { submitQuizScore } from '../api/endpoints.js';
import { useTraversee } from '../traversee/TraverseeProvider.jsx';
import { answer, createGame, next, startTurn, toScorePayload, winners } from './quizEngine.js';
import { useQuizQuestions } from './useQuizQuestions.js';
import QuizSetup from './QuizSetup.jsx';
import QuizTurn from './QuizTurn.jsx';
import QuizResults from './QuizResults.jsx';
import './quiz.css';

function History({ items }) {
  const { t, lang } = useI18n();
  const fmt = new Intl.DateTimeFormat(lang, { dateStyle: 'short', timeStyle: 'short' });
  return (
    <Card title={t('quiz.history')} icon="trophy">
      {items.length === 0 ? (
        <p className="muted">{t('quiz.noHistory')}</p>
      ) : (
        <ul className="history">
          {items.slice(0, 5).map((h) => (
            <li key={h.id}>
              <span className="muted">{fmt.format(new Date(h.playedAt))}</span>
              <span>{h.players.map((p) => `${p.name} ${p.score}`).join(' · ')}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function QuizPage() {
  const { t, lang } = useI18n();
  const { bank, source } = useQuizQuestions();
  const { status: journeyStatus } = useTraversee();
  const [config, setConfig] = useState(null);
  const [game, setGame] = useState(null);
  const [saved, setSaved] = useState(null);
  const [history, setHistory] = useState([]);

  const loadHistory = useCallback(() => {
    dbGetAll(STORES.QUIZ).then((items) => setHistory(items.sort((a, b) => b.playedAt - a.playedAt))).catch(() => {});
  }, []);
  useEffect(loadHistory, [loadHistory]);

  const start = (cfg) => {
    setConfig(cfg);
    setSaved(null);
    setGame(createGame({ ...cfg, bank }));
  };

  const onAnswer = useCallback((choice, timeLeft) => setGame((g) => answer(g, choice, timeLeft)), []);
  const onReady = useCallback(() => setGame((g) => startTurn(g)), []);
  const onNext = useCallback(() => setGame((g) => next(g)), []);

  // Sauvegarde automatique en fin de partie
  useEffect(() => {
    if (game?.phase !== 'finished' || saved) return;
    const payload = toScorePayload(game, lang);
    const record = { id: uuidv4(), playedAt: Date.now(), winners: winners(game).map((p) => p.name), ...payload };
    setSaved({ pending: true });
    dbPut(STORES.QUIZ, record)
      .then(() => submitQuizScore(payload))
      .then((entry) => setSaved({ idempotencyKey: entry.idempotencyKey }))
      .catch(() => setSaved({ error: true }))
      .finally(loadHistory);
  }, [game, saved, lang, loadHistory]);

  return (
    <div className="page container quiz-page">
      <header className="quiz-header">
        <div>
          <h1 className="page-title">{t('quiz.title')}</h1>
          <p className="muted" style={{ margin: 0 }}>{t('quiz.subtitle')}</p>
        </div>
        <Badge tone={source === 'network' ? 'success' : 'warning'}>{t(`quiz.source.${source}`)}</Badge>
      </header>

      {!game && (
        <div className="quiz-setup-layout">
          <QuizSetup initial={config} onStart={start} />
          <History items={history} />
        </div>
      )}

      {game && game.phase !== 'finished' && (
        <Card className="quiz-card">
          <QuizTurn game={game} onReady={onReady} onAnswer={onAnswer} onNext={onNext} />
        </Card>
      )}

      {game?.phase === 'finished' && (
        <QuizResults
          game={game}
          saved={saved}
          onReplay={() => start(config)}
          onNewPlayers={() => setGame(null)}
          onQuit={() => navigate(journeyStatus === 'idle' ? ROUTES.HOME : ROUTES.CROSSING)}
        />
      )}
    </div>
  );
}
