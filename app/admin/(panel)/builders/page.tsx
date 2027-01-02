import { CloseCompany, CompanyForm, RulingForm } from "@/components/admin/BuilderForms";
import { AgreementFile } from "@/components/admin/BookingForms";
import { LeadLink, Title, card } from "@/components/admin/ui";
import { PROJECTS, knownProject } from "@/lib/data";
import { listCompanies } from "@/lib/server/builders";
import { listDisputes } from "@/lib/server/registrations";
import { requireStaff } from "@/lib/server/staff";
import { fmt, fmtDay, isoDay } from "@/lib/server/time";

export default async function Builders() {
  await requireStaff("admin");
  const [companies, disputes] = await Promise.all([listCompanies(), listDisputes()]);
  const active = companies.filter((c) => c.active);
  const today = isoDay(new Date());
  const projects = (id?: string) => PROJECTS.map((p) => ({ slug: p.slug, name: p.name, takenBy: active.find((c) => c.id !== id && c.projects.includes(p.slug))?.name ?? null }));
  return (
    <>
      <Title sub="Builders log in at /builder and see only their own properties and enquiries">Builders</Title>
      {!!disputes.length && (
        <section className="mb-8">
          <h2 className="mb-3 font-serif text-xl">Disputes to decide</h2>
          <ul className="grid items-start gap-5 xl:grid-cols-2">
            {disputes.map((d) => (
              <li key={d.no} className={card}>
                <p className="font-semibold"><LeadLink no={d.no}>{d.buyer}</LeadLink>, {d.project && knownProject(d.project)?.name}</p>
                <p className="text-sm text-charcoal/70">{d.company} says this was already their buyer. Raised {fmt(d.disputed_at)} by {d.disputed_by}.</p>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-limewash p-3"><dt className="text-charcoal/65">Our enquiry</dt><dd className="font-semibold">{fmt(d.enquired_at)}</dd></div>
                  <div className="rounded-xl bg-limewash p-3"><dt className="text-charcoal/65">Their proof is dated</dt><dd className="font-semibold">{fmtDay(d.proof_date)}</dd></div>
                </dl>
                <p className="mt-3 text-sm [overflow-wrap:anywhere]">“{d.proof_note}”</p>
                <a href={`/admin/proof/${d.no}`} className="mt-2 inline-block py-1 text-sm font-semibold underline">Download the proof</a>
                <RulingForm no={d.no} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[1.2fr_1fr]">
        <ul className="space-y-4">
          {companies.map((c) => (
            <li key={c.id} className={`${card} ${c.active ? "" : "opacity-65"}`}>
              <h2 className="font-serif text-xl">{c.name}</h2>
              <p className="text-sm text-charcoal/70">{c.active ? `Agreement signed ${fmtDay(c.agreement_date)}. ${c.waiting} ${c.waiting === 1 ? "enquiry" : "enquiries"} waiting for an answer.${c.commission_pct ? ` Commission ${c.commission_pct}%.` : ""}` : "Login closed"}</p>
              {c.active && (
                <>
                  <p className="mt-2 text-sm">{c.projects.map((s) => knownProject(s)?.name).join(", ") || "No properties yet"}</p>
                  <ul className="mt-2 text-sm text-charcoal/70">{c.users.map((u) => <li key={u.id} className="[overflow-wrap:anywhere]">{u.name}, {u.role}, {u.email}</li>)}</ul>
                  <AgreementFile id={c.id} has={c.has_file} />
                  <details className="mt-3"><summary className="cursor-pointer py-2 text-sm underline">Change terms or properties</summary><div className="mt-3"><CompanyForm key={JSON.stringify(c)} today={today} projects={projects(c.id)} company={{ id: c.id, name: c.name, agreement: c.agreement_date, hours: c.dispute_hours, days: c.credit_days, silence: c.silence_accepts, commission: c.commission_pct, projects: c.projects }} /></div></details>
                  <CloseCompany id={c.id} />
                </>
              )}
            </li>
          ))}
          {!companies.length && <li className={`${card} text-sm text-charcoal/70`}>No builders yet. Add the first one here.</li>}
        </ul>
        <section className={card}><h2 className="mb-4 font-serif text-xl">Add a builder</h2><CompanyForm key={companies.length} today={today} projects={projects()} /></section>
      </div>
    </>
  );
}
