import type { Auth } from "./types";

const AUTH_STORAGE_KEY = "giro_auth";

export function getAuth(): Auth | null {
  try {
    const saved = localStorage.getItem(AUTH_STORAGE_KEY);
    return saved ? (JSON.parse(saved) as Auth) : null;
  } catch {
    return null;
  }
}

export function setAuth(auth: Auth | null): void {
  if (auth) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  } else {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type RequestOptions = {
  method?: HttpMethod; // default GET
  body?: unknown;
};

function buildHeaders(
  hasBody: boolean,
  auth: Auth | null,
): Record<string, string> {
  const headers: Record<string, string> = {};

  if (hasBody) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    headers.Authorization = `Bearer ${auth.token}`;
  }

  return headers;
}

function extractErrorMessage(data: any): string | undefined {
  if (data?.message) return data.message;

  if (data?.errors) {
    return Object.values<string[]>(data.errors).flat().join(" ");
  }

  return data?.title;
}

export async function api<T = void>(
  path: string,
  { method = "GET", body }: RequestOptions = {},
): Promise<T> {
  const auth = getAuth();
  const hasBody = body !== undefined;

  const response = await fetch(`/api${path}`, {
    method,
    headers: buildHeaders(hasBody, auth),
    body: hasBody ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && auth) {
    setAuth(null);
    location.reload();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = extractErrorMessage(data);
    throw new Error(message || `Request failed (${response.status})`);
  }

  return data as T;
}
