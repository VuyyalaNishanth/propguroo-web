import { Title, card } from "@/components/admin/ui";
import { MemberForm, RemoveMember } from "@/components/builder/Forms";
import { listTeam, requireBuilder } from "@/lib/server/builders";

export default async function Team() {
  const b = await requireBuilder("owner");
  const team = await listTeam(b);
  return (
    <>
      <Title sub="Everyone here can see and answer your enquiries">Team</Title>
      <div className="grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
        <ul className="space-y-3">{team.map((u) => <li key={u.id} className={card}><p className="font-semibold">{u.name}</p><p className="text-sm text-charcoal/70 [overflow-wrap:anywhere]">{u.email}</p><p className="text-sm text-charcoal/70">{u.role === "owner" ? "Owner" : "Member"}</p>{u.id !== b.id && <RemoveMember id={u.id} name={u.name} />}</li>)}</ul>
        <MemberForm />
      </div>
    </>
  );
}
