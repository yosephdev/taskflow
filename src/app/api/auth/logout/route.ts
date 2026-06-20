import { destroySession } from "@/server/auth";
import { ok, toErrorResponse } from "@/server/http";

export async function POST() {
  try {
    await destroySession();
    return ok({ success: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
