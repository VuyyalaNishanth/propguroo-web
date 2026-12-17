import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { SITE } from "@/lib/data";

const COLS = [
  { title: "Explore", links: [["New Launch", "/new-launch"], ["Hot Deals", "/hot-deals"], ["Plotted sites", "/plots"], ["Villas", "/villas"], ["High-rises", "/high-rises"], ["Group Buy", "/group-buy"]] },
  { title: "Services", links: [["Interiors (15% off)", "/services/interiors"], ["Home loan", "/services/home-loan"], ["Property consultation", "/services/consultation"], ["Legal and documents", "/services/legal-check"], ["All services", "/services"]] },
  { title: "Company", links: [["About", "/about"], ["Builders", "/builders"], ["Help and support", "/help"]] },
  { title: "Legal", links: [["Privacy", "/legal/privacy"], ["Terms", "/legal/terms"], ["RERA disclaimer", "/legal/rera"], ["Cookie policy", "/legal/cookies"]] },
];

export default function Footer() {
  return (
    <footer className="bg-mud pb-28 pt-12 text-limewash md:pb-12">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 md:grid-cols-[1.4fr_repeat(4,auto)] lg:gap-14 md:gap-10 md:px-8">
        <div>
          <Logo tone="light" size="sm" scan={false} />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-limewash/85">Buyer-only property advisors in Bangalore. Our fee is paid by the builder.</p>
          <p className="mt-2 text-xs text-limewash/70">RERA agent no. {SITE.reraAgentNo}</p>
          <div className="mt-5 space-y-1 text-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-limewash/60">Help desk</p>
            <a href={`tel:+91${SITE.phone}`} className="block font-semibold tabular-nums hover:text-white">{SITE.phoneDisplay}</a>
            <a href={`mailto:${SITE.email}`} className="block text-limewash/85 hover:text-white">{SITE.email}</a>
          </div>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h3 className="mb-3 text-sm font-semibold">{c.title}</h3>
            <ul className="space-y-2 text-sm text-limewash/85">
              {c.links.map(([l, h]) => (
                <li key={l}>
                  <Link href={h} className="transition hover:text-white">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto mt-10 max-w-[1200px] border-t border-limewash/15 px-5 pt-6 text-xs text-limewash/60 md:px-8">
        © {new Date().getFullYear()} PropGuroo Realty. Listings shown are sample data during the pilot build.
      </div>
    </footer>
  );
}
