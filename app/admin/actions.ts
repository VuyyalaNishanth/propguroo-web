"use server";

/** Every action checks the login itself: an action can be called without opening its page. */

import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SOURCES } from "@/lib/crm";
import { assignLead, importLeads, recordCall, setForecast, type UploadResult, type UploadRow } from "@/lib/server/crm";
import { APPS, removeApp, saveApp } from "@/lib/server/apps";
import { mailReady, sendWith, serverMail, toMail } from "@/lib/server/leadMail";
import { cleanEmail, issueCode, requireStaff, signIn, signOut } from "@/lib/server/staff";
import { readTable } from "@/lib/server/sheet";
import { closeCompany, saveCompany } from "@/lib/server/builders";
import { bookingOf, cancelBooking, confirmForBuilder, setCommission } from "@/lib/server/bookings";
import { correct, saveAmounts } from "@/lib/server/coins";
import { RULES } from "@/lib/coins";
import { approveReport, askAgain, draftReport, failReport, markSent, reopenReport, saveReport } from "@/lib/server/growth";
import { connectMeta, retrySoon } from "@/lib/server/adLeads";
import { testKey } from "@/lib/server/reportDraft";
import { sendCode } from "@/lib/server/codes";
import { tooMany } from "@/lib/server/limit";
import { enquiryMail, mailBuilder, ruleDispute, shareLead } from "@/lib/server/registrations";
import { addStaff, closeStaff } from "@/lib/server/team";
import { movePhoto, removePhoto, setLink } from "@/lib/server/media";
import { approveListing, putBack, returnListing, setCheck, takeDown } from "@/lib/server/listings";
import { setTarget } from "@/lib/server/reports";
import { fromIst } from "@/lib/server/time";

const text = (f: FormData, k: string, max = 1000) => {
  const v = f.get(k);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
};

/** A price typed in lakh, or null when empty or not sensible. */
const lakh = (f: FormData, k: string) => {
  const n = Number(text(f, k, 12).replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 && n <= 100_000 ? Math.round(n * 100) / 100 : null;
};

/* ---------- Login ---------- */

export interface LoginState {
  step: "email" | "code";
  email: string;
  error?: string;
}

export async function loginAction(_: LoginState, f: FormData): Promise<LoginState> {
  const email = cleanEmail(f.get("email"));
  const step = f.get("step") === "code" ? "code" : "email";
  if (await tooMany()) return { step, email, error: "Too many tries. Please wait 10 minutes." };
  if (step === "code") {
    if (!(await signIn(email, text(f, "code", 6)))) return { step, email, error: "That code is wrong or has expired." };
    redirect("/admin");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { step, email, error: "Please enter your work email." };
  const dev = process.env.NODE_ENV !== "production";
  if (!dev && !(await mailReady())) return { step, email, error: "Login emails are not set up on this server yet." };
  const code = await issueCode(email);
  // Sent after the reply, so the response time does not reveal whether the address is staff.
  if (code) after(() => sendCode(email, code, "staff"));
  return { step: "code", email };
}

export async function logoutAction() {
  await signOut();
  redirect("/admin/login");
}

/* ---------- Leads ---------- */

export async function callAction(_: { error?: string; saved?: boolean }, f: FormData): Promise<{ error?: string; saved?: boolean }> {
  const me = await requireStaff();
  const no = Number(f.get("no"));
  if (!Number.isSafeInteger(no)) return { error: "Unknown lead." };
  const date = text(f, "date", 10);
  const time = text(f, "time", 5);
  const next = date || time ? fromIst(date, time) : null;
  if ((date || time) && !next) return { error: "Pick both a date and a time." };
  const error = await recordCall(me, no, { result: text(f, "result", 20), stage: text(f, "stage", 20), note: text(f, "note"), lostReason: text(f, "lostReason", 200), next,
    booking: { unit: text(f, "unit", 80), home: text(f, "home", 120), price: lakh(f, "deal"), date: text(f, "booked", 10) } });
  if (error) return { error };
  if (f.get("stage") === "Booked")
    after(async () => {
      const k = await bookingOf(no);
      if (k?.state === "waiting" && k.company_id) await mailBuilder(k.company_id, `Booking to confirm: PG-${no}`, `PropGuroo recorded a booking for lead PG-${no}. Please check the home, price and date, and confirm it under Visits and bookings.`);
    });
  revalidatePath("/admin", "layout");
  return { saved: true };
}

export async function assignAction(f: FormData) {
  const me = await requireStaff("admin");
  const no = Number(f.get("no"));
  if (Number.isSafeInteger(no)) await assignLead(me, no, text(f, "staff", 36));
  revalidatePath("/admin", "layout");
}

export async function forecastAction(_: { error?: string; saved?: boolean }, f: FormData): Promise<{ error?: string; saved?: boolean }> {
  const me = await requireStaff();
  const no = Number(f.get("no"));
  if (!Number.isSafeInteger(no)) return { error: "Unknown lead." };
  const error = await setForecast(me, no, { forecast: text(f, "forecast", 10), month: text(f, "month", 7), deal: lakh(f, "deal") });
  if (error) return { error };
  revalidatePath("/admin", "layout");
  return { saved: true };
}

export async function targetAction(_: { error?: string; saved?: boolean }, f: FormData): Promise<{ error?: string; saved?: boolean }> {
  const me = await requireStaff("admin");
  const error = await setTarget(me, { staff: text(f, "staff", 36), month: text(f, "month", 7), bookings: Number(text(f, "bookings", 5) || NaN), value: lakh(f, "value") });
  if (error) return { error };
  revalidatePath("/admin", "layout");
  return { saved: true };
}

/* ---------- Upload ---------- */

export interface UploadState {
  error?: string;
  result?: UploadResult;
}
const CONSENT = "Staff confirmed the buyer agreed to be contacted";

export async function addLeadAction(_: UploadState, f: FormData): Promise<UploadState> {
  const me = await requireStaff("admin");
  const source = text(f, "source", 40);
  if (!(SOURCES as readonly string[]).includes(source)) return { error: "Choose where the lead came from." };
  if (f.get("consent") !== "yes") return { error: "Confirm that the buyer agreed to be contacted." };
  const data: UploadRow = { name: text(f, "name", 81), phone: text(f, "phone", 20), project: text(f, "project", 100), source, consent: "yes", note: text(f, "note") };
  const result = await importLeads(me, [{ row: 1, data }], CONSENT);
  revalidatePath("/admin", "layout");
  return result.problems.length ? { error: `${result.problems[0].reason}.` } : { result };
}

const MAX_ROWS = 2000;
export async function uploadAction(_: UploadState, f: FormData): Promise<UploadState> {
  const me = await requireStaff("admin");
  const file = f.get("file");
  const table = await readTable(file);
  if (!(file instanceof File) || "error" in table) return { error: "error" in table ? table.error : "Choose an Excel or CSV file." };
  const head = (table[0] ?? []).map((h) => h.toLowerCase().trim());
  const col = (...names: string[]) => head.findIndex((h) => names.includes(h));
  const at = { name: col("name", "buyer", "full name"), phone: col("phone", "mobile", "phone number", "mobile number"), project: col("project", "property"), source: col("source"), consent: col("consent"), note: col("note", "notes", "message") };
  if (at.name < 0 || at.phone < 0 || at.consent < 0) return { error: "The first row needs the headings name, phone and consent." };
  const rows = table
    .map((r, i) => ({ row: i + 1, data: Object.fromEntries(Object.entries(at).map(([k, c]) => [k, c < 0 ? "" : (r[c] ?? "").trim()])) as unknown as UploadRow }))
    .slice(1)
    .filter((r) => Object.values(r.data).some(Boolean));
  if (!rows.length) return { error: "The file has headings but no leads." };
  if (rows.length > MAX_ROWS) return { error: `The file has ${rows.length} leads. The limit is ${MAX_ROWS} at a time.` };
  const result = await importLeads(me, rows, `Consent column in ${file.name.slice(0, 100)}`);
  revalidatePath("/admin", "layout");
  return { result };
}

/* ---------- Team ---------- */

export async function addStaffAction(_: { error?: string; saved?: boolean }, f: FormData) {
  const me = await requireStaff("admin");
  const error = await addStaff(me, { name: text(f, "name", 80), email: cleanEmail(f.get("email")), role: text(f, "role", 10), areas: f.getAll("areas").map(String) });
  revalidatePath("/admin/team");
  return error ? { error } : { saved: true };
}

export async function closeStaffAction(_: { error?: string }, f: FormData) {
  const me = await requireStaff("admin");
  const error = await closeStaff(me, text(f, "id", 36), text(f, "to", 36));
  revalidatePath("/admin", "layout");
  return error ? { error } : {};
}

/* ---------- Property photos and links ---------- */

export async function photoAction(slug: string, id: string, to: string): Promise<{ error?: string }> {
  const me = await requireStaff("admin");
  if (![slug, id, to].every((x) => typeof x === "string") || !/^[0-9a-f-]{36}$/.test(id)) return { error: "Unknown photo." };
  const error = to === "remove" ? await removePhoto(me, slug, id) : await movePhoto(me, slug, id, to);
  revalidatePath("/admin/properties", "layout");
  return error ? { error } : {};
}

export async function linkAction(_: { error?: string }, f: FormData): Promise<{ error?: string }> {
  const me = await requireStaff("admin");
  const error = await setLink(me, text(f, "slug", 100), text(f, "kind", 10), f.get("remove") === "yes" ? "" : text(f, "link", 500));
  if (error) return { error };
  revalidatePath("/admin/properties", "layout");
  return {};
}

/* ---------- API keys ---------- */

export interface KeyState {
  error?: string;
  done?: string;
}

export async function saveKeyAction(_: KeyState, f: FormData): Promise<KeyState> {
  const me = await requireStaff("admin");
  const id = text(f, "app", 20);
  const given = Object.fromEntries((APPS.find((a) => a.id === id)?.fields ?? []).map((x) => [x.key, text(f, x.key, 2001)]));
  // Staff log in with emailed codes, so settings that cannot send must never be saved.
  const test = async (v: Record<string, string>) => {
    try {
      await sendWith(toMail(v)!, { to: me.email, subject: "PropGuroo email is working", text: "This is the test email from the API keys page. Login codes and new enquiries will be sent from this address." });
      return null;
    } catch (e) {
      const code = (e as { code?: string }).code;
      console.error("[mail] test failed", code);
      if (code === "EAUTH") return "The mail server refused this login name and password. Nothing was saved.";
      if (code === "EENVELOPE" || code === "EMESSAGE") return "The mail server refused the sender address. Nothing was saved.";
      return "Could not send through this mail server. Check the server name and port. Nothing was saved.";
    }
  };
  const error = await saveApp(me, id, given, id === "email" ? test : id === "claude" ? (v) => testKey(v.key) : id === "meta" ? connectMeta : undefined);
  if (error) return { error };
  await retrySoon(id);
  revalidatePath("/admin/keys");
  return { done: id === "email" ? `Saved. A test email was sent to ${me.email}.` : "Saved." };
}

export async function removeKeyAction(_: KeyState, f: FormData): Promise<KeyState> {
  const me = await requireStaff("admin");
  const id = text(f, "app", 20);
  if (id === "email" && process.env.NODE_ENV === "production" && !(await serverMail())) return { error: "Staff need this email to log in. Use Change to replace it." };
  const error = await removeApp(me, id);
  if (error) return { error };
  revalidatePath("/admin/keys");
  return { done: "Removed." };
}

/* ---------- Builders ---------- */

export interface FormState {
  error?: string;
  saved?: boolean;
}

export async function companyAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const error = await saveCompany(me, {
    id: text(f, "id", 36), name: text(f, "name", 120), agreement: text(f, "agreement", 10), hours: Number(text(f, "hours", 5)), days: Number(text(f, "days", 5)), silence: f.get("silence") === "yes", commission: text(f, "commission", 6) ? Number(text(f, "commission", 6)) : null,
    projects: f.getAll("projects").map(String), ownerName: text(f, "ownerName", 80), ownerEmail: cleanEmail(f.get("ownerEmail")),
  });
  if (error) return { error };
  revalidatePath("/admin", "layout");
  return { saved: true };
}

export async function bookingAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const no = Number(f.get("no"));
  if (!Number.isSafeInteger(no)) return { error: "Unknown booking." };
  const why = text(f, "why", 300);
  if (f.get("step") === "cancel") {
    const r = await cancelBooking(me, no, why);
    if ("error" in r) return r;
    const company = r.company;
    if (company) after(() => mailBuilder(company, `Booking cancelled: PG-${no}`, `The booking for lead PG-${no} was cancelled.`));
  } else {
    const error = await confirmForBuilder(me, no, Number(f.get("rev")), why);
    if (error) return { error };
  }
  revalidatePath("/admin", "layout");
  return { saved: true };
}

export async function commissionAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const no = Number(f.get("no"));
  if (!Number.isSafeInteger(no)) return { error: "Unknown booking." };
  const error = await setCommission(me, no, text(f, "step", 20), { amount: Number(text(f, "amount", 15).replace(/[,₹\s]/g, "") || NaN), date: text(f, "date", 10) });
  if (error) return { error };
  revalidatePath("/admin/bookings");
  return { saved: true };
}

export async function closeCompanyAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const error = await closeCompany(me, text(f, "id", 36));
  revalidatePath("/admin", "layout");
  return error ? { error } : { saved: true };
}

export async function shareAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff();
  const no = Number(f.get("no"));
  if (!Number.isSafeInteger(no)) return { error: "Unknown lead." };
  const r = await shareLead(me, no, f.get("agreed") === "yes");
  if ("error" in r) return r;
  after(() => enquiryMail(r.company, no));
  revalidatePath("/admin", "layout");
  return { saved: true };
}

export async function rulingAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const no = Number(f.get("no"));
  if (!Number.isSafeInteger(no)) return { error: "Unknown dispute." };
  const winner = text(f, "winner", 10);
  const reason = text(f, "reason", 500);
  const r = await ruleDispute(me, no, winner, reason);
  if ("error" in r) return r;
  after(() => mailBuilder(r.company, `Decision on enquiry PG-${no}`, `${winner === "builder" ? "We agree this was already your buyer. The enquiry is closed." : "PropGuroo's record is earlier, so the enquiry stands and the number is open."}\nReason: ${reason}`));
  revalidatePath("/admin", "layout");
  return { saved: true };
}

/* ---------- Builder coins ---------- */

const whole = (f: FormData, k: string) => (/^\d{1,7}$/.test(text(f, k, 8)) ? Number(text(f, k, 8)) : NaN);

export async function coinAmountsAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const error = await saveAmounts(me, Object.fromEntries(Object.keys(RULES).map((k) => [k, whole(f, k)])));
  if (error) return { error };
  revalidatePath("/admin", "layout");
  return { saved: true };
}

export async function coinCorrectionAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const way = f.get("do");
  if (way !== "add" && way !== "take") return { error: "Choose add or take away." };
  const n = whole(f, "amount");
  const error = await correct(me, { id: text(f, "id", 36), company: text(f, "company", 36), amount: way === "take" ? -n : n, reason: text(f, "reason", 200) });
  if (error) return { error };
  revalidatePath("/admin", "layout");
  return { saved: true };
}

/* ---------- Property reports ---------- */

export async function saveReportAction(id: string, rev: number, content: unknown): Promise<{ error: string } | { rev: number }> {
  const me = await requireStaff("admin");
  if (typeof id !== "string" || !Number.isSafeInteger(rev)) return { error: "Unknown report." };
  const r = await saveReport(me, id, rev, content);
  if (!("error" in r)) revalidatePath("/admin/property-reports", "layout");
  return r;
}

export async function approveReportAction(id: string, rev: number, checked: boolean): Promise<{ error?: string }> {
  const me = await requireStaff("admin");
  if (typeof id !== "string" || !Number.isSafeInteger(rev)) return { error: "Unknown report." };
  const r = await approveReport(me, id, rev, checked === true);
  if ("error" in r) return { error: r.error };
  after(() => mailBuilder(r.company, `Your property report for ${r.name} is ready`, `The PropGuroo team checked the growth report for ${r.name}. You can download the PDF in the builder portal, under Reports.`));
  revalidatePath("/admin", "layout");
  return {};
}

/** do: again = ask Claude for a new draft, reopen = correct after approval, sent = sent on WhatsApp, fail = cannot be made */
export async function reportStepAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const id = text(f, "id", 36);
  const step = f.get("do");
  let error: string | null = "Unknown step.";
  if (step === "again") {
    error = await askAgain(me, id);
    if (!error) after(() => draftReport(id));
  } else if (step === "reopen") error = await reopenReport(me, id);
  else if (step === "sent") error = await markSent(me, id);
  else if (step === "fail") {
    const reason = text(f, "reason", 300);
    const r = await failReport(me, id, reason);
    error = "error" in r ? r.error : null;
    if (!("error" in r)) after(() => mailBuilder(r.company, `We could not make the report for ${r.name}`, `The property report for ${r.name} could not be made, so your coins are back in your balance.\nReason: ${reason}`));
  }
  revalidatePath("/admin", "layout");
  return error ? { error } : { saved: true };
}

/* ---------- Property reviews ---------- */

/** The checklist is for BDMs too. Only admin decides. */
export async function checkAction(slug: string, rev: number, key: string, on: boolean): Promise<{ error?: string }> {
  const me = await requireStaff();
  if (typeof slug !== "string" || typeof key !== "string" || !Number.isSafeInteger(rev)) return { error: "Unknown property." };
  const error = await setCheck(me, slug, rev, key, on === true);
  revalidatePath("/admin/reviews", "layout");
  return error ? { error } : {};
}

export async function approveAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const r = await approveListing(me, text(f, "slug", 80), Number(f.get("rev")));
  if ("error" in r) return { error: r.error };
  after(() => mailBuilder(r.company, `${r.name} is approved`, `${r.name} is now live on PropGuroo with the version you sent.`));
  revalidatePath("/", "layout");
  redirect("/admin/reviews");
}

export async function returnAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const notes = Object.fromEntries([...f.entries()].filter(([k, v]) => k.startsWith("note.") && typeof v === "string").map(([k, v]) => [k.slice(5), v as string]));
  const r = await returnListing(me, text(f, "slug", 80), Number(f.get("rev")), notes);
  if ("error" in r) return { error: r.error };
  after(() => mailBuilder(r.company, `Please fix ${r.name}`, `We checked ${r.name}. ${Object.keys(r.notes).length} field${Object.keys(r.notes).length > 1 ? "s need" : " needs"} a correction before it can go live. The reasons are beside the fields in the builder portal.`));
  revalidatePath("/admin", "layout");
  redirect("/admin/reviews");
}

export async function onSiteAction(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireStaff("admin");
  const slug = text(f, "slug", 80);
  const down = f.get("do") === "down";
  const reason = text(f, "reason", 300);
  const r = down ? await takeDown(me, slug, reason) : await putBack(me, slug);
  if ("error" in r) return { error: r.error };
  if (r.company) after(() => mailBuilder(r.company, down ? `${r.name} was taken off the website` : `${r.name} is back on the website`, down ? `PropGuroo took ${r.name} off the website.\nReason: ${reason}` : `${r.name} is on the PropGuroo website again.`));
  revalidatePath("/", "layout");
  return { saved: true };
}
