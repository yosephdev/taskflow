import { requireUser } from "@/server/authz";
import { deleteTask, updateTask } from "@/server/services/tasks";
import { ok, toErrorResponse } from "@/server/http";
import { updateTaskSchema } from "@/lib/validations";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await params;
    const user = await requireUser();
    const input = updateTaskSchema.parse(await req.json());
    return ok(await updateTask(user.id, taskId, input));
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await params;
    const user = await requireUser();
    return ok(await deleteTask(user.id, taskId));
  } catch (err) {
    return toErrorResponse(err);
  }
}
