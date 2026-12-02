import { useState } from 'react';
import { Button, Card, Segmented } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { MAX_PLAYERS, PLAYER_AVATARS, PLAYER_COLORS } from './quizEngine.js';

let nextId = 1;
const newPlayer = (i, name = '') => ({ id: `p${nextId++}`, name, color: PLAYER_COLORS[i % PLAYER_COLORS.length], avatar: PLAYER_AVATARS[i % PLAYER_AVATARS.length] });

export default function QuizSetup({ initial, onStart }) {
  const { t } = useI18n();
  const [players, setPlayers] = useState(() => initial?.players?.map((p, i) => newPlayer(i, p.name)) || [newPlayer(0), newPlayer(1)]);
  const [level, setLevel] = useState(initial?.level || 'family');
  const [rounds, setRounds] = useState(initial?.rounds || 3);
  const [timer, setTimer] = useState(initial?.timer ?? true);
  const [error, setError] = useState('');

  const update = (id, name) => setPlayers((ps) => ps.map((p) => (p.id === id ? { ...p, name } : p)));
  const remove = (id) => setPlayers((ps) => ps.filter((p) => p.id !== id));
  const add = () => setPlayers((ps) => (ps.length < MAX_PLAYERS ? [...ps, newPlayer(ps.length)] : ps));

  const submit = (e) => {
    e.preventDefault();
    const valid = players.filter((p) => p.name.trim());
    if (!valid.length) return setError(t('quiz.needPlayer'));
    setError('');
    onStart({ players: valid, level, rounds, timer });
  };

  return (
    <form onSubmit={submit} className="stack" noValidate>
      <Card title={t('quiz.players')} icon="users">
        <ul className="player-list">
          {players.map((p, i) => (
            <li key={p.id} className="player-row">
              <span className="avatar" style={{ '--player': p.color }} aria-hidden="true">{p.avatar}</span>
              <label className="visually-hidden" htmlFor={`player-${p.id}`}>{t('quiz.playerPlaceholder', { n: i + 1 })}</label>
              <input
                id={`player-${p.id}`}
                className="input"
                value={p.name}
                maxLength={20}
                autoComplete="off"
                placeholder={t('quiz.playerPlaceholder', { n: i + 1 })}
                onChange={(e) => update(p.id, e.target.value)}
              />
              {players.length > 1 && (
                <button type="button" className="icon-btn" onClick={() => remove(p.id)} aria-label={t('quiz.remove', { name: p.name || i + 1 })}>
                  <Icon name="trash" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {players.length < MAX_PLAYERS && (
          <Button variant="secondary" icon="plus" onClick={add}>{t('quiz.addPlayer')}</Button>
        )}
      </Card>

      <Card>
        <div className="stack">
          <Segmented name="level" label={t('quiz.level')} value={level} onChange={setLevel}
            options={['kids', 'family', 'expert'].map((l) => ({ value: l, label: t(`quiz.levels.${l}`) }))} />
          <Segmented name="rounds" label={t('quiz.rounds')} value={rounds} onChange={setRounds}
            options={[2, 3, 5].map((n) => ({ value: n, label: String(n) }))} />
          <Segmented name="timer" label={t('quiz.timer')} value={timer} onChange={setTimer}
            options={[{ value: true, label: t('quiz.timerOn'), icon: 'timer' }, { value: false, label: t('quiz.timerOff') }]} />
        </div>
      </Card>

      {error && <p role="alert" className="form-error">{error}</p>}
      <Button type="submit" variant="accent" size="lg" icon="play" block>{t('quiz.start')}</Button>
    </form>
  );
}
