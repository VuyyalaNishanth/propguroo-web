"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import GroupChat from "./GroupChat";
import { Avatar } from "./Avatars";
import { inviteText, inviteUrl, type Group } from "./types";
import PropertyCard from "@/components/property/PropertyCard";
import { Band, Eyebrow, btn } from "@/components/ui/primitives";
import { ICheck, IChevronLeft, IClose, ILink, IPlus, IShare, IWhatsApp } from "@/components/ui/Icons";
import { api, useApi } from "@/lib/api";
import { PROJECTS, getProject } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function GroupView({ id }: { id: string }) {
  const user = useStore((s) => s.user);
  const router = useRouter();
  const { data, error, reload } = useApi<{ group: Group }>(user ? `/api/groups/${id}` : null);
  const saved = useStore((s) => s.saved);
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  // two-tap confirm instead of a browser dialog
  const [confirmState, setConfirm] = useState(false);
  useEffect(() => setCanNative(!!navigator.share), []);
  const refresh = useCallback(() => void reload(), [reload]);

  if (!user)
    return (
      <Band tone="navy" className="py-20" inner="max-w-[560px] text-center">
        <h1 className="font-serif text-[34px]">Log in to open this group</h1>
        <Link href={`/login?next=/account/groups/${id}`} className={`${btn.primary} mt-8`}>
          Log in
        </Link>
      </Band>
    );
  if (error)
    return (
      <Band tone="cream" className="py-20" inner="max-w-[560px] text-center">
        <h1 className="font-serif text-[30px]">This group isn&apos;t available</h1>
        <p className="mt-2 text-charcoal/70">It may have been deleted, or you&apos;re not a member yet. Ask the person who invited you to send the link again.</p>
        <Link href="/account#groups" className={`${btn.outline} mt-8`}>
          Back to my groups
        </Link>
      </Band>
    );
  if (!data)
    return (
      <Band tone="navy" className="py-10">
        <div className="h-24 w-2/3 rounded-2xl bg-white/10" />
      </Band>
    );

  const g = data.group;
  const inGroup = new Set(g.projects.map((p) => p.slug));
  const addable = saved.filter((s) => !inGroup.has(s) && getProject(s));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteText(g, g.inviteCode));
    } catch {
      /* blocked */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const native = async () => {
    try {
      await navigator.share({ title: `Join "${g.name}" on PropGuroo`, text: inviteText(g, g.inviteCode).split("\n")[0], url: inviteUrl(g.inviteCode) });
    } catch {
      /* cancelled */
    }
  };
  const add = async (slug: string) => {
    setBusy(slug);
    try {
      await api(`/api/groups/${g.id}/projects`, { method: "POST", json: { slug } });
      await reload();
    } finally {
      setBusy(null);
    }
  };
  const remove = async (slug: string) => {
    setBusy(slug);
    try {
      await api(`/api/groups/${g.id}/projects?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
      await reload();
    } finally {
      setBusy(null);
    }
  };
  const leaveOrDelete = async () => {
    if (!confirmState) {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 4000);
      return;
    }
    if (g.isOwner) await api(`/api/groups/${g.id}`, { method: "DELETE" });
    else await api(`/api/groups/${g.id}/leave`, { method: "POST" });
    router.push("/account#groups");
  };

  return (
    <>
      <Band tone="navy" className="py-7 md:py-9">
        <Link href="/account#groups" className="mb-3 inline-flex items-center gap-1 text-sm text-charcoal/70 hover:text-gold">
          <IChevronLeft size={16} /> My groups
        </Link>
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Eyebrow>Group Buy</Eyebrow>
            <h1 className="font-serif text-[34px] leading-tight md:text-[44px]">{g.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="flex -space-x-2">
                {g.members.map((m, i) => (
                  <Avatar key={m.id} name={m.name} i={i} size={34} />
                ))}
              </span>
              <span className="text-sm text-charcoal/75">
                {g.members.map((m) => (m.me ? "You" : m.name) + (m.owner ? " (owner)" : "")).join(", ")}
              </span>
            </div>
          </div>
          <div className="band-light rounded-2xl bg-white p-4 text-charcoal shadow-lift lg:w-[440px]">
            <p className="text-sm font-semibold">Invite family, friends or colleagues</p>
            <p className="mt-0.5 text-xs text-charcoal/60">They log in to PropGuroo with their phone and join with this link.</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(inviteText(g, g.inviteCode))}`} target="_blank" rel="noopener noreferrer" className={btn.soft + " whitespace-nowrap px-2 text-[13px] [&>svg]:shrink-0"}>
                <IWhatsApp size={16} /> WhatsApp
              </a>
              <button type="button" onClick={copy} className={btn.soft + " whitespace-nowrap px-2 text-[13px] [&>svg]:shrink-0"}>
                {copied ? <ICheck size={16} className="text-sage" /> : <ILink size={16} />} {copied ? "Copied" : "Copy link"}
              </button>
              {canNative ? (
                <button type="button" onClick={native} className={btn.soft + " whitespace-nowrap px-2 text-[13px] [&>svg]:shrink-0"}>
                  <IShare size={16} /> More
                </button>
              ) : (
                <Link href="/group-buy" className={btn.soft + " whitespace-nowrap px-2 text-[13px] [&>svg]:shrink-0"}>
                  How it works
                </Link>
              )}
            </div>
          </div>
        </div>
      </Band>

      <Band tone="cream" className="pb-28 md:pb-14" inner="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-8">
        <div className="min-w-0">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="font-serif text-[26px] leading-tight">
              Shared homes <span className="text-charcoal/50">({g.projects.length})</span>
            </h2>
            <Link href="/hot-deals" className="text-sm font-medium text-terracotta">
              Find more homes
            </Link>
          </div>

          {addable.length > 0 && (
            <div className="mb-5 rounded-[var(--radius-card)] bg-white p-4 shadow-soft">
              <p className="mb-2 text-sm font-semibold">Add from your wishlist</p>
              <div className="flex flex-wrap gap-2">
                {addable.map((s) => (
                  <button key={s} type="button" disabled={busy === s} onClick={() => add(s)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-sand-soft px-3.5 text-sm font-medium text-mud transition hover:bg-sand disabled:opacity-50">
                    <IPlus size={15} /> {getProject(s)!.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {g.projects.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <AnimatePresence initial={false}>
                {g.projects.map((x) => {
                  const p = getProject(x.slug);
                  if (!p) return null;
                  return (
                    <motion.div key={x.slug} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="relative">
                      <PropertyCard p={p} />
                      <p className="mt-1.5 px-1 text-xs text-charcoal/60">Shared by {x.addedBy}</p>
                      {x.canRemove && (
                        <button type="button" onClick={() => remove(x.slug)} disabled={busy === x.slug} aria-label={`Remove ${p.name} from group`} className="absolute left-3 top-12 grid size-8 place-items-center rounded-full bg-white/90 text-charcoal shadow transition hover:text-terracotta">
                          <IClose size={16} />
                        </button>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          ) : (
            <div className="rounded-[var(--radius-card)] bg-white p-6 text-center shadow-soft">
              <p className="font-semibold">No homes shared yet</p>
              <p className="mt-1 text-sm text-charcoal/65">Open any home and use Share → Add to a Group Buy, or add from your wishlist above.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {PROJECTS.slice(0, 3).map((p) => (
                  <button key={p.slug} type="button" onClick={() => add(p.slug)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-sand-soft px-3.5 text-sm font-medium text-mud hover:bg-sand">
                    <IPlus size={15} /> {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-charcoal/10 pt-5 text-sm">
            <span className="text-charcoal/60">Ready to talk numbers? Your PropGuroo advisor negotiates for the whole group.</span>
            <button type="button" onClick={leaveOrDelete} className="ml-auto font-medium text-charcoal/60 hover:text-terracotta-dark">
              {confirmState ? (g.isOwner ? "Tap again to delete the group" : "Tap again to leave") : g.isOwner ? "Delete group" : "Leave group"}
            </button>
          </div>
        </div>

        <aside className="lg:sticky lg:top-[84px] lg:self-start">
          <GroupChat groupId={g.id} onActivity={refresh} />
        </aside>
      </Band>
    </>
  );
}
