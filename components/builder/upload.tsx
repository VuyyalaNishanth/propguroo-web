"use client";

import { useRef, useState } from "react";
import { outline } from "@/components/admin/ui";
import { MAX_DOC_MB } from "@/lib/listing";
import { MAX_PHOTO_MB } from "@/lib/media";

/** Sends files one by one to the builder's own property. */
export function useUpload(slug: string) {
  const [progress, setProgress] = useState<string>();
  const [errors, setErrors] = useState<string[]>([]);
  async function upload(files: File[], kind: "photo" | "plan" | "document" | "paper", done: (f: { id: string; name: string }) => void) {
    const bad: string[] = [];
    const max = kind === "document" || kind === "paper" ? MAX_DOC_MB : MAX_PHOTO_MB;
    setErrors([]);
    for (const [i, file] of files.entries()) {
      setProgress(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : "Uploading…");
      if (file.size > max * 1024 * 1024) {
        bad.push(`${file.name}: larger than ${max} MB.`);
        continue;
      }
      const body = new FormData();
      body.set("slug", slug);
      body.set("kind", kind);
      body.set("file", file);
      try {
        const r = await fetch("/builder/upload", { method: "POST", body });
        const x = (await r.json().catch(() => ({}))) as { id?: string; name?: string; error?: string };
        if (r.ok && x.id) done({ id: x.id, name: x.name ?? "" });
        else bad.push(`${file.name}: ${x.error ?? "could not be uploaded"}.`);
      } catch {
        bad.push(`${file.name}: could not be uploaded. Check the internet connection.`);
      }
    }
    setProgress(undefined);
    setErrors(bad);
  }
  const problems = errors.length ? <ul role="alert" className="mt-2 space-y-1 text-sm text-terracotta-dark [overflow-wrap:anywhere]">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul> : null;
  return { upload, progress, problems };
}

export function Pick({ label, name = label, accept, multiple, disabled, className = outline, onFiles }: { label: string; /** for screen readers, when the label alone is not clear */ name?: string; accept: string; multiple?: boolean; disabled?: boolean; className?: string; onFiles: (f: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" disabled={disabled} aria-label={name} onClick={() => ref.current?.click()} className={className}>{label}</button>
      <input ref={ref} type="file" accept={accept} multiple={multiple} aria-label={name} className="hidden" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) onFiles(f); }} />
    </>
  );
}
export const PICTURES = "image/jpeg,image/png,image/webp";
