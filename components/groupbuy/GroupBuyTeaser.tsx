import Link from "next/link";
import Image from "next/image";
import { Eyebrow, Reveal } from "@/components/ui/primitives";
import { btn } from "@/components/ui/btn";
import { IChat, IHeart, ITag, IUsers } from "@/components/ui/Icons";

/** Home page band that points to /group-buy. */
export default function GroupBuyTeaser() {
  const points = [
    { t: "Make a shared shortlist", icon: <IHeart size={18} /> },
    { t: "Invite family, friends, colleagues", icon: <IUsers size={18} /> },
    { t: "Chat in one place", icon: <IChat size={18} /> },
    { t: "One advisor asks for a group price", icon: <ITag size={18} /> },
  ];
  return (
    <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-5 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
      <Reveal>
        <Eyebrow>New · Group Buy</Eyebrow>
        <h2 className="font-serif text-[32px] leading-[1.08] md:text-[44px]">
          Buy together. <span className="italic text-gold">Negotiate as one.</span>
        </h2>
        <p className="mt-3 max-w-[480px] text-[15.5px] leading-relaxed text-charcoal/75">When several buyers commit to one project, builders listen. Group Buy turns your circle into one strong offer.</p>
        <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {points.map((p) => (
            <li key={p.t} className="flex items-center gap-3 text-[15px]">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold/20 text-gold">{p.icon}</span>
              {p.t}
            </li>
          ))}
        </ul>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/group-buy" className={btn.primary}>
            See how it works
          </Link>
          <Link href="/group-buy#waitlist" className="inline-flex h-12 items-center rounded-full border border-limewash/40 px-6 text-[15px] font-semibold text-limewash transition hover:bg-limewash hover:text-navy">
            Join the waitlist
          </Link>
        </div>
      </Reveal>
      <Reveal delay={0.1} className="relative">
        <div className="grid grid-cols-2 gap-3">
          {["/images/apartments-blue.jpg", "/images/villa-pool.jpg", "/images/living-bright.jpg", "/images/terra-grove.jpg"].map((src, i) => (
            <div key={src} className={`relative overflow-hidden rounded-[var(--radius-card)] ${i % 2 ? "mt-6 aspect-[4/5]" : "aspect-[4/5]"}`}>
              <Image src={src} alt="" fill sizes="(min-width: 1024px) 260px, 45vw" className="object-cover" />
            </div>
          ))}
        </div>
        <div className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#2b2a28] shadow-lift">
          <span className="flex -space-x-2">
            {["bg-terracotta", "bg-gold", "bg-sage", "bg-mud"].map((c, i) => (
              <span key={c} className={`grid size-7 place-items-center rounded-full text-[11px] text-white ring-2 ring-white ${c}`}>{"ASRK"[i]}</span>
            ))}
          </span>
          One group, one offer
        </div>
      </Reveal>
    </div>
  );
}
