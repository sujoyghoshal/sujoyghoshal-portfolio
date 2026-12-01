import Image from "next/image";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { EditDisclosure, TeamForm } from "@/components/dashboard/content-forms";
import { InlineAction } from "@/components/dashboard/action-form";
import { deleteTeamMember, saveTeamMember } from "@/app/actions/admin/content";

export default async function AdminTeam() {
  const team = await db.teamMember.findMany({ orderBy: { order: "asc" } });
  return (
    <>
      <PageHeader title="Team" description="Add your team members with their real details and photos." />
      <div className="space-y-3">
        {team.map((m) => (
          <EditDisclosure
            key={m.id}
            summary={
              <div className="flex flex-1 items-center gap-3">
                <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-bg-2">{m.photo && <Image src={m.photo} alt="" fill sizes="40px" className="object-cover" />}</span>
                <span>
                  <span className="font-medium">{m.name}</span>
                  <span className="block text-xs text-muted">{m.role}</span>
                </span>
                {!m.published && <Badge>Hidden</Badge>}
              </div>
            }
          >
            <TeamForm action={saveTeamMember.bind(null, m.id)} m={m} />
            <InlineAction action={deleteTeamMember.bind(null, m.id)} confirm={`Remove ${m.name} from the team?`} className="mt-4 block">
              <button className="text-xs text-red-500 hover:underline">Remove member</button>
            </InlineAction>
          </EditDisclosure>
        ))}
        <EditDisclosure summary={<span className="font-medium">+ Add a team member</span>} open={team.length < 2}>
          <TeamForm action={saveTeamMember.bind(null, null)} />
        </EditDisclosure>
      </div>
    </>
  );
}
