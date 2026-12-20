const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

let cachedCsrfToken: string | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith("fitduel_csrf="));
  return match ? decodeURIComponent(match.slice("fitduel_csrf=".length)) : null;
}

function captureCsrfHeader(res: Response): void {
  const hdr = res.headers.get("x-csrf-token");
  if (hdr) cachedCsrfToken = hdr;
}

async function ensureCsrfToken(method: string): Promise<string | null> {
  const upper = method.toUpperCase();
  if (upper === "GET" || upper === "HEAD" || upper === "OPTIONS") {
    return cachedCsrfToken ?? readCsrfCookie();
  }
  const existing = cachedCsrfToken ?? readCsrfCookie();
  if (existing) return existing;

  try {
    const res = await fetch(`${API_BASE}/csrf-token`, {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" }
    });
    captureCsrfHeader(res);
  } catch {
    // ignore bootstrap failure; main call will surface network error
  }
  return cachedCsrfToken ?? readCsrfCookie();
}

export class WebApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function rawFetch(path: string, init?: RequestInit): Promise<Response> {
  const method = init?.method ?? "GET";
  const csrf = await ensureCsrfToken(method);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...((init?.headers as Record<string, string> | undefined) ?? {})
  };
  if (csrf) {
    headers["X-CSRF-Token"] = csrf;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    method,
    credentials: "include",
    headers
  });
  captureCsrfHeader(res);
  return res;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
  allowRefresh = true
): Promise<T> {
  let res = await rawFetch(path, init);

  if (
    res.status === 401 &&
    allowRefresh &&
    !path.startsWith("/auth/login") &&
    !path.startsWith("/auth/register") &&
    !path.startsWith("/auth/refresh")
  ) {
    const refreshRes = await rawFetch("/auth/refresh", { method: "POST" });
    if (refreshRes.ok) {
      res = await rawFetch(path, init);
    }
  }

  const json = (await res.json().catch(() => null)) as
    | { success: true; data: T }
    | { success: false; error?: { code?: string; message?: string } }
    | null;

  if (!res.ok || !json || !("success" in json) || !json.success) {
    const errMsg =
      json && "error" in json && json.error?.message
        ? json.error.message
        : `Request failed (${res.status})`;
    const errCode =
      json && "error" in json && json.error?.code ? json.error.code : "WEB_API_ERROR";
    throw new WebApiError(errMsg, res.status, errCode);
  }

  return json.data;
}
