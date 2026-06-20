import "server-only";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { getCurrentUser } from "./auth";

export type Actor = { id: string; email: string; name: string };

// Every protected service entrypoint starts here.
export async function requireUser(): Promise<Actor> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

const RANK: Record<Role, number> = { MEMBER: 0, ADMIN: 1, OWNER: 2 };

// Assert the actor belongs to `orgId` with at least `minRole`. This is the one
// chokepoint that keeps tenants isolated — services call it before any read/write.
export async function requireMembership(
  userId: string,
  orgId: string,
  minRole: Role = "MEMBER",
): Promise<Role> {
  const membership = await prisma.membership.findUnique({
    where: { userId_orgId: { userId, orgId } },
    select: { role: true },
  });
  if (!membership) throw new ForbiddenError();
  if (RANK[membership.role] < RANK[minRole]) throw new ForbiddenError();
  return membership.role;
}
