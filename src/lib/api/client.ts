export type ApiErrorShape = {
  status: number;
  message: string;
  fields?: Record<string, string[]>;
  code?: string;
};

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string[]>;
  code?: string;

  constructor(shape: ApiErrorShape) {
    super(shape.message);
    this.name = "ApiError";
    this.status = shape.status;
    this.fields = shape.fields;
    this.code = shape.code;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  skipRefresh?: boolean;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");
let refreshPromise: Promise<boolean> | null = null;

async function normalizeResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}

function payloadMessage(payload: unknown, status: number): string {
  if (typeof payload === "object" && payload !== null) {
    const record = payload as Record<string, unknown>;
    for (const key of ["message", "error", "detail"]) {
      if (typeof record[key] === "string") return record[key];
    }
  }
  const messages: Record<number, string> = {
    400: "The request could not be processed.",
    401: "Your session has expired. Please sign in again.",
    403: "You do not have permission to perform this action.",
    409: "This information conflicts with an existing record.",
    422: "Please review the highlighted fields.",
    429: "Too many requests. Please wait and try again.",
    500: "The server encountered an unexpected error.",
  };
  return messages[status] ?? "Unable to reach the server.";
}

function fieldErrors(payload: unknown): Record<string, string[]> | undefined {
  if (typeof payload !== "object" || payload === null) return undefined;
  const record = payload as Record<string, unknown>;
  const source = record.errors ?? record.validationErrors;
  if (!source || typeof source !== "object") return undefined;
  return Object.fromEntries(
    Object.entries(source).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.map(String) : [String(value)],
    ]),
  );
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const activeOrganization = typeof window === "undefined"
    ? null
    : window.localStorage.getItem("hireflow.activeOrganization");

  const headers = new Headers(options.headers);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (activeOrganization) headers.set("X-Organization-ID", activeOrganization);

  const execute = () => fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    credentials: "include",
  });

  let response = await execute();
  if (response.status === 401 && !options.skipRefresh && path !== "/api/v1/auth/refreshToken") {
    refreshPromise ??= (async () => {
      try {
        const refreshResponse = await fetch(`${API_URL}/api/v1/auth/refreshToken`, {
          method: "POST",
          credentials: "include",
        });
        return refreshResponse.ok;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
    const refreshed = await refreshPromise;
    if (refreshed) {
      response = await execute();
    } else if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("hireflow:session-invalid"));
    }
  }

  const payload = await normalizeResponse(response);
  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      message: payloadMessage(payload, response.status),
      fields: fieldErrors(payload),
      code: typeof payload === "object" && payload !== null
        ? String((payload as Record<string, unknown>).code ?? "")
        : undefined,
    });
  }
  return payload as T;
}
