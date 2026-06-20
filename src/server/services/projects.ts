import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requireMembership } from "@/server/authz";
import type { CreateProjectInput } from "@/lib/validations";

export async function listProjects(userId: string, orgId: string) {
  await requireMembership(userId, orgId);
  return prisma.project.findMany({
    where: { orgId },
    select: {
      id: true,
      name: true,
      key: true,
      createdAt: true,
      _count: { select: { tasks: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createProject(
  userId: string,
  orgId: string,
  input: CreateProjectInput,
) {
  // Creating a project requires at least ADMIN.
  await requireMembership(userId, orgId, "ADMIN");
  try {
    return await prisma.project.create({
      data: { orgId, name: input.name, key: input.key },
      select: { id: true, name: true, key: true, createdAt: true },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new ConflictError(`Project key "${input.key}" is already used in this workspace`);
    }
    throw e;
  }
}

// Loads a project AND verifies the actor can see it. Returns the orgId so callers
// (e.g. the task service) can chain further authz without a second lookup.
export async function getProjectForActor(userId: string, projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, name: true, key: true, orgId: true },
  });
  if (!project) throw new NotFoundError("Project not found");
  await requireMembership(userId, project.orgId);
  return project;
}
