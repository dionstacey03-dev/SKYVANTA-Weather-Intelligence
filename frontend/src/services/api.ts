export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api/v1';

export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly detail?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1] ?? '') : null;
}

export function getCsrfToken(): string | null {
  return readCookie('skyvanta_csrf');
}

export interface RequestOptions extends RequestInit {
  /** Query parameters appended to the URL. */
  params?: Record<string, string | number | boolean | null | undefined>;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { params, headers, method = 'GET', ...rest } = options;
  const url = new URL(`${API_BASE}${path}`, window.location.origin);
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') url.searchParams.set(key, String(value));
  });

  const finalHeaders = new Headers(headers);
  if (!finalHeaders.has('Content-Type') && method !== 'GET') finalHeaders.set('Content-Type', 'application/json');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) {
    const csrf = getCsrfToken();
    if (csrf) finalHeaders.set('X-CSRF-Token', csrf);
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), { ...rest, method, headers: finalHeaders, credentials: 'include', cache: rest.cache ?? 'no-store' });
  } catch (error) {
    throw new ApiError('Unable to reach SKYVANTA services. Check your connection and try again.', 0, error);
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let detail: unknown = null;
    try {
      const body = (await response.json()) as { detail?: unknown; message?: string };
      detail = body.detail ?? body;
      if (typeof body.detail === 'string') message = body.detail;
      else if (body.message) message = body.message;
    } catch {
      message = response.statusText || message;
    }
    throw new ApiError(message, response.status, detail);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
