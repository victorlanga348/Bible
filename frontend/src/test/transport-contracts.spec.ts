import { afterEach, describe, expect, it, vi } from 'vitest';
import { request } from '../shared/api/http-client';
import { apiClient } from '../shared/api/client';

// Protocol regression doubles; actual browser/API/PG proof is separate.
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const respond = (body = '{}', status = 200) => vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status })));

describe('request contracts and session-safe error feedback', () => {
  it.each(['primary', 'service'])('shows a validated wait without retrying a busy provider (%s)', async client => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: { code: 'STUDY_PROVIDER_BUSY', message: 'O fornecedor gratuito está ocupado.' } }, { status: 503, headers: { 'Retry-After': '30' } })));
    const failure: unknown = await (client === 'primary' ? request('/studies') : apiClient('/studies')).catch(error => error as unknown);
    expect(failure).toMatchObject({ status: 503, code: 'STUDY_PROVIDER_BUSY', retryAfterSeconds: 30, message: 'O fornecedor gratuito está ocupado. Aguarda 30 segundos antes de tentar novamente.' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each(['0', '-1', '3.5', 'NaN', 'Infinity', '86401', '+2', '2e1', '0x10'])('does not copy an invalid wait value %s into feedback', async header => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: { code: 'STUDY_FREE_QUOTA', message: 'Aguarda.' } }, { status: 429, headers: { 'Retry-After': header } })));
    const failure: unknown = await request('/studies').catch(error => error as unknown);
    expect(failure).toMatchObject({ message: 'Aguarda.' }); expect(failure).not.toHaveProperty('retryAfterSeconds', expect.anything());
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('does not interpret a Retry-After on an unrelated failure as provider recovery', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: { code: 'INTERNAL_ERROR', message: 'Erro temporário.' } }, { status: 500, headers: { 'Retry-After': '30' } })));
    const failure: unknown = await request('/studies').catch(error => error as unknown);
    expect(failure).toMatchObject({ status: 500, message: 'Erro temporário.' });
    expect(failure).not.toHaveProperty('retryAfterSeconds', expect.anything());
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    [1, 'Aguarda 1 segundo antes de tentar novamente.'],
    [86400, 'Aguarda 86400 segundos antes de tentar novamente.'],
  ] as const)('keeps the valid wait boundary %i readable', async (seconds, message) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: { code: 'STUDY_FREE_QUOTA', message: 'Limite temporário.' } }, { status: 429, headers: { 'Retry-After': String(seconds) } })));
    await expect(request('/studies')).rejects.toMatchObject({ retryAfterSeconds: seconds, message: `Limite temporário. ${message}` });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('recognizes the actual reason from an expired native AbortSignal timeout', async () => {
    const signal = AbortSignal.timeout(1);
    await new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true }));
    expect(signal.reason.name).toBe('TimeoutError');
    vi.stubGlobal('fetch', vi.fn(async () => { throw signal.reason; }));
    await expect(request('/technical', { signal })).rejects.toMatchObject({ status: 504, code: 'TIMEOUT', message: 'A requisição excedeu o tempo limite de resposta.' });
    expect(vi.mocked(fetch).mock.calls).toHaveLength(1);
  });
  it.each(['primary', 'service'])('keeps a usable error message when the server sends a malformed failure: %s', async client => {
    respond('not-json', 503);
    await expect(client === 'primary' ? request('/technical') : apiClient('/technical'))
      .rejects.toMatchObject({ status: 503, name: 'ApiError', message: expect.stringMatching(/\S/) });
  });
  it.each([new Error('TIMEOUT'), Object.assign(new Error('technical abort'), { name: 'AbortError' })])('presents deadline/abort failures as a recoverable timeout: %j', async error => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw error; }));
    await expect(request('/technical')).rejects.toMatchObject({ status: 504, code: 'TIMEOUT', message: expect.stringMatching(/\S/) });
  });
  it('keeps a usable network failure message without exposing transport internals', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('technical transport internal'); }));
    await expect(request('/technical')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR', message: expect.stringMatching(/\S/) });
  });
  it('requests JSON in the existing service client', async () => {
    respond(); await apiClient('/technical');
    expect(new Headers(vi.mocked(fetch).mock.calls[0]![1]?.headers).get('Accept')).toBe('application/json');
  });
  it('lets the browser supply multipart boundaries instead of labelling FormData as JSON', async () => {
    respond(); const form = new FormData(); form.append('purpose', 'technical');
    await apiClient('/technical', { method: 'POST', body: form });
    const options = vi.mocked(fetch).mock.calls[0]![1];
    expect(new Headers(options?.headers).has('Content-Type')).toBe(false);
    expect(options?.body).toBe(form);
  });
  it('does not label an absent GET body as JSON', async () => {
    respond(); await request('/health/live');
    const options = vi.mocked(fetch).mock.calls[0]![1];
    expect(new Headers(options?.headers).has('Content-Type')).toBe(false);
    expect(options?.body).toBeUndefined();
  });
  it('labels a structured request body as JSON for backend validation', async () => {
    respond(); await request('/technical', { method: 'POST', body: { purpose: 'technical' } });
    const options = vi.mocked(fetch).mock.calls[0]![1];
    expect(new Headers(options?.headers).get('Content-Type')).toBe('application/json');
    expect(options?.body).toBe('{"purpose":"technical"}');
  });
  it.each(['primary', 'service'])('retains HTTP status when an error body is JSON null: %s', async client => {
    respond('null', 500);
    await expect(client === 'primary' ? request('/technical') : apiClient('/technical'))
      .rejects.toMatchObject({ status: 500, code: 'INTERNAL_ERROR' });
  });
  it.each([403, 409, 503, 504])('does not log the user out for a non-401 error: %i', async status => {
    const onUnauthorized = vi.fn(); window.addEventListener('biblia:unauthorized', onUnauthorized);
    try {
      respond('{"error":{"code":"TECHNICAL_ERROR","message":"technical"}}', status);
      await expect(request('/technical')).rejects.toMatchObject({ status });
      expect(onUnauthorized).not.toHaveBeenCalled();
    } finally { window.removeEventListener('biblia:unauthorized', onUnauthorized); }
  });
  it('delivers the actual sanitized authentication failure to the session listener', async () => {
    const details: unknown[] = [];
    const listener = (event: Event) => details.push((event as CustomEvent).detail);
    window.addEventListener('biblia:unauthorized', listener);
    try {
      const error = { code: 'AUTH_REQUIRED', message: 'Autenticação necessária.' };
      respond(JSON.stringify({ error }), 401);
      await expect(request('/technical')).rejects.toMatchObject({ status: 401, code: 'AUTH_REQUIRED' });
      expect(details).toEqual([error]);
    } finally { window.removeEventListener('biblia:unauthorized', listener); }
  });
  it('releases its timeout after a successful request', async () => {
    vi.useFakeTimers(); respond();
    await request('/technical');
    expect(vi.getTimerCount()).toBe(0);
  });
  it('releases its timeout after a network failure', async () => {
    vi.useFakeTimers(); vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('technical transport failure'); }));
    await expect(request('/technical')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
    expect(vi.getTimerCount()).toBe(0);
  });
  it('can perform an ordinary request when AbortController is not available', async () => {
    vi.stubGlobal('AbortController', undefined); respond('{"ok":true}');
    await expect(request('/technical')).resolves.toEqual({ ok: true });
  });
});
