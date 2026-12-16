"use client";

import { LeadForm } from "@/components/leads/LeadProvider";

export default function ServiceRequest({ service }: { service: string }) {
  return (
    <div className="rounded-[20px] bg-white p-6 shadow-lift">
      <h2 className="mb-5 font-serif text-2xl">Request this service</h2>
      <LeadForm kind="service" service={service} inline />
    </div>
  );
}
