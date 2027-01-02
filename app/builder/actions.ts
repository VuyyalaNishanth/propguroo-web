"use server";

/** Every action checks the login itself: an action can be called without opening its page. */

import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState, LoginState } from "@/app/admin/actions";
import { draftReport, orderReport } from "@/lib/server/growth";
import { cleanPhone } from "@/lib/server/crm";
import { PAPERS, reportCode } from "@/lib/report";
import { addMember, builderSignIn, builderSignOut, issueBuilderCode, removeMember, requireBuilder } from "@/lib/server/builders";
import { bookByBuilder, confirmBooking, questionBooking } from "@/lib/server/bookings";
import { sendCode } from "@/lib/server/codes";
import { mailReady, sendMail } from "@/lib/server/leadMail";
import { createListing, discardDraft, saveDraft, setUnitsLeft, submitListing } from "@/lib/server/listings";
import { readUnits } from "@/lib/server/unitSheet";
import type { DraftUnit } from "@/lib/listing";
import { tooMany } from "@/lib/server/limit";
import { acceptEnquiry, confirmVisit, suggestVisit } from "@/lib/server/registrations";
import { cleanEmail } from "@/lib/server/staff";
import { fromIst } from "@/lib/server/time";

const text = (f: FormData, k: string, max = 200) => {
  const v = f.get(k);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
};

export async function builderLoginAction(_: LoginState, f: FormData): Promise<LoginState> {
  const email = cleanEmail(f.get("email"));
  const step = f.get("step") === "code" ? "code" : "email";
  if (await tooMany()) return { step, email, error: "Too many tries. Please wait 10 minutes." };
  if (step === "code") {
    if (!(await builderSignIn(email, text(f, "code", 6)))) return { step, email, error: "That code is wrong or has expired." };
    redirect("/builder");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { step, email, error: "Please enter your work email." };
  if (process.env.NODE_ENV === "production" && !(await mailReady())) return { step, email, error: "Login emails are not set up on this server yet." };
  const code = await issueBuilderCode(email);
  // Sent after the reply, so the response time does not reveal whether the address has an account.
  if (code) after(() => sendCode(email, code, "builder"));
  return { step: "code", email };
}

export async function builderLogoutAction() {
  await builderSignOut();
  redirect("/builder/login");
}

export async function acceptAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder();
  const no = Number(f.get("no"));
  if (!Number.isSafeInteger(no)) return { error: "Unknown enquiry." };
  const error = await acceptEnquiry(b, no);
  revalidatePath("/builder", "layout");
  return error ? { error } : { saved: true };
}

export async function visitAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder();
  const no = Number(f.get("no"));
  const at = new Date(text(f, "at", 40));
  if (!Number.isSafeInteger(no) || Number.isNaN(+at)) return { error: "Unknown visit." };
  const error = f.get("do") === "suggest" ? await suggestVisit(b, no, fromIst(text(f, "date", 10), text(f, "time", 5))) : await confirmVisit(b, no, at);
  if (error) return { error };
  revalidatePath("/builder", "layout");
  return { saved: true };
}

const tellTeam = (subject: string, body: string) =>
  after(async () => {
    if (await mailReady()) await sendMail({ subject, text: body }).catch((e) => console.error("[builder] booking email failed", (e as Error).message));
  });

export async function answerBookingAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder();
  const [no, rev] = [Number(f.get("no")), Number(f.get("rev"))];
  if (!Number.isSafeInteger(no) || !Number.isSafeInteger(rev)) return { error: "Unknown booking." };
  const wrong = f.get("do") === "question";
  const error = wrong ? await questionBooking(b, no, rev, text(f, "note", 500)) : await confirmBooking(b, no, rev);
  if (error) return { error };
  tellTeam(wrong ? `Booking to correct: PG-${no}` : `Booking confirmed: PG-${no}`, `${b.company} ${wrong ? "says the booking is not right" : "confirmed the booking"}. See Bookings in the admin panel.`);
  revalidatePath("/builder", "layout");
  return { saved: true };
}

export async function recordBookingAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder();
  const no = Number(f.get("no"));
  if (!Number.isSafeInteger(no)) return { error: "Unknown enquiry." };
  const price = Number(text(f, "deal", 12).replace(/,/g, ""));
  const error = await bookByBuilder(b, no, { unit: text(f, "unit", 80), home: text(f, "home", 30), price: price > 0 && price <= 100_000 ? Math.round(price * 100) / 100 : null, date: text(f, "booked", 10) });
  if (error) return { error };
  tellTeam(`Booking recorded: PG-${no}`, `${b.company} recorded a booking. See Bookings in the admin panel.`);
  revalidatePath("/builder", "layout");
  return { saved: true };
}

export async function addMemberAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder("owner");
  const error = await addMember(b, { name: text(f, "name", 80), email: cleanEmail(f.get("email")), role: text(f, "role", 10) });
  if (error) return { error };
  revalidatePath("/builder/team");
  return { saved: true };
}

export async function removeMemberAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder("owner");
  const error = await removeMember(b, text(f, "id", 36));
  revalidatePath("/builder/team");
  return error ? { error } : {};
}

/* ---------- Properties ---------- */

const SLUG = /^[a-z0-9-]{1,80}$/;

export async function createAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder();
  const r = await createListing(b, text(f, "name", 80));
  if ("error" in r) return { error: r.error };
  revalidatePath("/builder", "layout");
  redirect(`/builder/properties/${r.slug}`);
}

/** Called while someone types, so it does not refresh the page. */
export async function saveDraftAction(slug: string, rev: number, draft: unknown): Promise<{ error: string } | { rev: number }> {
  const b = await requireBuilder();
  if (typeof slug !== "string" || !SLUG.test(slug) || !Number.isSafeInteger(rev)) return { error: "This property was not found." };
  return saveDraft(b, slug, rev, draft);
}

export async function submitAction(slug: string, rev: number): Promise<{ error?: string; problems?: Record<string, string> }> {
  const b = await requireBuilder();
  if (typeof slug !== "string" || !SLUG.test(slug) || !Number.isSafeInteger(rev)) return { error: "This property was not found." };
  const r = await submitListing(b, slug, rev);
  if ("error" in r) return r;
  after(async () => {
    if (await mailReady()) await sendMail({ subject: `Property to review: ${r.name}`, text: `${b.company} sent ${r.name} for review. Please check it in the staff panel, under Reviews.` }).catch((e) => console.error("[builder] review email failed", (e as Error).message));
  });
  revalidatePath("/builder", "layout");
  return {};
}

export async function discardAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder();
  const error = await discardDraft(b, text(f, "slug", 80));
  if (error) return { error };
  revalidatePath("/builder", "layout");
  redirect("/builder/properties");
}

export async function unitsLeftAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder();
  const n = text(f, "left", 7);
  const error = await setUnitsLeft(b, text(f, "slug", 80), text(f, "unit", 80), /^\d+$/.test(n) ? Number(n) : NaN);
  if (error) return { error };
  revalidatePath("/builder", "layout");
  return { saved: true };
}

export async function reportAction(_: FormState, f: FormData): Promise<FormState> {
  const b = await requireBuilder();
  const id = text(f, "id", 36);
  const papers = Object.fromEntries(PAPERS.map(({ kind }) => [kind, text(f, `paper.${kind}`, 36)]));
  const r = await orderReport(b, { id, slug: text(f, "slug", 80), phone: cleanPhone(text(f, "phone", 20)), papers });
  if ("error" in r) return { error: r.error };
  if (r.fresh)
    after(async () => {
      await draftReport(id);
      if (await mailReady()) await sendMail({ subject: `Property report to check: ${r.name}`, text: `${b.company} ordered a property report for ${r.name} (${reportCode(r.no)}). Please check it in the staff panel, under Property reports.` }).catch((e) => console.error("[report] email failed", (e as Error).message));
    });
  revalidatePath("/builder", "layout");
  return { saved: true };
}

/** Reads the sheet only. The units are saved with the rest of the form. */
export async function unitSheetAction(f: FormData): Promise<{ error: string } | { units: DraftUnit[]; problems: string[] }> {
  await requireBuilder();
  return readUnits(f.get("file"));
}
