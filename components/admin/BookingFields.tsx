"use client";

import { useState } from "react";
import { input } from "./ui";

export interface BookingStart {
  units: { slug: string; label: string }[];
  unit: string;
  home: string;
  /** in lakh, as typed */
  price: string;
  date: string;
}
/** The home, price and day of a booking. Used by the BDM's call form and the builder's form. */
export default function BookingFields({ start, today, property }: { start: BookingStart; today: string; property: boolean }) {
  const [f, setF] = useState({ unit: start.unit, home: start.home, deal: start.price, booked: start.date });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {!!start.units.length && <label className="text-sm font-medium">Home type<select name="unit" required value={f.unit} onChange={set("unit")} className={`${input} mt-1`}><option value="" disabled>Choose</option>{start.units.map((u) => <option key={u.slug} value={u.slug}>{u.label}</option>)}</select></label>}
      <label className="text-sm font-medium">{property ? "Flat or plot number" : "What was booked"}<input name="home" required maxLength={property ? 30 : 120} value={f.home} onChange={set("home")} placeholder={property ? "B-1204" : "Project and flat number"} className={`${input} mt-1`} /></label>
      <label className="text-sm font-medium">Booking price, in lakh<input name="deal" required inputMode="decimal" value={f.deal} onChange={set("deal")} placeholder="166 means ₹1.66 Cr" className={`${input} mt-1`} /></label>
      <label className="text-sm font-medium">Booked on<input type="date" name="booked" required max={today} value={f.booked} onChange={set("booked")} className={`${input} mt-1`} /></label>
    </div>
  );
}
