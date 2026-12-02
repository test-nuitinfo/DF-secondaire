/**
 * quizEngine.js — logique pure du quiz (testable sans React).
 * Partie « hot-seat » : chaque joueur répond à son tour sur le même appareil.
 */
export const MAX_PLAYERS = 6;
export const QUESTION_TIME_S = 20;
export const BASE_POINTS = 100;
export const PLAYER_COLORS = ['#1e88e5', '#e53935', '#43a047', '#fb8c00', '#8e24aa', '#00897b'];
export const PLAYER_AVATARS = ['🐬', '🦊', '🐢', '🦉', '🐙', '🦁'];

/** Mélange déterministe si `rand` fourni (tests). */
export function shuffle(arr, rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Sélectionne les questions : niveau demandé d'abord, complété par les niveaux voisins. */
export function pickQuestions(bank, { level = 'family', count, rand = Math.random }) {
  const order = { kids: ['kids', 'family', 'expert'], family: ['family', 'kids', 'expert'], expert: ['expert', 'family', 'kids'] }[level] || ['family', 'kids', 'expert'];
  const result = [];
  for (const lv of order) {
    result.push(...shuffle(bank.filter((q) => q.level === lv), rand));
    if (result.length >= count) break;
  }
  return result.slice(0, count);
}

export function createGame({ players, level = 'family', rounds = 3, timer = true, bank, rand = Math.random }) {
  const cleaned = players.map((p) => ({ ...p, name: p.name.trim() })).filter((p) => p.name);
  if (cleaned.length === 0) throw new Error('Au moins un joueur est requis');
  if (cleaned.length > MAX_PLAYERS) throw new Error(`Maximum ${MAX_PLAYERS} joueurs`);
  const total = cleaned.length * rounds;
  const questions = pickQuestions(bank, { level, count: total, rand });
  return {
    level,
    rounds: Math.min(rounds, Math.floor(questions.length / cleaned.length)) || 1,
    timer,
    players: cleaned.map((p, i) => ({ id: p.id ?? `p${i + 1}`, name: p.name, color: p.color ?? PLAYER_COLORS[i], avatar: p.avatar ?? PLAYER_AVATARS[i], score: 0, correct: 0, answered: 0 })),
    questions,
    turn: 0, // index global du tour
    phase: 'handoff', // handoff → question → feedback → … → finished
    lastAnswer: null,
    startedAt: Date.now(),
  };
}

export const totalTurns = (g) => Math.min(g.questions.length, g.players.length * g.rounds);
export const currentPlayerIndex = (g) => g.turn % g.players.length;
export const currentPlayer = (g) => g.players[currentPlayerIndex(g)];
export const currentQuestion = (g) => g.questions[g.turn];

export function scoreFor(correct, timeLeftS, timer) {
  if (!correct) return 0;
  return BASE_POINTS + (timer ? Math.max(0, Math.round(timeLeftS)) * 5 : 0);
}

/** choice = index choisi, ou null si temps écoulé */
export function answer(g, choice, timeLeftS = 0) {
  if (g.phase !== 'question') return g;
  const q = currentQuestion(g);
  const correct = choice === q.answer;
  const points = scoreFor(correct, timeLeftS, g.timer);
  const idx = currentPlayerIndex(g);
  const players = g.players.map((p, i) =>
    i === idx ? { ...p, score: p.score + points, correct: p.correct + (correct ? 1 : 0), answered: p.answered + 1 } : p,
  );
  return { ...g, players, phase: 'feedback', lastAnswer: { choice, correct, points, questionId: q.id } };
}

export function startTurn(g) {
  return g.phase === 'handoff' ? { ...g, phase: 'question', lastAnswer: null } : g;
}

export function next(g) {
  if (g.phase !== 'feedback') return g;
  const turn = g.turn + 1;
  if (turn >= totalTurns(g)) return { ...g, turn, phase: 'finished', finishedAt: Date.now() };
  return { ...g, turn, phase: g.players.length > 1 ? 'handoff' : 'question', lastAnswer: null };
}

export function ranking(g) {
  return [...g.players].sort((a, b) => b.score - a.score || b.correct - a.correct);
}

export function winners(g) {
  const r = ranking(g);
  return r.filter((p) => p.score === r[0].score);
}

/** Charge utile envoyée au backend (POST /api/quiz/scores) */
export function toScorePayload(g, lang) {
  return {
    level: g.level,
    lang,
    startedAt: new Date(g.startedAt).toISOString(),
    finishedAt: new Date(g.finishedAt ?? Date.now()).toISOString(),
    questionCount: totalTurns(g),
    players: g.players.map((p) => ({ name: p.name, score: p.score, correct: p.correct, answered: p.answered })),
  };
}
