import Link from "next/link";
import { requireUser } from "@/server/authz";
import { listOrgsForUser } from "@/server/services/orgs";
import { listProjects } from "@/server/services/projects";
import { NewProject } from "./NewProject";

export default async function DashboardPage() {
  const user = await requireUser();
  const orgs = await listOrgsForUser(user.id);
  // MVP: operate within the user's primary (first) workspace.
  const org = orgs[0];
  const projects = org ? await listProjects(user.id, org.id) : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{org?.name ?? "Your workspace"}</h1>
          <p className="text-sm text-slate-600">
            {org?.role} · {projects.length} project{projects.length === 1 ? "" : "s"}
          </p>
        </div>
        {org && <NewProject orgId={org.id} />}
      </div>

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No projects yet. Create your first one to get started.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <li key={p.id}>
              <Link
                href={`/projects/${p.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">
                    {p.key}
                  </span>
                  <h2 className="font-medium">{p.name}</h2>
                </div>
                <p className="mt-2 text-sm text-slate-500">{p._count.tasks} tasks</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
