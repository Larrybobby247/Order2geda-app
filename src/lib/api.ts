import { API_URL, APP_ENV, CONFIG_ERROR } from '@/config/env';
import { tokenStore } from './storage';

type Opts = { method?: string; body?: any; signal?: AbortSignal; timeoutMs?: number; auth?: boolean };
export class ApiError extends Error {
  status: number; code?: string; data?: any; network?: boolean;
  constructor(message: string, status = 0, extra: Partial<ApiError> = {}) { super(message); this.status = status; Object.assign(this, extra); }
}
const listeners = new Set<() => void>();
export const onUnauthorized = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

// Same contract as the web client: JSON in, JSON out, `{ error, code }` on failure, Bearer token header.
export async function api<T = any>(path: string, { method = 'GET', body, signal, timeoutMs = 20000, auth = true }: Opts = {}): Promise<T> {
  if (CONFIG_ERROR) throw new ApiError(CONFIG_ERROR);
  const token = auth ? await tokenStore.get() : null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  signal?.addEventListener('abort', () => ctl.abort());
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method, signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e: any) {
    const timedOut = e?.name === 'AbortError';
    // In development, say exactly what failed; a wrong/unreachable API URL is far more common than being offline.
    const dev = APP_ENV === 'development' ? ` (tried ${API_URL}${path}: ${e?.message || 'network error'})` : '';
    throw new ApiError((timedOut ? 'The server took too long to respond.' : "Can't reach the server. Check your connection and try again.") + dev, 0, { network: true });
  } finally { clearTimeout(timer); }
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth && token && !path.startsWith('/auth/login')) listeners.forEach((f) => f()); // expired / revoked session
    const detail = Array.isArray(data.details) && data.details[0]?.message ? `: ${data.details[0].path?.join('.') || ''} ${data.details[0].message}` : '';
    throw new ApiError((data.error || 'Something went wrong') + (data.error === 'Validation failed' ? detail : '') + (data.error === 'Duplicate' && data.detail ? ` (${data.detail})` : ''), res.status, { code: data.code, data });
  }
  return data as T;
}
export const errMsg = (e: any) => (e instanceof Error ? e.message : String(e || 'Something went wrong'));
