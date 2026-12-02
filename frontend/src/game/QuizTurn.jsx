import { useEffect, useRef, useState } from 'react';
import { Button, Badge } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { QUESTION_TIME_S, currentPlayer, currentQuestion, totalTurns } from './quizEngine.js';

function Scoreboard({ game }) {
  const active = currentPlayer(game).id;
  return (
    <ul className="scoreboard" aria-label="Scores">
      {game.players.map((p) => (
        <li key={p.id} className={p.id === active ? 'is-active' : ''} style={{ '--player': p.color }}>
          <span aria-hidden="true">{p.avatar}</span> {p.name} <strong>{p.score}</strong>
        </li>
      ))}
    </ul>
  );
}

export default function QuizTurn({ game, onReady, onAnswer, onNext }) {
  const { t, lang } = useI18n();
  const [showTr, setShowTr] = useState(true);
  const [left, setLeft] = useState(QUESTION_TIME_S);
  const firstOption = useRef(null);
  const nextBtn = useRef(null);
  const player = currentPlayer(game);
  const q = currentQuestion(game);
  const other = lang === 'fr' ? 'en' : 'fr';
  const total = totalTurns(game);
  const last = game.turn + 1 >= total;

  // Minuteur par question
  useEffect(() => {
    if (game.phase !== 'question') return undefined;
    setLeft(QUESTION_TIME_S);
    firstOption.current?.focus();
    if (!game.timer) return undefined;
    const started = performance.now();
    const id = setInterval(() => {
      const remaining = Math.max(0, QUESTION_TIME_S - (performance.now() - started) / 1000);
      setLeft(remaining);
      if (remaining <= 0) {
        clearInterval(id);
        onAnswer(null, 0);
      }
    }, 200);
    return () => clearInterval(id);
  }, [game.phase, game.turn, game.timer, onAnswer]);

  useEffect(() => {
    if (game.phase === 'feedback') nextBtn.current?.focus();
  }, [game.phase]);

  if (game.phase === 'handoff') {
    return (
      <div className="handoff" style={{ '--player': player.color }}>
        <Scoreboard game={game} />
        <div className="handoff__avatar" aria-hidden="true">{player.avatar}</div>
        <h2>{t('quiz.passDevice', { name: player.name })}</h2>
        <p className="muted">{t('quiz.questionOf', { n: game.turn + 1, total })}</p>
        <Button variant="accent" size="lg" onClick={onReady} autoFocus>{t('quiz.ready')}</Button>
      </div>
    );
  }

  const fb = game.phase === 'feedback' ? game.lastAnswer : null;
  return (
    <div className="quiz-turn" style={{ '--player': player.color }}>
      <Scoreboard game={game} />
      <div className="quiz-turn__meta">
        <span className="quiz-turn__player"><span aria-hidden="true">{player.avatar}</span> {t('quiz.turnOf', { name: player.name })}</span>
        <Badge tone="info">{t(`quiz.category.${q.category}`)}</Badge>
        <span className="spacer" />
        <span className="muted">{t('quiz.questionOf', { n: game.turn + 1, total })}</span>
      </div>

      {game.timer && game.phase === 'question' && (
        <div className="quiz-timer" aria-label={t('quiz.timeLeft', { s: Math.ceil(left) })}>
          <span style={{ width: `${(left / QUESTION_TIME_S) * 100}%` }} className={left < 6 ? 'is-low' : ''} />
        </div>
      )}

      <h2 className="quiz-question">{q[lang].q}</h2>
      {showTr && <p className="quiz-translation" lang={other}>{q[other].q}</p>}

      <div className="quiz-options" role="group" aria-label={q[lang].q}>
        {q[lang].options.map((opt, i) => {
          let state = '';
          if (fb) state = i === q.answer ? 'is-correct' : i === fb.choice ? 'is-wrong' : 'is-dim';
          return (
            <button
              key={opt}
              ref={i === 0 ? firstOption : undefined}
              type="button"
              className={`quiz-option ${state}`}
              disabled={!!fb}
              onClick={() => onAnswer(i, left)}
            >
              <span className="quiz-option__letter" aria-hidden="true">{'ABCD'[i]}</span>
              <span>
                {opt}
                {showTr && q[other].options[i] !== opt && <small lang={other}>{q[other].options[i]}</small>}
              </span>
              {state === 'is-correct' && <Icon name="check" size={22} />}
            </button>
          );
        })}
      </div>

      <label className="toggle-tr">
        <input type="checkbox" checked={showTr} onChange={(e) => setShowTr(e.target.checked)} /> {t('quiz.translation')}
      </label>

      {fb && (
        <div className={`quiz-feedback ${fb.correct ? 'is-correct' : 'is-wrong'}`} role="status">
          <strong>
            {fb.choice === null ? t('quiz.timeUp') : fb.correct ? t('quiz.correct') : t('quiz.wrong')}
            {fb.points > 0 && ` +${fb.points}`}
          </strong>
          {!fb.correct && <p>{t('quiz.answerWas', { answer: q[lang].options[q.answer] })}</p>}
          <p>{q[lang].explain}</p>
          <Button ref={nextBtn} iconRight="chevron-right" onClick={onNext}>{last ? t('quiz.seeResults') : t('quiz.next')}</Button>
        </div>
      )}
    </div>
  );
}
