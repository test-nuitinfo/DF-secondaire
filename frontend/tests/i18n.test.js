import { describe, expect, it } from 'vitest';
import fr from '../src/i18n/locales/fr.js';
import en from '../src/i18n/locales/en.js';
import { translate } from '../src/i18n/I18nProvider.jsx';

const keys = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

describe('i18n', () => {
  it('le français et l’anglais ont exactement les mêmes clés', () => {
    expect(keys(en).sort()).toEqual(keys(fr).sort());
  });
  it('interpole les paramètres', () => {
    expect(translate('fr', 'quiz.turnOf', { name: 'Léa' })).toBe('Au tour de Léa');
    expect(translate('en', 'quiz.turnOf', { name: 'Tom' })).toBe('Tom’s turn');
  });
  it('renvoie la clé si elle est inconnue', () => {
    expect(translate('en', 'nope.missing')).toBe('nope.missing');
  });
});
