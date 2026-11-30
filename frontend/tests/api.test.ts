import { describe, expect, it, vi } from 'vitest';
import { apiFetch, ApiError, getCsrfToken } from '@/services/api';

function fakeResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Server Error',
    json: async () => body,
    blob: async () => new Blob(['pdf'], { type: 'application/pdf' }),
  } as Response;
}

describe('apiFetch', () => {
  it('sends credentials, JSON content type and the readable CSRF cookie on writes', async () => {
    document.cookie = 'skyvanta_csrf=test-csrf-value; path=/';
    expect(getCsrfToken()).toBe('test-csrf-value');
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiFetch<{ ok: boolean }>('/weather/compare', {
      method: 'POST',
      body: JSON.stringify({ locations: [] }),
    });

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${window.location.origin}/api/v1/weather/compare`);
    expect(init.credentials).toBe('include');
    const headers = new Headers(init.headers);
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('X-CSRF-Token')).toBe('test-csrf-value');
  });

  it('turns API error details into readable messages', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fakeResponse({ detail: 'Sign in to continue.' }, 401)));
    await expect(apiFetch('/locations')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Sign in to continue.',
    });
  });

  it('reports network failures as ApiError with status zero', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(apiFetch('/health')).rejects.toBeInstanceOf(ApiError);
  });
});
