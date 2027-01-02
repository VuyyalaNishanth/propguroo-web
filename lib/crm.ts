/** Lead words shared by the server and the staff screens. */
export const STAGES = ["New", "Contacted", "Qualified", "Visit booked", "Visited", "Negotiation", "Booked", "Lost"] as const;
export type Stage = (typeof STAGES)[number];
export const RESULTS = ["Answered", "No answer", "Call later", "Wrong number"] as const;
export type Result = (typeof RESULTS)[number];
export const SOURCES = ["Walk-in", "Event", "Referral", "Phone call", "Excel"] as const;
export const isClosed = (stage: string) => stage === "Booked" || stage === "Lost";
export const leadCode = (no: number) => `PG-${no}`;
export const KIND: Record<string, string> = {
  "group-buy": "Group Buy waitlist",
  "site-visit": "Site visit", expert: "Talk to an advisor", callback: "Call back", whatsapp: "WhatsApp", service: "Service", "commercial-notify": "Commercial, notify me",
  "city-notify": "New city, notify me", resale: "Resale", contact: "Contact", help: "Help desk", upload: "Added by staff", "ad-form": "Ad form",
};
