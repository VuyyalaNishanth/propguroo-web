import type { Metadata } from "next";
import Link from "next/link";
import ExplainerVideo from "@/components/groupbuy/ExplainerVideo";
import WaitlistForm from "@/components/groupbuy/WaitlistForm";
import { Band, Eyebrow, Reveal, SectionHeading } from "@/components/ui/primitives";
import { btn } from "@/components/ui/btn";
import { IBriefcase, IChat, IHeart, IHome, IShield, ITag, IUser, IUsers } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Group Buy",
  description: "Buy with family, friends or colleagues. Shortlist together, and let one PropGuroo advisor negotiate a group price with the builder.",
};

const STEPS = [
  { t: "Start a group", d: "Create a Group Buy in your account and give it a name, like “Family” or “Office friends”.", icon: <IUsers size={22} /> },
  { t: "Invite your people", d: "Share the invite link on WhatsApp. They log in to PropGuroo with their phone and join.", icon: <IChat size={22} /> },
  { t: "Shortlist together", d: "Everyone adds homes to the group, compares them and talks it through in the group chat.", icon: <IHeart size={22} /> },
  { t: "We negotiate as one", d: "Your PropGuroo advisor takes the group’s combined demand to the builder and asks for a group price.", icon: <ITag size={22} /> },
  { t: "Each of you books", d: "Every member books their own unit, in their own name, with their own loan, at the group price.", icon: <IHome size={22} /> },
];

const WHO = [
  { t: "Family", d: "Parents, siblings or cousins buying homes near each other.", icon: <IHome size={22} /> },
  { t: "Friends", d: "A circle of friends who want to live in the same community.", icon: <IUsers size={22} /> },
  { t: "Colleagues", d: "Teams from the same company looking near the same office.", icon: <IBriefcase size={22} /> },
  { t: "Community groups", d: "Associations and neighbours moving up together.", icon: <IUser size={22} /> },
];

const RULES = [
  "Each member is a genuine buyer and books their own home.",
  "Members pick units in the same project, so the builder sees one deal.",
  "Every booking, loan and agreement stays in each buyer’s own name.",
  "Your number is shared only with your PropGuroo advisor, never with other agents.",
];

/* Discount slabs: NOT CONFIRMED. Bhargav to confirm the numbers with builders before launch.
   Keep the [X] placeholders until then. */
const SLABS = [
  { size: "2–3 buyers", value: "Up to [X]%", bar: 0.4 },
  { size: "4–6 buyers", value: "Up to [Y]%", bar: 0.7 },
  { size: "7 or more", value: "Up to [Z]%", bar: 1 },
];

/** Group Buy explainer + waitlist. */
export default function GroupBuyPage() {
  return (
    <>
      {/* hero + video */}
      <Band tone="navy" className="pt-8 md:pt-12" inner="grid items-center gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
        <Reveal>
          <Eyebrow>Group Buy · coming soon</Eyebrow>
          <h1 className="font-serif text-[40px] leading-[1.05] md:text-[56px]">
            Buy together. <span className="italic text-gold">Negotiate as one.</span>
          </h1>
          <p className="mt-4 max-w-[480px] text-[16px] leading-relaxed text-charcoal/75">
            Bring family, friends or colleagues into one group. Shortlist homes together, chat in one place, and let one PropGuroo advisor ask the builder for a group price.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#waitlist" className={btn.primary}>
              Join the waitlist
            </a>
            <Link href="/account#groups" className="inline-flex h-12 items-center rounded-full border border-limewash/40 px-6 text-[15px] font-semibold text-limewash transition hover:bg-limewash hover:text-navy">
              Start a group
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <ExplainerVideo />
        </Reveal>
      </Band>

      {/* how it works */}
      <Band tone="cream">
        <SectionHeading eyebrow="How it works" title="From one shortlist to everyone’s keys" />
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.t} delay={i * 0.06} className="relative rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
              <span className="absolute right-4 top-3 font-serif text-[40px] leading-none text-sand">{i + 1}</span>
              <span className="grid size-11 place-items-center rounded-full bg-terracotta text-white">{s.icon}</span>
              <h3 className="mt-4 text-[17px] font-semibold">{s.t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal/70">{s.d}</p>
            </Reveal>
          ))}
        </ol>
      </Band>

      {/* who can join */}
      <Band tone="white" inner="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
        <div>
          <SectionHeading eyebrow="Who can join" title="Anyone you’d happily live next to" />
          <div className="grid gap-3 sm:grid-cols-2">
            {WHO.map((w, i) => (
              <Reveal key={w.t} delay={i * 0.05} className="flex gap-4 rounded-[var(--radius-card)] bg-sand-soft p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy text-gold">{w.icon}</span>
                <div>
                  <h3 className="font-semibold">{w.t}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-charcoal/70">{w.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal className="self-end rounded-[var(--radius-card)] bg-navy p-6 text-[#f5f2ec] md:p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">The ground rules</p>
          <ul className="mt-4 space-y-3">
            {RULES.map((r) => (
              <li key={r} className="flex gap-3 text-[15px] leading-relaxed">
                <IShield size={18} className="mt-0.5 shrink-0 text-gold" /> {r}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-[#f5f2ec]/60">Group size and booking window are confirmed by your advisor for each project.</p>
        </Reveal>
      </Band>

      {/* discounts */}
      <Band tone="navy" inner="grid items-center gap-8 lg:grid-cols-[1fr_1.3fr] lg:gap-12">
        <div>
          <Eyebrow>Group discounts</Eyebrow>
          <h2 className="font-serif text-[32px] leading-tight md:text-[40px]">Bigger group, better price</h2>
          <p className="mt-3 max-w-[440px] text-[15.5px] leading-relaxed text-charcoal/75">
            Builders price differently when several buyers commit together. The more homes your group books in one project, the larger the discount your advisor asks for.
          </p>
          <ul className="mt-5 space-y-2 text-[15px] text-charcoal/85">
            <li>· One advisor and one site visit plan for the whole group</li>
            <li>· Each member still compares and decides on their own</li>
            <li>· Agreement, loan and registration help for every member</li>
          </ul>
        </div>
        <div>
          <div className="grid gap-3 sm:grid-cols-3">
            {SLABS.map((s, i) => (
              <Reveal key={s.size} delay={i * 0.08} className="relative overflow-hidden rounded-[var(--radius-card)] bg-white p-5 shadow-lift">
                <p className="text-sm font-semibold text-charcoal/70">{s.size}</p>
                <p className="mt-2 font-serif text-[30px] leading-none text-charcoal">{s.value}</p>
                <p className="mt-1 text-xs text-charcoal/60">off the builder price</p>
                <div className="mt-5 h-2 overflow-hidden rounded-full bg-sand-soft">
                  <div className="h-full rounded-full bg-gradient-to-r from-gold to-terracotta" style={{ width: `${s.bar * 100}%` }} />
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-3 rounded-xl bg-white/[0.06] px-4 py-3 text-xs leading-relaxed text-charcoal/70">
            Discount slabs are being finalised with builders. The final group price depends on the project, the units booked and the builder’s approval, and your advisor confirms it in writing before anyone books.
          </p>
        </div>
      </Band>

      {/* waitlist */}
      <Band tone="sand" id="waitlist" className="scroll-mt-16 pb-28 md:pb-14" inner="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-12">
        <Reveal>
          <Eyebrow>Waitlist</Eyebrow>
          <h2 className="font-serif text-[32px] leading-tight md:text-[40px]">Be first when Group Buy opens</h2>
          <p className="mt-3 max-w-[440px] text-[15.5px] leading-relaxed text-charcoal/75">
            Group prices open project by project. Join the waitlist and your PropGuroo advisor will call you when a group deal opens in your budget.
          </p>
          <p className="mt-6 text-sm text-charcoal/70">Already have people in mind?</p>
          <Link href="/account#groups" className={`${btn.outline} mt-2`}>
            <IUsers size={18} /> Start a group now
          </Link>
        </Reveal>
        <WaitlistForm />
      </Band>
    </>
  );
}
