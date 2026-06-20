import "server-only";
import { prisma } from "@/lib/db";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { requireMembership } from "@/server/authz";
import { getProjectForActor } from "./projects";
import type { CreateTaskInput, UpdateTaskInput } from "@/lib/validations";

const taskSelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  position: true,
  assigneeId: true,
  assignee: { select: { id: true, name: true } },
  createdAt: true,
  updatedAt: true,
} as const;

export async function listTasks(userId: string, projectId: string) {
  await getProjectForActor(userId, projectId); // authz + existence
  return prisma.task.findMany({
    where: { projectId },
    select: taskSelect,
    orderBy: [{ status: "asc" }, { position: "asc" }],
  });
}

export async function createTask(
  userId: string,
  projectId: string,
  input: CreateTaskInput,
) {
  await getProjectForActor(userId, projectId);

  // New tasks land at the bottom of the TODO column.
  const last = await prisma.task.findFirst({
    where: { projectId, status: "TODO" },
    orderBy: { position: "desc" },
    select: { position: true },
  });
  const position = (last?.position ?? 0) + 1000;

  return prisma.task.create({
    data: {
      projectId,
      title: input.title,
      description: input.description,
      priority: input.priority,
      assigneeId: input.assigneeId,
      createdById: userId,
      position,
    },
    select: taskSelect,
  });
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { id: true, project: { select: { orgId: true } } },
  });
  if (!task) throw new NotFoundError("Task not found");
  await requireMembership(userId, task.project.orgId);

  return prisma.task.update({
    where: { id: taskId },
    data: input,
    select: taskSelect,
  });
}

export async function deleteTask(userId: string, taskId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { id: true, project: { select: { orgId: true } } },
  });
  if (!task) throw new NotFoundError("Task not found");
  // Deleting requires ADMIN+ in the owning org.
  const role = await requireMembership(userId, task.project.orgId);
  if (role === "MEMBER") throw new ForbiddenError("Only admins can delete tasks");

  await prisma.task.delete({ where: { id: taskId } });
  return { id: taskId };
}
