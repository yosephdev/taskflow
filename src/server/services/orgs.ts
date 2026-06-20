import "server-only";
import { prisma } from "@/lib/db";

// All orgs the user belongs to, with their role and a project count for the
// workspace switcher / dashboard.
export async function listOrgsForUser(userId: string) {
  const memberships = await prisma.membership.findMany({
    where: { userId },
    select: {
      role: true,
      org: {
        select: {
          id: true,
          name: true,
          slug: true,
          _count: { select: { projects: true, memberships: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return memberships.map((m) => ({
    id: m.org.id,
    name: m.org.name,
    slug: m.org.slug,
    role: m.role,
    projectCount: m.org._count.projects,
    memberCount: m.org._count.memberships,
  }));
}
