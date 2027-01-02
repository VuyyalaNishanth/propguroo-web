"use client";

/**
 * Client helpers for the pilot API (app/api/*).
 * The server's session cookie decides who is logged in; localStorage only holds a copy for display.
 * When the server says the session is gone, that copy is dropped and the page offers the login again.
 */

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { store } from "./store";

export async function endSession() {
  await fetch("/api/session", { method: "DELETE" }).catch(() => undefined);
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public data: Record<string, unknown> = {}) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.json !== undefined ? { "Content-Type": "application/json", ...init?.headers } : init?.headers,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  if (res.status === 401) store.logout();
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as { error?: string }).error ?? "Something went wrong. Please try again.", res.status, data);
  return data as T;
}

/* ---------- Likes: kept in this browser, and on the server once the buyer has logged in ---------- */
let likes: Promise<unknown> = Promise.resolve();
/** One after another, so a quick like and unlike arrive in that order. */
function sendLikes(projects: string[], on: boolean) {
  if (!projects.length || !store.get().user) return;
  likes = likes.then(() => api("/api/likes", { method: "POST", json: { projects: projects.slice(-100), on }, keepalive: true })).catch(() => undefined);
}
/** Right after login: what the buyer saved before. */
export const sendSavedLikes = () => sendLikes(store.get().saved, true);
export function toggleLike(slug: string) {
  store.toggleSaved(slug);
  sendLikes([slug], store.get().saved.includes(slug));
}

/** Small fetch hook: data, error, loading, reload. */
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(!!url);
  const load = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    try {
      setData(await api<T>(url));
      setError(null);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setLoading(false);
    }
  }, [url]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, error, loading, reload: load, setData };
}

/* ---------- View counts: fetched once per page load and shared by every card ---------- */
let views: Record<string, number> | null = null;
let viewsPromise: Promise<void> | null = null;
const viewListeners = new Set<() => void>();
function loadViews() {
  if (!viewsPromise)
    viewsPromise = fetch("/api/views")
      .then((r) => r.json())
      .then((d) => {
        views = d.views ?? {};
        viewListeners.forEach((l) => l());
      })
      .catch(() => {
        viewsPromise = null;
      });
}
export function useViews(slug: string): number | null {
  return useSyncExternalStore(
    (l) => {
      loadViews();
      viewListeners.add(l);
      return () => viewListeners.delete(l);
    },
    () => (views ? views[slug] ?? 0 : null),
    () => null
  );
}
/** Count this page view (server dedupes per visitor per day) and update the shared counts. */
export async function recordView(slug: string) {
  try {
    const r = await fetch("/api/views", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug }) });
    const d = await r.json();
    if (typeof d.total === "number") {
      views = { ...(views ?? {}), [slug]: d.total };
      viewListeners.forEach((l) => l());
    }
  } catch {
    /* offline: skip */
  }
}

export function compactCount(n: number) {
  if (n < 1000) return String(n);
  if (n < 100000) return `${(n / 1000).toFixed(n < 10000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `${(n / 100000).toFixed(1).replace(/\.0$/, "")}L`;
}
