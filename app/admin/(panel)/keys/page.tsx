import AppCard from "@/components/admin/AppKeys";
import { Title, td, th } from "@/components/admin/ui";
import { keyHistory, listApps } from "@/lib/server/apps";
import { serverMail } from "@/lib/server/leadMail";
import { requireStaff } from "@/lib/server/staff";
import { fmt } from "@/lib/server/time";

export default async function Keys() {
  await requireStaff("admin");
  const [apps, history, mail] = await Promise.all([listApps(), keyHistory(), serverMail()]);
  return (
    <>
      <Title sub="Only admins can see this page. Passwords and keys are never shown again after you save them.">API keys</Title>
      <ul className="grid items-start gap-5 xl:grid-cols-2">
        {apps.map((a) => (
          <AppCard key={a.id} id={a.id} name={a.name} use={a.use} live={a.live} fields={a.fields} shown={a.saved?.shown ?? null} savedLine={a.saved ? `Saved by ${a.saved.by}, ${fmt(a.saved.at)}.` : ""} onServer={a.id === "email" && !!mail} />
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
