import { apiRequestUrl } from './api-url';
import { readRetryAfter, recoveryMessage } from './retry-after';
export { getApiBaseUrl } from './api-url';

export interface ApiErrorPayload {
  code: string;
  message: string;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(status: number, payload: ApiErrorPayload, retryAfterSeconds?: number) {
    super(recoveryMessage(payload.message || `Erro da API: ${payload.code}`, retryAfterSeconds));
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export interface RequestOptions extends RequestInit {
  token?: string | null;
  params?: Record<string, string | number | undefined>;
}

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const url = apiRequestUrl(endpoint);

  if (options.params) {
    Object.entries(options.params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.append(key, String(value));
      }
    });
  }

  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');

  if (options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }

  const response = await fetch(url.toString(), {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as unknown as T;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorPayload: ApiErrorPayload = data?.error || {
      code: response.status === 401 ? 'UNAUTHORIZED' : response.status === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR',
      message: 'Ocorreu um erro na requisição.',
    };
    throw new ApiError(response.status, errorPayload, readRetryAfter(response));
  }

  return data as T;
}
