import { Platform } from "react-native";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type RequestOptions = {
  method?: HttpMethod;
  body?: unknown;
};

type ApiErrorPayload = {
  message?: string;
  title?: string;
  errors?: Record<string, string[]>;
};

function resolveApiUrl(): string {
  const defaultUrl =
    Platform.OS === "android"
      ? "http://10.0.2.2:5299"
      : "http://localhost:5299";
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

  return (configuredUrl || defaultUrl).replace(/\/+$/, "");
}

export const API_URL = resolveApiUrl();

let authToken: string | null = null;
let handleUnauthorized: (() => void) | null = null;

export function setToken(token: string | null): void {
  authToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  handleUnauthorized = handler;
}

function buildHeaders(hasBody: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (hasBody) {
    headers["Content-Type"] = "application/json";
  }

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  return headers;
}

function formatErrorMessage(
  status: number,
  payload: ApiErrorPayload | null,
): string {
  if (payload?.message) {
    return payload.message;
  }

  if (payload?.errors) {
    const validationMessages = Object.values(payload.errors).flat().join(" ");
    if (validationMessages) {
      return validationMessages;
    }
  }

  return payload?.title || `Falha na requisição (${status})`;
}

export async function api<T = void>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body } = options;
  const hasBody = body !== undefined;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_URL}/api${normalizedPath}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: buildHeaders(hasBody),
      body: hasBody ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      `Não foi possível conectar ao servidor em ${API_URL}. Verifique sua conexão e o endereço da API.`,
    );
  }

  if (response.status === 401 && authToken) {
    handleUnauthorized?.();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response
    .json()
    .catch(() => null)) as ApiErrorPayload | null;

  if (!response.ok) {
    throw new Error(formatErrorMessage(response.status, payload));
  }

  return payload as T;
}
