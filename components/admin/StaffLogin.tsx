"use client";

import { useActionState } from "react";
import type { LoginState } from "@/app/admin/actions";
import { input, primary } from "./ui";

interface Props {
  title: string;
  /** "staff" or "builder" */
  kind: string;
  home: string;
  action: (s: LoginState, f: FormData) => Promise<LoginState>;
}

export default function CodeLogin({ title, kind, home, action }: Props) {
  const [s, act, busy] = useActionState<LoginState, FormData>(action, { step: "email", email: "" });
  const code = s.step === "code";
  return (
    <>
      <h1 className="mt-8 font-serif text-3xl">{title}</h1>
      <p className="mb-6 mt-2 text-sm text-charcoal/70">{code ? `If ${s.email} is a ${kind} account, a code is on its way. It works for 5 minutes.` : "We send a 6-digit code to your work email."}</p>
      <form action={act} key={s.step} className="space-y-4">
        <input type="hidden" name="step" value={s.step} />
        {code ? (
          <>
            <input type="hidden" name="email" value={s.email} />
            <label className="block text-sm font-medium">Code<input name="code" required autoFocus inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" className={`${input} mt-1 text-lg tracking-[0.4em]`} /></label>
          </>
        ) : (
          <label className="block text-sm font-medium">Work email<input name="email" type="email" required autoFocus autoComplete="email" defaultValue={s.email} className={`${input} mt-1`} /></label>
        )}
        {s.error && <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p>}
        <button disabled={busy} className={`${primary} w-full`}>{busy ? "Please wait…" : code ? "Log in" : "Send code"}</button>
      </form>
      {code && <a href={home} className="mt-4 inline-block py-2 text-sm underline">Use another email or get a new code</a>}
    </>
  );
}
