"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { btn } from "@/components/ui/primitives";
import { getProject } from "@/lib/data";
import { store, useStore } from "@/lib/store";

const KIND: Record<string, string> = {
  "site-visit": "Site visit",
  expert: "Talk to an advisor",
  callback: "Callback",
  whatsapp: "WhatsApp chat",
  service: "Service request",
  "commercial-notify": "Commercial alert",
};

export default function AccountView() {
  const user = useStore((s) => s.user);
  const enquiries = useStore((s) => s.enquiries);
  const router = useRouter();

  if (!user)
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="font-serif text-[38px]">My account</h1>
        <p className="mt-3 text-charcoal/70">Log in to see your enquiries, site visits and documents.</p>
        <Link href="/login?next=/account" className={`${btn.primary} mt-8`}>
          Log in
        </Link>
      </div>
    );

  const visits = enquiries.filter((e) => e.kind === "site-visit");
  const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

  return (
    <div className="mx-auto max-w-[1000px] px-5 pb-24 pt-12 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[40px] leading-tight">Hello, {user.name.split(" ")[0]}</h1>
          <p className="mt-1 text-charcoal/70">+91 {user.phone.slice(0, 5)} {user.phone.slice(5)} · WhatsApp updates {user.whatsapp ? "on" : "off"}</p>
        </div>
        <button type="button" onClick={() => { store.logout(); router.push("/"); }} className={btn.outline + " h-10"}>
          Log out
        </button>
      </div>

      <section id="visits" className="mt-12 scroll-mt-24">
        <h2 className="mb-4 font-serif text-[26px]">Site visits</h2>
        {visits.length ? (
          <ul className="space-y-3">
            {visits.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
                <div>
                  <p className="font-semibold">{getProject(v.project ?? "")?.name ?? "Project to be suggested by your advisor"}</p>
                  <p className="text-sm text-charcoal/70">{fmt(v.when)} · Advisor: [assigned after confirmation]</p>
                </div>
                <span className="rounded-full bg-sand-soft px-3 py-1 text-xs font-semibold text-mud">Awaiting confirmation</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[var(--radius-card)] border border-dashed border-cement p-6 text-charcoal/70">No visits booked yet.</p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="mb-4 font-serif text-[26px]">Enquiries</h2>
        {enquiries.length ? (
          <ul className="overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft">
            {enquiries.map((e, i) => (
              <li key={e.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${i ? "border-t border-charcoal/8" : ""}`}>
                <div>
                  <p className="font-medium">{KIND[e.kind] ?? e.kind}{e.project ? ` · ${getProject(e.project)?.name}` : ""}</p>
                  <p className="text-xs text-charcoal/60">{fmt(e.createdAt)}</p>
                </div>
                <span className="rounded-full bg-cement-light px-3 py-1 text-xs font-semibold">{e.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[var(--radius-card)] border border-dashed border-cement p-6 text-charcoal/70">No enquiries yet.</p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="mb-4 font-serif text-[26px]">Documents</h2>
        <p className="rounded-[var(--radius-card)] border border-dashed border-cement p-6 text-charcoal/70">KYC and loan document uploads open once secure storage is connected.</p>
      </section>
    </div>
  );
}
