"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { useState } from "react";
import { AvatarStack } from "./Avatars";
import type { Group } from "./types";
import { IChat, IPlus, IUsers } from "@/components/ui/Icons";
import { api, useApi } from "@/lib/api";
import { getProject } from "@/lib/data";
import { useRouter } from "next/navigation";

/** The signed-in buyer's Group Buy collections, Instagram "saved collection" style, plus a New group tile. */
export default function GroupList() {
  const { data, error, loading } = useApi<{ groups: Group[] }>("/api/groups");
  const router = useRouter();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setErr("Give your group a name.");
    setBusy(true);
    try {
      const { group } = await api<{ group: Group }>("/api/groups", { method: "POST", json: { name } });
      router.push(`/account/groups/${group.id}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  if (error) return <p className="rounded-[var(--radius-card)] bg-white p-5 text-sm text-charcoal/70">{error.message}</p>;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* new group tile */}
      <div className="band-light flex min-h-[220px] flex-col justify-center rounded-[var(--radius-card)] border-2 border-dashed border-gold/60 bg-white/[0.04] p-5 text-limewash">
        {naming ? (
          <form onSubmit={create}>
            <p className="mb-2 text-sm font-semibold text-limewash">Name your group</p>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Family, Office friends" className="h-11 w-full rounded-xl border border-limewash/20 bg-white px-3 text-[15px] text-[#2b2a28] outline-none focus:border-gold" />
            {err && <p className="mt-1 text-xs text-sand">{err}</p>}
            <div className="mt-3 flex gap-2">
              <button type="submit" disabled={busy} className="h-10 flex-1 rounded-full bg-terracotta text-sm font-semibold text-white disabled:opacity-60">
                {busy ? "Creating…" : "Create"}
              </button>
              <button type="button" onClick={() => setNaming(false)} className="h-10 rounded-full px-4 text-sm text-limewash/70">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={() => setNaming(true)} className="flex flex-col items-center gap-3 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-gold text-white">
              <IPlus size={26} />
            </span>
            <span className="font-semibold text-limewash">New Group Buy</span>
            <span className="text-sm text-limewash/65">Invite family, friends or colleagues</span>
          </button>
        )}
      </div>

      {loading && !data && [0, 1].map((i) => <div key={i} className="min-h-[220px] rounded-[var(--radius-card)] bg-white/10" />)}

      {data?.groups.map((g, i) => {
        const covers = g.projects.slice(0, 4).map((p) => getProject(p.slug)?.image).filter((x): x is string => !!x && x !== "plot");
        return (
          <motion.div key={g.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link href={`/account/groups/${g.id}`} className="group block overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lift">
              {/* cover like a saved collection: 1, 2 or 4 photos */}
              <div className={`grid aspect-[16/10] gap-0.5 bg-sand-soft ${covers.length >= 4 ? "grid-cols-2 grid-rows-2" : covers.length >= 2 ? "grid-cols-2" : ""}`}>
                {covers.length ? (
                  covers.slice(0, covers.length >= 4 ? 4 : covers.length >= 2 ? 2 : 1).map((src) => (
                    <div key={src} className="relative overflow-hidden">
                      <Image src={src} alt="" fill sizes="300px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                    </div>
                  ))
                ) : (
                  <div className="grid place-items-center text-mud/40">
                    <IUsers size={34} />
                  </div>
                )}
              </div>
              <div className="p-4">
                <p className="truncate font-serif text-lg text-charcoal">{g.name}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <AvatarStack names={g.members.map((m) => m.name)} size={26} />
                  <span className="text-xs text-charcoal/60">
                    {g.members.length} {g.members.length === 1 ? "member" : "members"} · {g.projects.length} {g.projects.length === 1 ? "home" : "homes"}
                  </span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-charcoal/60">
                  <IChat size={13} /> {g.lastMessage ? `${g.lastMessage.name}: ${g.lastMessage.text}` : "No messages yet"}
                </p>
              </div>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
