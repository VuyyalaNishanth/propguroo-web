/** Booking words and rules shared by the server and the screens. */
export type BookingState = "waiting" | "confirmed" | "cancelled";
export type Commission = "due" | "claimed" | "paid";
export const MAX_AGREEMENT_MB = 20;
/** A booking price is shown in full, never rounded: 166.55 lakh → "₹1,66,55,000" */
export const exact = (lakh: number) => rupees(Math.round(lakh * 100_000));
/** 332000 → "₹3,32,000" */
export const rupees = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
