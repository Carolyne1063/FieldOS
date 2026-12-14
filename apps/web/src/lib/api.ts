const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export interface FieldIssue {
  field: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  issues?: FieldIssue[];

  constructor(
    status: number,
    message: string,
    code?: string,
    issues?: FieldIssue[],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

const NO_REFRESH = new Set([
  '/auth/login',
  '/auth/signup',
  '/auth/refresh',
  '/auth/logout',
]);

let refreshing: Promise<boolean> | null = null;

// Many requests can fail at once when the access token expires. They must
// share one refresh call, because each refresh retires the previous token.
function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

function send(path: string, method: string, body: unknown): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  let res = await send(path, method, options.body);

  if (res.status === 401 && !NO_REFRESH.has(path) && (await refreshSession())) {
    res = await send(path, method, options.body);
  }

  const data: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const payload = (data ?? {}) as {
      message?: unknown;
      code?: unknown;
      issues?: unknown;
    };
    throw new ApiError(
      res.status,
      typeof payload.message === 'string'
        ? payload.message
        : 'Something went wrong. Try again.',
      typeof payload.code === 'string' ? payload.code : undefined,
      Array.isArray(payload.issues) ? (payload.issues as FieldIssue[]) : undefined,
    );
  }
  return data as T;
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return 'Could not reach the server. Check your connection and try again.';
}