import { describe, expect, it } from 'vitest';
import { STATUS, computeStatus } from '../src/offline/connection.js';

const ok = (latency = 50) => ({ ok: true, latency });
const ko = { ok: false, latency: null };

describe('offline/connection.computeStatus', () => {
  it('hors ligne si le navigateur est hors ligne', () => {
    expect(computeStatus([ok()], false)).toBe(STATUS.OFFLINE);
  });
  it('en ligne si les sondes sont rapides', () => {
    expect(computeStatus([ok(), ok(), ok()])).toBe(STATUS.ONLINE);
  });
  it('instable si une sonde est lente ou en échec', () => {
    expect(computeStatus([ok(), ok(1500)])).toBe(STATUS.UNSTABLE);
    expect(computeStatus([ok(), ko, ok()])).toBe(STATUS.UNSTABLE);
    expect(computeStatus([ko])).toBe(STATUS.UNSTABLE);
  });
  it('hors ligne après deux échecs consécutifs', () => {
    expect(computeStatus([ok(), ko, ko])).toBe(STATUS.OFFLINE);
  });
});
