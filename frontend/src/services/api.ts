import { supabase } from "@/lib/supabase";
import type {
  ApiWelcomeResponse,
  AskResponse,
  DeleteDocumentResponse,
  DocumentsResponse,
  FastAPIErrorBody,
  HealthResponse,
  MeResponse,
  UploadResponse,
} from "@/types/api";

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
export const API_BASE_URL = (rawBaseUrl?.trim() || "http://127.0.0.1:8000").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

function extractFastApiErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const detail = (body as FastAPIErrorBody).detail;

  if (typeof detail === "string" && detail.trim()) {
    return detail.trim();
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((entry) => {
        if (!entry || typeof entry !== "object") return null;
        const msg = typeof entry.msg === "string" ? entry.msg : null;
        const loc =
          Array.isArray(entry.loc) && entry.loc.length > 0
            ? String(entry.loc[entry.loc.length - 1])
            : null;
        if (msg && loc && loc !== "body") return `${loc}: ${msg}`;
        return msg;
      })
      .filter((m): m is string => Boolean(m));

    if (messages.length > 0) {
      return messages.join(" ");
    }
  }

  return fallback;
}

let inFlightRefresh: Promise<string | null> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function getAccessToken(): Promise<string | null> {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function refreshAccessTokenOnce(): Promise<string | null> {
  if (!inFlightRefresh) {
    inFlightRefresh = (async () => {
      try {
        const { data, error } = await supabase.auth.refreshSession();
        if (error) return null;
        return data.session?.access_token ?? null;
      } catch {
        return null;
      } finally {
        inFlightRefresh = null;
      }
    })();
  }
  return inFlightRefresh;
}

async function executeFetch(
  path: string,
  init: RequestInit | undefined,
  requiresAuth: boolean,
  hasRetried = false,
): Promise<Response> {
  const url = `${API_BASE_URL}${path}`;
  const headers = new Headers(init?.headers);

  if (requiresAuth) {
    const token = hasRetried ? await refreshAccessTokenOnce() : await getAccessToken();
    if (!token) {
      unauthorizedHandler?.();
      throw new ApiError("Your session has expired. Please sign in again.", 401, false);
    }
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(url, { ...init, headers });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      `Unable to reach the Retrivex backend at ${API_BASE_URL}. Make sure the FastAPI server is running.`,
      0,
      true,
    );
  }

  // Handle HTTP 401 with a single session refresh retry (no infinite loops).
  if (requiresAuth && response.status === 401) {
    if (!hasRetried) {
      return executeFetch(path, init, true, true);
    }
    unauthorizedHandler?.();
  }

  return response;
}

async function parseErrorResponse(response: Response, fallback: string): Promise<ApiError> {
  let data: unknown = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    void response.body?.cancel();
  }
  const message =
    response.status === 401
      ? extractFastApiErrorMessage(data, "Your session has expired. Please sign in again.")
      : extractFastApiErrorMessage(data, fallback);

  return new ApiError(message, response.status, false);
}

async function requestJson<T>(
  path: string,
  init: RequestInit | undefined,
  requiresAuth: boolean,
): Promise<T> {
  const response = await executeFetch(path, init, requiresAuth, false);

  if (!response.ok) {
    throw await parseErrorResponse(response, `Request failed with status ${response.status}.`);
  }

  let data: unknown = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  return data as T;
}

// Public endpoints
export function getWelcome(signal?: AbortSignal): Promise<ApiWelcomeResponse> {
  return requestJson<ApiWelcomeResponse>("/", { method: "GET", signal }, false);
}

export function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/health", { method: "GET", signal }, false);
}

// Protected endpoints
export function getMe(signal?: AbortSignal): Promise<MeResponse> {
  return requestJson<MeResponse>("/me", { method: "GET", signal }, true);
}

export function askQuestion(question: string, signal?: AbortSignal): Promise<AskResponse> {
  return requestJson<AskResponse>(
    "/ask",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: question.trim() }),
      signal,
    },
    true,
  );
}

export function getDocuments(signal?: AbortSignal): Promise<DocumentsResponse> {
  return requestJson<DocumentsResponse>("/documents", { method: "GET", signal }, true);
}

export function uploadDocument(file: File, signal?: AbortSignal): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  // Intentionally do NOT set Content-Type so the browser sets the multipart boundary.
  return requestJson<UploadResponse>("/upload", { method: "POST", body: formData, signal }, true);
}

export function deleteDocument(
  documentId: string,
  signal?: AbortSignal,
): Promise<DeleteDocumentResponse> {
  return requestJson<DeleteDocumentResponse>(
    `/documents/${encodeURIComponent(documentId)}`,
    { method: "DELETE", signal },
    true,
  );
}

/**
 * Fetches a private PDF using the authenticated Supabase access token and returns
 * a Blob so the browser can preview it safely via a revocable object URL.
 */
export async function fetchDocumentPdfBlob(
  documentId: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const response = await executeFetch(
    `/documents/${encodeURIComponent(documentId)}/pdf`,
    { method: "GET", signal },
    true,
    false,
  );

  if (!response.ok) {
    const fallback =
      response.status === 404
        ? "Original PDF file could not be found."
        : response.status === 400
          ? "Invalid document ID."
          : `Unable to load PDF (HTTP ${response.status}).`;
    throw await parseErrorResponse(response, fallback);
  }

  return response.blob();
}
