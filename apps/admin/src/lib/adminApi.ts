export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "MODERATOR";

export interface AdminActor {
  id: string;
  email: string;
  username: string;
  fullName: string;
  avatarInitials: string;
  adminRole: AdminRole;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

let cachedAdminCsrfToken: string | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith("fitduel_csrf="));
  return match ? decodeURIComponent(match.slice("fitduel_csrf=".length)) : null;
}

function captureCsrfHeader(res: Response): void {
  const hdr = res.headers.get("x-csrf-token");
  if (hdr) cachedAdminCsrfToken = hdr;
}

async function ensureAdminCsrfToken(method: string): Promise<string | null> {
  const upper = method.toUpperCase();
  if (upper === "GET" || upper === "HEAD" || upper === "OPTIONS") {
    return cachedAdminCsrfToken ?? readCsrfCookie();
  }
  const existing = cachedAdminCsrfToken ?? readCsrfCookie();
  if (existing) return existing;

  try {
    const res = await fetch(`${API_BASE}/csrf-token`, {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" }
    });
    captureCsrfHeader(res);
  } catch {
    // ignore bootstrap failure
  }
  return cachedAdminCsrfToken ?? readCsrfCookie();
}

export class AdminApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const method = init?.method ?? "GET";
  const csrf = await ensureAdminCsrfToken(method);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...((init?.headers as Record<string, string> | undefined) ?? {})
  };
  if (csrf) {
    headers["X-CSRF-Token"] = csrf;
  }

  const res = await fetch(`${API_BASE}/admin${path}`, {
    ...init,
    method,
    credentials: "include",
    headers
  });
  captureCsrfHeader(res);

  const json = (await res.json().catch(() => null)) as
    | { success: true; data: T }
    | { success: false; error?: { code?: string; message?: string } }
    | null;

  if (!res.ok || !json || !("success" in json) || !json.success) {
    const errMsg =
      json && "error" in json && json.error?.message
        ? json.error.message
        : `Admin API request failed (${res.status})`;
    const errCode =
      json && "error" in json && json.error?.code ? json.error.code : "ADMIN_API_ERROR";
    throw new AdminApiError(errMsg, res.status, errCode);
  }

  return json.data;
}
