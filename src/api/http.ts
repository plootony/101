// HTTP-клиент бэкенда: базовый адрес, токен сессии, тайм-аут, разбор ошибок.

/** Ошибка API. status 0 — сеть недоступна или сервер не ответил вовремя. */
export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly code?: string) {
    super(message);
    this.name = 'ApiError';
  }
  get isUnauthorized() { return this.status === 401; }
}

/** Сколько ждём ответа сервера. */
const TIMEOUT_MS = 15000;
const TOKEN_KEY = 'system101.token';

export const API_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '');

/** Токен сессии: выдаёт бэкенд после входа через ЕСИА (POST /auth/token). */
export const sessionToken = {
  get(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set(value: string | null) {
    try {
      if (value) localStorage.setItem(TOKEN_KEY, value);
      else localStorage.removeItem(TOKEN_KEY);
    } catch { /* хранилище недоступно — сессия только до перезапуска */ }
  },
};

/** Отмена по любому из сигналов (AbortSignal.any есть только с Chromium 116, а цель — 110+). */
function anySignal(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();
  for (const s of signals) {
    if (s.aborted) { controller.abort(s.reason); break; }
    s.addEventListener('abort', () => controller.abort(s.reason), { once: true });
  }
  return controller.signal;
}

type Query = Record<string, string | number | boolean | null | undefined>;

export function apiUrl(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return `${API_URL}${path}${qs ? `?${qs}` : ''}`;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  query?: Query;
  body?: unknown;
  signal?: AbortSignal;
}

export async function request<T>(path: string, { method = 'GET', query, body, signal }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = sessionToken.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(apiUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? anySignal([signal, timeout]) : timeout,
    });
  } catch (error) {
    // Отмену вызывающим пробрасываем как есть: её обрабатывает vue-query.
    if (signal?.aborted) throw error;
    throw new ApiError(0, timeout.aborted ? 'Сервер не отвечает' : 'Нет связи с сервером');
  }

  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null) as { message?: string; code?: string } | null;
  if (!response.ok) {
    if (response.status === 401) sessionToken.set(null);
    throw new ApiError(response.status, payload?.message ?? `Ошибка сервера (${response.status})`, payload?.code);
  }
  return payload as T;
}
