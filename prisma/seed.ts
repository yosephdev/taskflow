import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Idempotent demo data: a workspace with one project and a few tasks.
// Login with demo@taskflow.dev / password123
async function main() {
  const passwordHash = await bcrypt.hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email: "demo@taskflow.dev" },
    update: {},
    create: { email: "demo@taskflow.dev", name: "Demo User", passwordHash },
  });

  const org = await prisma.organization.upsert({
    where: { slug: "demo-workspace" },
    update: {},
    create: { name: "Demo Workspace", slug: "demo-workspace" },
  });

  await prisma.membership.upsert({
    where: { userId_orgId: { userId: user.id, orgId: org.id } },
    update: {},
    create: { userId: user.id, orgId: org.id, role: "OWNER" },
  });

  const project = await prisma.project.upsert({
    where: { orgId_key: { orgId: org.id, key: "DEMO" } },
    update: {},
    create: { orgId: org.id, name: "Launch Plan", key: "DEMO" },
  });

  const count = await prisma.task.count({ where: { projectId: project.id } });
  if (count === 0) {
    await prisma.task.createMany({
      data: [
        { projectId: project.id, createdById: user.id, title: "Set up CI/CD", status: "DONE", priority: "HIGH", position: 1000 },
        { projectId: project.id, createdById: user.id, title: "Design landing page", status: "IN_PROGRESS", priority: "MEDIUM", position: 1000 },
        { projectId: project.id, createdById: user.id, title: "Write onboarding emails", status: "TODO", priority: "LOW", position: 1000 },
        { projectId: project.id, createdById: user.id, title: "Fix signup bug", status: "TODO", priority: "URGENT", position: 2000 },
      ],
    });
  }

  console.log("Seeded: demo@taskflow.dev / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
