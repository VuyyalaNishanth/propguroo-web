/**
 * Emails each saved enquiry to the help desk.
 *
 * Settings come from environment variables or from <data dir>/mail.env (KEY=VALUE lines), read on
 * every send so they can be added on the server without a rebuild:
 *   SMTP_HOST, SMTP_PORT (465), SMTP_USER, SMTP_PASS, LEADS_TO (defaults to the help desk address)
 * Never commit these values.
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { SITE, getProject } from "@/lib/data";
import type { Lead } from "./crm";
import { DATA_DIR } from "./pg";

const LABEL: Record<string, string> = {
  "site-visit": "Site visit",
  expert: "Talk to an expert",
  callback: "Call back",
  whatsapp: "WhatsApp",
  service: "Service",
  "commercial-notify": "Commercial, notify me",
  "city-notify": "New city, notify me",
  resale: "Resale",
  contact: "Contact",
  help: "Help desk",
};

async function settings() {
  const conf: Record<string, string | undefined> = {};
  try {
    for (const line of (await fs.readFile(path.join(DATA_DIR, "mail.env"), "utf8")).split(/\r?\n/)) {
      const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (m) conf[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
    }
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  const get = (k: string) => process.env[k] || conf[k];
  return { host: get("SMTP_HOST"), port: Number(get("SMTP_PORT") || 465), user: get("SMTP_USER"), pass: get("SMTP_PASS"), to: get("LEADS_TO") || SITE.email };
}

const ist = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export function leadText(l: Lead) {
  const utm = Object.entries(l.attribution.utm ?? {}).map(([k, v]) => `${k.replace("utm_", "")}: ${v}`).join(", ");
  const rows: [string, string | undefined][] = [
    ["Name", l.name],
    ["Phone", `+91 ${l.phone}`],
    ["Enquiry", LABEL[l.kind] ?? l.kind],
    ["Property", l.project && (getProject(l.project)?.name ?? l.project)],
    ["Unit", l.unit],
    ["Service", l.service],
    ["City", l.city],
    ["Preferred visit", l.when && `${ist(l.when)} IST`],
    ["Message", l.message],
    ["Page", l.sourcePage],
    ["Campaign", utm],
    ["Partner code", l.attribution.cp],
    ["Received", `${ist(l.createdAt)} IST`],
    ["Lead ID", l.id],
  ];
  return rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
}

export async function mailReady() {
  const s = await settings();
  return !!(s.host && s.user && s.pass);
}

export async function sendMail(m: { to?: string; subject: string; text: string }) {
  const s = await settings();
  if (!s.host || !s.user || !s.pass) throw new Error("SMTP is not set up");
  await nodemailer
    .createTransport({ host: s.host, port: s.port, secure: s.port === 465, requireTLS: s.port !== 465, auth: { user: s.user, pass: s.pass }, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 })
    .sendMail({ from: { name: "PropGuroo website", address: s.user }, to: m.to ?? s.to, subject: m.subject, text: m.text });
}

/** Tries three times. The enquiry is already saved, so a failure is logged and never reaches the buyer. */
export async function mailLead(l: Lead) {
  if (!(await mailReady().catch(() => false))) {
    console.warn("[lead] saved but not emailed: SMTP is not set up", l.id);
    return;
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await sendMail({ subject: `${l.repeat ? "Repeat enquiry" : "New enquiry"}: ${LABEL[l.kind] ?? l.kind}, ${l.name}`, text: leadText(l) });
      return;
    } catch (e) {
      console.error(`[lead] email attempt ${attempt} of 3 failed`, l.id, (e as Error).message);
      if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 5_000));
    }
  }
}
