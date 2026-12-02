import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../src/game/questions.js';
import { answer, createGame, currentPlayer, currentQuestion, next, ranking, startTurn, toScorePayload, totalTurns, winners } from '../src/game/quizEngine.js';

const seeded = (seed = 42) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe('game/quizEngine', () => {
  it('toutes les questions sont bilingues et cohérentes', () => {
    QUESTIONS.forEach((q) => {
      expect(q.fr.options).toHaveLength(q.en.options.length);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.fr.options.length);
      expect(q.fr.q && q.en.q && q.fr.explain && q.en.explain).toBeTruthy();
    });
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
  });

  it('partie à 2 joueurs, tour par tour, scores et classement', () => {
    let g = createGame({ players: [{ name: 'Léa' }, { name: 'Tom' }, { name: '  ' }], rounds: 2, timer: false, bank: QUESTIONS, rand: seeded() });
    expect(g.players).toHaveLength(2);
    expect(totalTurns(g)).toBe(4);
    const order = [];
    while (g.phase !== 'finished') {
      g = startTurn(g);
      order.push(currentPlayer(g).name);
      const q = currentQuestion(g);
      const isLea = currentPlayer(g).name === 'Léa';
      g = answer(g, isLea ? q.answer : (q.answer + 1) % q.fr.options.length);
      g = next(g);
    }
    expect(order).toEqual(['Léa', 'Tom', 'Léa', 'Tom']);
    expect(ranking(g)[0].name).toBe('Léa');
    expect(winners(g).map((p) => p.name)).toEqual(['Léa']);
    expect(g.players.find((p) => p.name === 'Léa')).toMatchObject({ score: 200, correct: 2, answered: 2 });
    const payload = toScorePayload(g, 'fr');
    expect(payload.players).toHaveLength(2);
    expect(payload.questionCount).toBe(4);
  });

  it('bonus de temps avec minuteur, 0 point si temps écoulé', () => {
    let g = createGame({ players: [{ name: 'Solo' }], rounds: 2, timer: true, bank: QUESTIONS });
    g = startTurn(g);
    g = answer(g, currentQuestion(g).answer, 10);
    expect(g.lastAnswer.points).toBe(150);
    g = next(g);
    expect(g.phase).toBe('question'); // un seul joueur : pas d'écran de passage
    g = answer(g, null, 0);
    expect(g.lastAnswer).toMatchObject({ correct: false, points: 0 });
  });

  it('refuse une partie sans joueur', () => {
    expect(() => createGame({ players: [{ name: '' }], bank: QUESTIONS })).toThrow();
  });
});
