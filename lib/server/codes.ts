/** 6-digit login codes, shared by the staff panel, the builder portal and the buyer login. */

import crypto from "node:crypto";
import { db, keyedHash } from "./pg";
import { mailReady, sendMail } from "./leadMail";

/** `who` is an email, with a prefix for builders and buyers so the logins never mix. Null = asked too often. */
export async function makeCode(who: string): Promise<string | null> {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  // At most one code every 30 seconds and 8 an hour, decided inside one statement so parallel requests can't slip through.
  const [row] = await (await db()).query(
    `insert into login_codes (email, code_hash, expires_at) values ($1, $2, now() + interval '5 minutes')
     on conflict (email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, tries = 0, sent_at = now(),
       sent_count = case when login_codes.window_at < now() - interval '1 hour' then 1 else login_codes.sent_count + 1 end,
       window_at = case when login_codes.window_at < now() - interval '1 hour' then now() else login_codes.window_at end
     where login_codes.sent_at < now() - interval '30 seconds'
       and (login_codes.sent_count < 8 or login_codes.window_at < now() - interval '1 hour')
     returning email`,
    [who, await keyedHash(`${who}:${code}`)]
  );
  return row ? code : null;
}

/** True once per code, and only within 5 tries. */
export async function useCode(who: string, code: string): Promise<boolean> {
  const d = await db();
  // Counting the try and reading the code is one step, so 5 tries means 5.
  const [row] = await d.query<{ code_hash: string }>(
    "update login_codes set tries = tries + 1 where email = $1 and tries < 5 and expires_at > now() returning code_hash",
    [who]
  );
  const given = Buffer.from(await keyedHash(`${who}:${code}`));
  if (!row || !crypto.timingSafeEqual(Buffer.from(row.code_hash), given)) return false;
  // The code works once: only the request that expires it may start a session.
  const [used] = await d.query("update login_codes set expires_at = now() where email = $1 and code_hash = $2 and expires_at > now() returning email", [who, row.code_hash]);
  return !!used;
}

/** False when the email could not be sent. */
export async function sendCode(email: string, code: string, login: "staff" | "builder" | "buyer"): Promise<boolean> {
  let sent = true;
  if (await mailReady())
    await sendMail({ to: email, subject: "Your PropGuroo login code", text: `Your PropGuroo ${login === "buyer" ? "" : `${login} `}login code is ${code}.\nIt works for 5 minutes. Do not share it with anyone.` }).catch((e) => {
      sent = false;
      console.error(`[${login}] login email failed`, (e as Error).message);
    });
  else if (process.env.NODE_ENV !== "production") console.info(`[${login}] DEVELOPMENT login code: ${code}`);
  else sent = false;
  return sent;
}
