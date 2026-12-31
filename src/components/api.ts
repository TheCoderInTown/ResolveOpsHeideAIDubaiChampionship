import { appUrl } from "@/lib/paths";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

/** Calls the app's API and always returns a result, so no failure is silent. */
async function call<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(appUrl(path), { cache: "no-store", ...init });
    const data = await response.json().catch(() => null);
    if (response.ok && data) return { ok: true, data };
    return { ok: false, status: response.status, error: data?.error || "The server could not complete that. Try again." };
  } catch {
    return { ok: false, status: 0, error: "The server could not be reached. Check your connection, then try again." };
  }
}

export const get = <T>(path: string) => call<T>(path);
export const post = <T = unknown>(path: string, body: unknown = {}) =>
  call<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
