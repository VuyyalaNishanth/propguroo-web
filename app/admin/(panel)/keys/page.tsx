import AppCard from "@/components/admin/AppKeys";
import { Title, td, th } from "@/components/admin/ui";
import { headers } from "next/headers";
import { adStatus, type AdStatus } from "@/lib/server/adLeads";
import { keyHistory, listApps } from "@/lib/server/apps";
import { serverMail } from "@/lib/server/leadMail";
import { requireStaff } from "@/lib/server/staff";
import { fmt } from "@/lib/server/time";

/** What the admin sees under Meta leads and Google leads. */
function leadLines(id: string, s: AdStatus | undefined, address: string) {
  return {
    address,
    lines: [
      ...(id === "google" ? ["Add ?property= and the property's web name to the address when a form is for one property."] : []),
      s?.last ? `${s.saved} leads added. Last one received ${fmt(s.last)}.` : "No leads yet.",
      ...(s?.lastTest ? [`Last test received ${fmt(s.lastTest)}. Tests are not added to the CRM.`] : []),
      ...(s?.problems ? [`${s.problems} could not be added. See the email to the help desk.`] : []),
    ],
    alert: s?.waiting ? `${s.waiting} waiting to be added. We keep trying.${s.reason ? ` Reason: ${s.reason}` : ""}` : undefined,
  };
}

export default async function Keys() {
  await requireStaff("admin");
  const [apps, history, mail, ads, h] = await Promise.all([listApps(), keyHistory(), serverMail(), adStatus(), headers()]);
  const site = `${h.get("x-forwarded-proto")?.split(",")[0] ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  return (
    <>
      <Title sub="Only admins can see this page. Passwords and keys are never shown again after you save them.">API keys</Title>
      <ul className="grid items-start gap-5 xl:grid-cols-2">
        {apps.map((a) => (
          <AppCard key={a.id} id={a.id} name={a.name} use={a.use} live={a.live} fields={a.fields} shown={a.saved?.shown ?? null} savedLine={a.saved ? `Saved by ${a.saved.by}, ${fmt(a.saved.at)}.` : ""} onServer={a.id === "email" && !!mail} leads={a.id === "meta" || a.id === "google" ? leadLines(a.id, ads[a.id], `${site}/api/leads/${a.id}`) : undefined} />
        ))}
      </ul>
      {!!history.length && (
        <>
          <h2 className="mb-3 mt-8 font-serif text-xl">Changes</h2>
          <div className="overflow-x-auto rounded-2xl bg-white">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-cement-light">{["Who", "When", "App", "Change"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>{history.map((h) => <tr key={h.id} className="border-b border-cement-light last:border-0"><td className={td}><b>{h.name}</b><span className="block text-xs text-charcoal/65">{h.email}</span></td><td className={`${td} whitespace-nowrap`}>{fmt(h.at)}</td><td className={td}>{h.app}</td><td className={td}>{h.action === "key removed" ? "Removed" : `Saved: ${h.data.changed?.join(", ")}`}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
