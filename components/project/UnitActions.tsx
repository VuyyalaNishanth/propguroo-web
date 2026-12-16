"use client";

import { useLead } from "@/components/leads/LeadProvider";
import { btn } from "@/components/ui/primitives";
import { ICalc } from "@/components/ui/Icons";

export default function UnitActions({ project, unit }: { project: string; unit: string }) {
  const open = useLead();
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <button type="button" onClick={() => open({ kind: "site-visit", project, unit })} className={btn.primary}>
        Book this unit
      </button>
      <button type="button" onClick={() => open({ kind: "emi", project, unit })} className={btn.outline}>
        <ICalc size={17} /> EMI calculator
      </button>
    </div>
  );
}
