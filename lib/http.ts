const BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/+$/, "");

export type ApiErrorItem = { field?: string; message?: string };

export class ApiError extends Error {
  status: number;
  errors: ApiErrorItem[];

  constructor(status: number, message: string, errors: ApiErrorItem[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

type Envelope<T> = {
  success: boolean;
  message?: string;
  data?: T;
  errors?: ApiErrorItem[];
};

let accessToken: string | null = null;
let organizationId: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** Organization context sent as `x-organization-id` on organization-scoped routes. */
export function setOrganizationId(id: string | null) {
  organizationId = id;
}

export function getOrganizationId(): string | null {
  return organizationId;
}

export function setSessionExpiredHandler(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
}

const NO_REFRESH_PATHS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/refresh-token",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-email",
  "/auth/resend-verification",
]);

function shouldAttemptRefresh(path: string, message: string): boolean {
  if (NO_REFRESH_PATHS.has(path)) return false;
  // `change-password` also returns 401 for a wrong current password; only retry on real token/session errors.
  return /token|unauthori[sz]ed|session|not authenticated/i.test(message);
}

function fallbackMessage(status: number): string {
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 429)
    return "Too many attempts. Please wait a few minutes and try again.";
  if (status >= 500) return "The server ran into a problem. Please try again.";
  return `Request failed (${status})`;
}

async function readEnvelope<T>(res: Response): Promise<Envelope<T> | null> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as Envelope<T>;
  } catch {
    return null;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${BASE}/auth/refresh-token`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          credentials: "include",
          cache: "no-store",
          body: "{}",
        });
        const payload = await readEnvelope<{ accessToken?: string }>(res);
        if (!res.ok || !payload?.success || !payload.data?.accessToken)
          return null;
        accessToken = payload.data.accessToken;
        return accessToken;
      } catch {
        return null;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  retry?: boolean;
};

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, retry = true } = options;
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined && !isFormData)
    headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (organizationId) headers["x-organization-id"] = organizationId;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      credentials: "include",
      cache: "no-store",
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      0,
      "Unable to reach the server. Check your connection and try again.",
    );
  }

  const payload = await readEnvelope<T>(res);
  const message = payload?.message ?? `Request failed (${res.status})`;

  if (res.status === 401 && shouldAttemptRefresh(path, message)) {
    if (retry) {
      const token = await refreshAccessToken();
      if (token) return request<T>(path, { ...options, retry: false });
    }
    accessToken = null;
    sessionExpiredHandler?.();
  }

  if (!res.ok || !payload?.success) {
    throw new ApiError(
      res.status,
      payload?.message || fallbackMessage(res.status),
      payload?.errors ?? [],
    );
  }

  return payload.data as T;
}

export type DownloadResult = { blob: Blob; filename: string | null };

function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1].trim());
  } catch {
    return match[1].trim();
  }
}

async function download(path: string, retry = true): Promise<DownloadResult> {
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (organizationId) headers["x-organization-id"] = organizationId;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "Unable to reach the server. Check your connection and try again.",
    );
  }

  if (res.status === 401) {
    if (retry) {
      const token = await refreshAccessToken();
      if (token) return download(path, false);
    }
    accessToken = null;
    sessionExpiredHandler?.();
  }

  if (!res.ok) {
    const payload = await readEnvelope<{
      message?: string;
      errors?: ApiErrorItem[];
    }>(res);
    throw new ApiError(
      res.status,
      payload?.message || fallbackMessage(res.status),
      payload?.errors ?? [],
    );
  }

  return {
    blob: await res.blob(),
    filename: filenameFromDisposition(res.headers.get("Content-Disposition")),
  };
}

/** POST that returns the raw Response, so the caller can read a streamed (SSE) body. */
async function stream(
  path: string,
  body: unknown,
  signal: AbortSignal,
  signedIn: boolean,
  retry = true,
): Promise<Response> {
  if (signedIn && !accessToken) await refreshAccessToken();

  const headers: Record<string, string> = {
    Accept: "text/event-stream",
    "Content-Type": "application/json",
  };
  if (signedIn && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (signedIn && organizationId) headers["x-organization-id"] = organizationId;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers,
      // Guests send no cookies, so a stale cookie cannot cause a 401.
      credentials: signedIn ? "include" : "omit",
      cache: "no-store",
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ApiError(
      0,
      "Unable to reach the server. Check your connection and try again.",
    );
  }

  if (res.status === 401 && signedIn) {
    if (retry) {
      const token = await refreshAccessToken();
      if (token) return stream(path, body, signal, signedIn, false);
    }
    accessToken = null;
    sessionExpiredHandler?.();
  }

  if (!res.ok || !res.body) {
    const payload = await readEnvelope<never>(res);
    throw new ApiError(
      res.status,
      payload?.message || fallbackMessage(res.status),
      payload?.errors ?? [],
    );
  }

  return res;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  download,
  stream,
};

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}

export function getFieldErrors(error: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!(error instanceof ApiError)) return out;
  for (const item of error.errors) {
    if (
      item &&
      typeof item.field === "string" &&
      item.field &&
      typeof item.message === "string" &&
      !out[item.field]
    ) {
      out[item.field] = item.message;
    }
  }
  return out;
}
