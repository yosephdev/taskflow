import { requireUser } from "@/server/authz";
import { createProject, listProjects } from "@/server/services/projects";
import { ok, toErrorResponse } from "@/server/http";
import { createProjectSchema } from "@/lib/validations";

export async function GET(_req: Request, { params }: { params: Promise<{ orgId: string }> }) {
  try {
    const { orgId } = await params;
    const user = await requireUser();
    return ok(await listProjects(user.id, orgId));
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ orgId: string }> }) {
  try {
    const { orgId } = await params;
    const user = await requireUser();
    const input = createProjectSchema.parse(await req.json());
    return ok(await createProject(user.id, orgId, input), 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
