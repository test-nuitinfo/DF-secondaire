import { useEffect, useState } from 'react';
import { Button, Card } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { subscribeOutbox } from '../offline/outbox.js';
import { ranking, totalTurns, winners } from './quizEngine.js';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function QuizResults({ game, saved, onReplay, onNewPlayers, onQuit }) {
  const { t } = useI18n();
  const [synced, setSynced] = useState(false);
  const r = ranking(game);
  const w = winners(game);
  const perPlayer = totalTurns(game) / game.players.length;

  useEffect(() => {
    if (!saved?.idempotencyKey) return undefined;
    return subscribeOutbox((e) => {
      if (e.type === 'sent' && e.entry.idempotencyKey === saved.idempotencyKey) setSynced(true);
    });
  }, [saved]);

  return (
    <div className="stack quiz-results">
      <Card className="results-hero">
        <div className="results-hero__trophy" aria-hidden="true"><Icon name="trophy" /></div>
        <h2>{w.length > 1 ? t('quiz.tie') : t('quiz.winner', { name: w[0].name })}</h2>
        <ol className="podium">
          {r.map((p, i) => (
            <li key={p.id} style={{ '--player': p.color }}>
              <span className="podium__rank" aria-hidden="true">{MEDALS[i] || i + 1}</span>
              <span className="avatar" aria-hidden="true">{p.avatar}</span>
              <span className="podium__name">{p.name}</span>
              <span className="podium__detail muted">{t('quiz.goodAnswers', { n: p.correct, total: perPlayer })}</span>
              <strong>{t('quiz.points', { n: p.score })}</strong>
            </li>
          ))}
        </ol>
        {saved && (
          <p className={`save-status ${synced ? 'is-synced' : ''}`} role="status">
            <Icon name={synced ? 'check' : 'sync'} size={18} /> {synced ? t('quiz.savedSync') : t('quiz.savedLocal')}
          </p>
        )}
      </Card>
      <div className="row">
        <Button variant="accent" icon="restart" onClick={onReplay}>{t('quiz.playAgain')}</Button>
        <Button variant="secondary" icon="users" onClick={onNewPlayers}>{t('quiz.newPlayers')}</Button>
        <Button variant="ghost" onClick={onQuit}>{t('quiz.quit')}</Button>
      </div>
    </div>
  );
}
