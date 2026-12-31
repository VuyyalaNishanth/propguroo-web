import Link from "next/link";
import { LeadLink, Pill, Title, about, card, input, outline, td, th } from "@/components/admin/ui";
import { STAGES, leadCode } from "@/lib/crm";
import { listLeads } from "@/lib/server/crm";
import { requireStaff } from "@/lib/server/staff";
import { listStaff } from "@/lib/server/team";
import { fmt } from "@/lib/server/time";
import { assignAction } from "../../actions";

const SIZE = 50;

export default async function Leads({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireStaff();
  const raw = await searchParams;
  const f = Object.fromEntries(["q", "source", "stage", "bdm", "view"].flatMap((k) => (typeof raw[k] === "string" && raw[k] ? [[k, raw[k] as string]] : [])));
  const page = Math.min(10_000, Math.max(1, Math.trunc(Number(raw.page)) || 1));
  const { rows, total } = await listLeads(me, f, page, SIZE);
  const staff = me.role === "admin" ? (await listStaff()).filter((s) => s.active) : [];
  const url = (patch: Record<string, string>) => `/admin/leads?${new URLSearchParams({ ...f, ...patch })}`;
  const views = [["", "All"], ...(me.role === "admin" ? [["unassigned", "No BDM"]] : []), ["missed", "First call missed"], ["overdue", "Overdue"]];
  return (
    <>
      <Title sub={`${total} ${total === 1 ? "lead" : "leads"}, newest first`}>Leads</Title>
      <div className="mb-4 flex flex-wrap gap-2">
        {views.map(([v, label]) => (
          <Link key={v} prefetch={false} href={v ? `/admin/leads?view=${v}` : "/admin/leads"} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${(f.view ?? "") === v ? "border-navy bg-navy text-limewash" : "border-charcoal/20 bg-white"}`}>{label}</Link>
        ))}
      </div>
      <form className="mb-4 flex flex-wrap gap-2">
        {f.view && <input type="hidden" name="view" value={f.view} />}
        {f.bdm && <input type="hidden" name="bdm" value={f.bdm} />}
        <input name="q" defaultValue={f.q} aria-label="Search by name, phone number or lead ID" placeholder="Name, phone or lead ID" className={`${input} max-w-xs`} />
        <select name="stage" defaultValue={f.stage ?? ""} aria-label="Stage" className={`${input} !w-auto`}><option value="">Any stage</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
        <button className={outline}>Search</button>
      </form>
      {rows.length ? (
        <>
          <div className="hidden overflow-x-auto rounded-2xl bg-white md:block">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-cement-light">{["Buyer", "Lead ID", "Property", "Source", "Stage", "Received", "BDM"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.no} className="border-b border-cement-light last:border-0">
                    <td className={td}><LeadLink no={l.no}>{l.name}</LeadLink></td>
                    <td className={`${td} whitespace-nowrap`}>{leadCode(l.no)}</td>
                    <td className={td}>{about(l)}</td>
                    <td className={td}>{l.source}</td>
                    <td className={td}><Pill>{l.stage}</Pill></td>
                    <td className={`${td} whitespace-nowrap`}>{fmt(l.created_at)}</td>
                    <td className={td}>
                      {l.bdm ?? (me.role === "admin" ? (
                        <form action={assignAction} className="flex gap-2">
                          <input type="hidden" name="no" value={l.no} />
                          <select name="staff" required defaultValue="" aria-label={`Assign ${l.name} to`} className={`${input} !w-32`}><option value="" disabled>Choose</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                          <button className={outline}>Assign</button>
                        </form>
                      ) : "")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden">
            {rows.map((l) => (
              <li key={l.no}>
                <LeadLink no={l.no} className={`${card} block`}>
                  <span className="flex justify-between gap-3"><b>{l.name}</b><Pill>{l.stage}</Pill></span>
                  <span className="mt-1 block text-sm text-charcoal/70">{about(l)}</span>
                  <span className="mt-1 block text-xs text-charcoal/65">{leadCode(l.no)}, {l.source}, {l.bdm ?? "no BDM"}</span>
                </LeadLink>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-3">
            {page > 1 && <Link prefetch={false} className={outline} href={url({ page: String(page - 1) })}>Newer</Link>}
            {page * SIZE < total && <Link prefetch={false} className={outline} href={url({ page: String(page + 1) })}>Older</Link>}
          </div>
        </>
      ) : <p className={`${card} text-sm text-charcoal/70`}>{Object.keys(f).length ? "No leads match this." : me.role === "admin" ? "No leads yet. Website enquiries appear here as soon as they are sent." : "No leads are assigned to you yet."}</p>}
    </>
  );
}
