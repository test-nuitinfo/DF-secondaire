/** Charge les questions : API → cache IndexedDB → banque intégrée (hors ligne garanti). */
import { useEffect, useState } from 'react';
import { fetchQuizQuestions } from '../api/endpoints.js';
import { QUESTIONS } from './questions.js';

const isValidBank = (b) => Array.isArray(b) && b.length > 0 && b.every((q) => q.fr && q.en && Number.isInteger(q.answer));

export function useQuizQuestions() {
  const [state, setState] = useState({ bank: QUESTIONS, source: 'fallback', loading: true });
  useEffect(() => {
    let alive = true;
    fetchQuizQuestions({ fallback: QUESTIONS })
      .then(({ data, source }) => alive && setState({ bank: isValidBank(data) ? data : QUESTIONS, source: isValidBank(data) ? source : 'fallback', loading: false }))
      .catch(() => alive && setState({ bank: QUESTIONS, source: 'fallback', loading: false }));
    return () => { alive = false; };
  }, []);
  return state;
}
