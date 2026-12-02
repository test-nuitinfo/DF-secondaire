import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApi } from '../src/api/client.js';
import { enqueue, flush, listOutbox, pendingCount } from '../src/offline/outbox.js';
import { STORES, dbClear } from '../src/offline/db.js';

describe('offline/outbox', () => {
  beforeEach(async () => {
    configureApi({ mode: 'real', baseUrl: '/api', timeoutMs: 2000 });
    await dbClear(STORES.OUTBOX);
  });
  afterEach(() => vi.restoreAllMocks());

  it('garde l’action hors ligne puis la renvoie avec la MÊME Idempotency-Key', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    const entry = await enqueue({ method: 'POST', path: '/quiz/scores', body: { players: [] } }, { flushNow: false });
    await flush();
    expect(await pendingCount()).toBe(1);
    const [stored] = await listOutbox();
    expect(stored.attempts).toBe(1);

    fetchMock.mockResolvedValue(new Response('{}', { status: 201 }));
    const res = await flush();
    expect(res.sent).toBe(1);
    expect(await pendingCount()).toBe(0);
    const keys = fetchMock.mock.calls.map((c) => c[1].headers['Idempotency-Key']);
    expect(new Set(keys)).toEqual(new Set([entry.idempotencyKey]));
  });

  it('préserve l’ordre et s’arrête à la première erreur réseau', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('{}', { status: 201 }))
      .mockRejectedValueOnce(new TypeError('offline'));
    await enqueue({ method: 'POST', path: '/a', body: {} }, { flushNow: false });
    await new Promise((r) => setTimeout(r, 2));
    await enqueue({ method: 'POST', path: '/b', body: {} }, { flushNow: false });
    await new Promise((r) => setTimeout(r, 2));
    await enqueue({ method: 'POST', path: '/c', body: {} }, { flushNow: false });
    const res = await flush();
    expect(res).toMatchObject({ sent: 1, remaining: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((await listOutbox()).map((i) => i.path)).toEqual(['/b', '/c']);
  });

  it('marque "failed" une action rejetée (4xx) sans bloquer les suivantes', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('{"error":"bad"}', { status: 400 }))
      .mockResolvedValueOnce(new Response('{}', { status: 201 }));
    await enqueue({ method: 'POST', path: '/bad', body: {} }, { flushNow: false });
    await new Promise((r) => setTimeout(r, 2));
    await enqueue({ method: 'POST', path: '/good', body: {} }, { flushNow: false });
    const res = await flush();
    expect(res).toMatchObject({ sent: 1, failed: 1, remaining: 0 });
    const [failed] = await listOutbox();
    expect(failed.status).toBe('failed');
  });

  it('réessaie sur 503 (erreur serveur temporaire)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 503 }));
    await enqueue({ method: 'POST', path: '/x', body: {} }, { flushNow: false });
    await flush();
    const [item] = await listOutbox();
    expect(item.status).toBe('pending');
  });
});
