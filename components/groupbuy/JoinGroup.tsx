"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Band, Eyebrow, btn } from "@/components/ui/primitives";
import { IUsers } from "@/components/ui/Icons";
import { api, useApi } from "@/lib/api";
import { useStore } from "@/lib/store";

type Preview = { id: string; name: string; owner: string; members: number; projects: number; joined: boolean };

/** Landing for an invite link: who invited you, then log in and join. */
export default function JoinGroup({ code }: { code: string }) {
  const user = useStore((s) => s.user);
  const router = useRouter();
  const { data, error } = useApi<{ group: Preview }>(`/api/groups/join?code=${encodeURIComponent(code)}`);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const g = data?.group;

  const join = async () => {
    setBusy(true);
    try {
      const r = await api<{ id: string }>("/api/groups/join", { method: "POST", json: { code } });
      router.push(`/account/groups/${r.id}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Band tone="navy" className="min-h-[70svh] py-16 md:py-24" inner="max-w-[560px] text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-gold text-white">
        <IUsers size={30} />
      </span>
      <Eyebrow className="mt-6">Group Buy invite</Eyebrow>
      {error ? (
        <>
          <h1 className="font-serif text-[32px] leading-tight">This invite link has expired</h1>
          <p className="mt-3 text-charcoal/70">Ask your friend to send a fresh link from their group.</p>
        </>
      ) : !g ? (
        <div className="mx-auto mt-4 h-10 w-2/3 rounded-xl bg-white/10" />
      ) : (
        <>
          <h1 className="font-serif text-[34px] leading-tight md:text-[42px]">
            {g.owner} invited you to &ldquo;{g.name}&rdquo;
          </h1>
          <p className="mt-3 text-charcoal/75">
            {g.members} {g.members === 1 ? "member" : "members"} · {g.projects} shared {g.projects === 1 ? "home" : "homes"}. Shortlist together, chat, and get one PropGuroo advisor negotiating for the group.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {g.joined ? (
              <Link href={`/account/groups/${g.id}`} className={btn.primary}>
                Open the group
              </Link>
            ) : user ? (
              <button type="button" onClick={join} disabled={busy} className={btn.primary}>
                {busy ? "Joining…" : "Join the group"}
              </button>
            ) : (
              <Link href={`/login?next=/group-buy/join/${code}`} className={btn.primary}>
                Log in to join
              </Link>
            )}
            <Link href="/group-buy" className="inline-flex h-12 items-center rounded-full border border-limewash/40 px-6 text-[15px] font-semibold text-limewash hover:bg-limewash hover:text-navy">
              How Group Buy works
            </Link>
          </div>
          {err && <p className="mt-4 text-sm text-sand">{err}</p>}
        </>
      )}
    </Band>
  );
}
