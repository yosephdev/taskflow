import { requireUser } from "@/server/authz";
import { createTask, listTasks } from "@/server/services/tasks";
import { ok, toErrorResponse } from "@/server/http";
import { createTaskSchema } from "@/lib/validations";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const user = await requireUser();
    return ok(await listTasks(user.id, projectId));
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const user = await requireUser();
    const input = createTaskSchema.parse(await req.json());
    return ok(await createTask(user.id, projectId, input), 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
