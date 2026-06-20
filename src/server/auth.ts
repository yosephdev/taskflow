import "server-only";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";

const COOKIE = "tf_session";
const TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

// The cookie holds a high-entropy random token; the DB stores only its hash.
// A leaked DB therefore cannot be used to forge a live session.
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + TTL_MS);

  await prisma.session.create({
    data: { hashedToken: hashToken(token), userId, expiresAt },
  });

  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await prisma.session
      .delete({ where: { hashedToken: hashToken(token) } })
      .catch(() => {}); // already gone — ignore
  }
  store.delete(COOKIE);
}

// Resolve the current user from the session cookie. Cached per-request so
// multiple server components share one DB round-trip.
export const getCurrentUser = cache(async () => {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { hashedToken: hashToken(token) },
    include: { user: { select: { id: true, email: true, name: true } } },
  });

  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
});
