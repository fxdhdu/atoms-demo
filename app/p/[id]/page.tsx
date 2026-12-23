import { notFound } from "next/navigation";
import { Workspace } from "@/components/workspace/Workspace";
import { getProjectRow } from "@/lib/db/queries";
import { isValidId } from "@/lib/util";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidId(id)) notFound();
  const project = await getProjectRow(id);
  if (!project) notFound();
  return <Workspace projectId={id} />;
}
