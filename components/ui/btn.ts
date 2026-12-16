/** Button class strings. Plain module (no "use client") so server components can import it too. */
export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-full bg-terracotta px-6 h-12 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(194_99_58/0.8)] transition hover:bg-terracotta-dark active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
  outline:
    "inline-flex items-center justify-center gap-2 rounded-full border border-charcoal/80 px-6 h-12 text-[15px] font-semibold text-charcoal transition hover:bg-charcoal hover:text-limewash active:scale-[0.98]",
  soft: "inline-flex items-center justify-center gap-2 rounded-xl bg-cement-light px-4 h-11 text-sm font-semibold text-charcoal transition hover:bg-sand active:scale-[0.98]",
  ghostLight:
    "inline-flex items-center justify-center gap-2 rounded-full bg-white/15 backdrop-blur px-5 h-11 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25",
};
