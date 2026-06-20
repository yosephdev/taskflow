import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/authz";
import { getProjectForActor } from "@/server/services/projects";
import { listTasks } from "@/server/services/tasks";
import { AppError } from "@/lib/errors";
import { Board } from "./Board";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const user = await requireUser();

  try {
    const project = await getProjectForActor(user.id, projectId);
    const tasks = await listTasks(user.id, projectId);

    return (
      <div className="space-y-6">
        <div>
          <Link href="/dashboard" className="text-sm text-brand-600 hover:underline">
            ← Back to dashboard
          </Link>
          <div className="mt-2 flex items-center gap-2">
            <span className="rounded bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">
              {project.key}
            </span>
            <h1 className="text-2xl font-semibold">{project.name}</h1>
          </div>
        </div>
        <Board projectId={project.id} initialTasks={tasks} />
      </div>
    );
  } catch (e) {
    if (e instanceof AppError && e.status === 404) notFound();
    throw e;
  }
}
