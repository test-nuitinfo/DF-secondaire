import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, configureApi, request } from '../src/api/client.js';
import { UUID_RE } from '../src/offline/uuid.js';

describe('api/client', () => {
  beforeEach(() => configureApi({ mode: 'real', baseUrl: '/api', timeoutMs: 2000 }));
  afterEach(() => vi.restoreAllMocks());

  it('ajoute un Idempotency-Key UUID v4 sur POST et PUT, pas sur GET', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('{"ok":true}', { status: 200 }));
    await request('POST', '/quiz/scores', { body: { a: 1 } });
    await request('PUT', '/x', { body: {} });
    await request('GET', '/health');
    const [post, put, get] = fetchMock.mock.calls.map((c) => c[1].headers);
    expect(post['Idempotency-Key']).toMatch(UUID_RE);
    expect(put['Idempotency-Key']).toMatch(UUID_RE);
    expect(post['Idempotency-Key']).not.toBe(put['Idempotency-Key']);
    expect(get['Idempotency-Key']).toBeUndefined();
    expect(fetchMock.mock.calls[0][0]).toBe('/api/quiz/scores');
  });

  it('réutilise la clé fournie (renvoi depuis l’outbox)', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
    await request('POST', '/x', { body: {}, idempotencyKey: 'fixed-key' });
    expect(fetchMock.mock.calls[0][1].headers['Idempotency-Key']).toBe('fixed-key');
  });

  it('lève une erreur "timeout" après le délai (2 s par défaut)', async () => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, 'fetch').mockImplementation((_u, init) => new Promise((_r, reject) => {
      init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    }));
    const p = request('GET', '/health');
    const assertion = expect(p).rejects.toMatchObject({ name: 'ApiError', kind: 'timeout' });
    await vi.advanceTimersByTimeAsync(2001);
    await assertion;
    vi.useRealTimers();
  });

  it('distingue erreur réseau et erreur HTTP', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(request('GET', '/health')).rejects.toMatchObject({ kind: 'network' });
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{"message":"invalide"}', { status: 400 }));
    const err = await request('POST', '/x', { body: {} }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.kind).toBe('http');
    expect(err.status).toBe(400);
    expect(err.message).toBe('invalide');
  });

  it('mode mock : /health répond et l’idempotence rejoue la même réponse', async () => {
    configureApi({ mode: 'mock' });
    const health = await request('GET', '/health');
    expect(health.status).toBe('UP');
    const a = await request('POST', '/quiz/scores', { body: { players: [{ name: 'A', score: 1 }] }, idempotencyKey: 'k1' });
    const b = await request('POST', '/quiz/scores', { body: { players: [{ name: 'A', score: 1 }] }, idempotencyKey: 'k1' });
    expect(b.id).toBe(a.id);
  });
});
