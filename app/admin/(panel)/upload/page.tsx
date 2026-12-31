import UploadForms from "@/components/admin/UploadForms";
import { Title } from "@/components/admin/ui";
import { PROJECTS } from "@/lib/data";
import { requireStaff } from "@/lib/server/staff";

export default async function Upload() {
  await requireStaff("admin");
  return (
    <>
      <Title sub="The same phone number on the same property stays one lead, and the first source keeps the credit">Upload leads</Title>
      <UploadForms projects={PROJECTS.map((p) => p.name)} />
    </>
  );
}
