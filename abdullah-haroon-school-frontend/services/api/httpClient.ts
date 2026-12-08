/**
 * Centralized Frontend API Client
 * Routes all browser API requests through the authenticated Next.js BFF proxy (/api/proxy/...).
 * - Never exposes backend URLs or secrets to browser bundles.
 * - Always checks res.ok and safely parses non-JSON upstream errors.
 * - Supports AbortSignal and redirects cleanly on 401 session expiry.
 */

export const PROXY_API_BASE = "/api/proxy";

export interface ApiJsonResult<T = any> {
  ok: boolean;
  status: number;
  data: T;
}

export async function proxyFetchJson<T = any>(
  apiPath: string,
  init: RequestInit = {}
): Promise<ApiJsonResult<T>> {
  const normalizedPath = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
  const url = `${PROXY_API_BASE}${normalizedPath}`;

  const res = await fetch(url, {
    credentials: "same-origin",
    ...init,
  });

  if (res.status === 401 && typeof window !== "undefined") {
    const current = window.location.pathname + window.location.search;
    if (window.location.pathname !== "/login") {
      window.location.href = `/login?from=${encodeURIComponent(current)}`;
    }
  }

  const text = await res.text();
  let data: any;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {
      success: false,
      message: `Unexpected server response (HTTP ${res.status}).`,
    };
  }

  if (!res.ok && data && typeof data === "object" && data.success === undefined) {
    data.success = false;
  }

  return { ok: res.ok, status: res.status, data: data as T };
}
