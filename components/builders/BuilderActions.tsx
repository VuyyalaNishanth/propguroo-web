"use client";

import { useLead } from "@/components/leads/LeadProvider";
import { IPhone } from "@/components/ui/Icons";

/** Client buttons for the builder page: callback about this builder, or leave feedback on them. */
export function AskButton({ name }: { name: string }) {
  const open = useLead();
  return (
    <button type="button" onClick={() => open({ kind: "callback" })} className="inline-flex h-12 items-center gap-2 rounded-full bg-terracotta px-6 text-[15px] font-semibold text-white transition hover:bg-terracotta-dark">
      <IPhone size={16} /> Ask about {name}
    </button>
  );
}

export function FeedbackButton() {
  const open = useLead();
  return (
    <button type="button" onClick={() => open({ kind: "expert" })} className="inline-flex h-11 items-center rounded-full border border-charcoal/70 px-5 text-sm font-semibold transition hover:bg-charcoal hover:text-limewash">
      Share your feedback
    </button>
  );
}
