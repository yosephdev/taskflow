import { prisma } from "@/lib/db";
import { ok, toErrorResponse } from "@/server/http";

// Liveness + DB readiness probe for load balancers / uptime checks.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok({ status: "ok", time: new Date().toISOString() });
  } catch (err) {
    return toErrorResponse(err);
  }
}
