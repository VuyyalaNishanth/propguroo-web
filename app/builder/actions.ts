"use server";

/** Every action checks the login itself: an action can be called without opening its page. */

import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState, LoginState } from "@/app/admin/actions";
import { addMember, builderSignIn, builderSignOut, issueBuilderCode, removeMember, requireBuilder } from "@/lib/server/builders";
import { sendCode } from "@/lib/server/codes";
import { mailReady } from "@/lib/server/leadMail";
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
