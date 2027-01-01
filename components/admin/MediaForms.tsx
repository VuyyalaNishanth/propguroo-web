"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition } from "react";
import { linkAction, photoAction } from "@/app/admin/actions";
import { LINKS, MAX_PHOTOS, MAX_PHOTO_MB, type LinkKind } from "@/lib/media";
import { card, input, outline, primary } from "./ui";

export function Photos({ slug, photos }: { slug: string; photos: { id: string; src: string }[] }) {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string>();
  const [problems, setProblems] = useState<string[]>([]);
  const [added, setAdded] = useState(0);
  const [removing, setRemoving] = useState<string>();
  const [busy, start] = useTransition();

  async function upload(list: File[]) {
    setProblems([]);
    setAdded(0);
    const bad: string[] = [];
    let ok = 0;
    for (const [i, f] of list.entries()) {
      setProgress(`Uploading ${i + 1} of ${list.length}…`);
      let error: string | undefined;
      if (f.size > MAX_PHOTO_MB * 1024 * 1024) error = `larger than ${MAX_PHOTO_MB} MB`;
      else {
        const body = new FormData();
        body.set("slug", slug);
        body.set("photo", f);
        try {
          const r = await fetch("/admin/photos", { method: "POST", body });
          if (!r.ok) error = ((await r.json().catch(() => ({}))) as { error?: string }).error ?? "could not be uploaded";
        } catch {
          error = "could not be uploaded. Check the internet connection";
        }
      }
      if (error) bad.push(`${f.name}: ${error}.`);
      else ok++;
    }
    setProgress(undefined);
    setProblems(bad);
    setAdded(ok);
    if (file.current) file.current.value = "";
    router.refresh();
  }
  const act = (id: string, to: string) =>
    start(async () => {
      const r = await photoAction(slug, id, to);
      setRemoving(undefined);
      setAdded(0);
      setProblems(r.error ? [r.error] : []);
    });
  const small = "min-h-11 px-2 text-sm underline disabled:opacity-40 disabled:no-underline";
  return (
    <section className={card}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl">Photos</h2>
          <p className="mt-1 text-sm text-charcoal/70">JPG, PNG or WebP, up to {MAX_PHOTO_MB} MB each and {MAX_PHOTOS} photos in all. The first photo is the cover.</p>
        </div>
        <button type="button" disabled={!!progress} onClick={() => file.current?.click()} className={primary}>{progress ?? "Add photos"}</button>
        <input ref={file} type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Choose photos" className="hidden" onChange={(e) => e.target.files?.length && upload([...e.target.files])} />
      </div>
      {added > 0 && <p role="status" className="mt-3 text-sm text-[#46593b]">{added} photo{added > 1 ? "s" : ""} added.</p>}
      {!!problems.length && <ul role="alert" className="mt-3 space-y-1 text-sm text-terracotta-dark [overflow-wrap:anywhere]">{problems.map((p, i) => <li key={i}>{p}</li>)}</ul>}
      {photos.length ? (
        <ol className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((p, i) => (
            <li key={p.id} className="overflow-hidden rounded-xl border border-cement-light">
              <div className="relative aspect-[4/3] bg-cement-light">
                <Image src={p.src} alt={`Photo ${i + 1}`} fill sizes="400px" className="object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-navy px-2.5 py-1 text-xs font-semibold text-limewash">Cover</span>}
              </div>
              {removing === p.id ? (
                <div className="flex flex-wrap items-center gap-x-2 px-2">
                  <span className="px-2 text-sm">Delete this photo?</span>
                  <button type="button" disabled={busy} onClick={() => act(p.id, "remove")} className={`${small} font-semibold text-terracotta-dark`}>Delete</button>
                  <button type="button" disabled={busy} onClick={() => setRemoving(undefined)} className={small}>Keep</button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center px-2">
                  {i > 0 && <button type="button" disabled={busy} onClick={() => act(p.id, "first")} className={small}>Make cover</button>}
                  <button type="button" disabled={busy || i === 0} onClick={() => act(p.id, "back")} aria-label={`Move photo ${i + 1} earlier`} className={small}>Earlier</button>
                  <button type="button" disabled={busy || i === photos.length - 1} onClick={() => act(p.id, "next")} aria-label={`Move photo ${i + 1} later`} className={small}>Later</button>
                  <button type="button" disabled={busy} onClick={() => setRemoving(p.id)} aria-label={`Delete photo ${i + 1}`} className={`${small} ml-auto`}>Delete</button>
                </div>
              )}
            </li>
          ))}
        </ol>
      ) : <p className="mt-5 text-sm text-charcoal/70">No photos yet. The website shows the sample photos until you add some.</p>}
    </section>
  );
}

export function LinkForm({ slug, kind, link, embed }: { slug: string; kind: LinkKind; link: string; embed?: string }) {
  const [s, act, busy] = useActionState<{ error?: string }, FormData>(linkAction, {});
  const [v, setV] = useState(link);
  return (
    <form action={act}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="kind" value={kind} />
      <label className="block text-sm font-medium">{LINKS[kind].label}<input name="link" inputMode="url" autoComplete="off" maxLength={500} value={v} onChange={(e) => setV(e.target.value)} placeholder={LINKS[kind].hint} className={`${input} mt-1`} /></label>
      {s.error && <p role="alert" className="mt-2 text-sm text-terracotta-dark">{s.error}</p>}
      <div className="mt-3 flex gap-3">
        <button disabled={busy || !v.trim() || v.trim() === link} className={outline}>{busy ? "Saving…" : "Save"}</button>
        {link && <button name="remove" value="yes" disabled={busy} className="min-h-11 px-2 text-sm underline">Remove</button>}
      </div>
      {embed && (
        <>
          <iframe src={embed} title={`${LINKS[kind].label} preview`} loading="lazy" allow="fullscreen; gyroscope; accelerometer; xr-spatial-tracking; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" className="mt-4 aspect-video w-full rounded-xl bg-charcoal" />
          <p className="mt-2 text-xs text-charcoal/65">Check that it plays here. Buyers will see the same.</p>
        </>
      )}
    </form>
  );
}
