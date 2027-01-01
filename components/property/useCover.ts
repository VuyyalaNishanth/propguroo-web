"use client";

import { useEffect, useState } from "react";

let loading: Promise<Record<string, string>> | undefined;
let loadedAt = 0;
/** One request for the whole page, refreshed after a minute. */
function load() {
  if (!loading || Date.now() - loadedAt > 60_000) {
    loadedAt = Date.now();
    loading = fetch("/api/covers").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  }
  return loading;
}

/** The property's own cover photo when staff added one, otherwise the built-in photo. */
export function useCover(p: { slug: string; image: string }) {
  const [cover, setCover] = useState<string>();
  useEffect(() => {
    let on = true;
    load().then((c) => on && setCover(c[p.slug]));
    return () => {
      on = false;
    };
  }, [p.slug]);
  return cover ?? p.image;
}
