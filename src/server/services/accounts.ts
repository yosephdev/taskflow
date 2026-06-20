import "server-only";
import { prisma } from "@/lib/db";
import { ConflictError, UnauthorizedError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import type { LoginInput, SignupInput } from "@/lib/validations";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
}

// Signup provisions a user + their first workspace + owner membership in one
// transaction, so we never end up with a user who has no org.
export async function signup(input: SignupInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new ConflictError("An account with that email already exists");

  const passwordHash = await hashPassword(input.password);
  const baseSlug = slugify(input.orgName) || "workspace";
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      memberships: {
        create: {
          role: "OWNER",
          org: { create: { name: input.orgName, slug } },
        },
      },
    },
    select: { id: true, email: true, name: true },
  });

  return user;
}

// Constant-ish-time: we always run a hash compare to avoid leaking whether an
// email exists via response timing.
export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const ok = user
    ? await verifyPassword(input.password, user.passwordHash)
    : await verifyPassword(input.password, "$2a$12$invalidinvalidinvalidinvalidinvalidinv");

  if (!user || !ok) throw new UnauthorizedError("Invalid email or password");
  return { id: user.id, email: user.email, name: user.name };
}
