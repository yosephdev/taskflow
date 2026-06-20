import { createSession } from "@/server/auth";
import { login } from "@/server/services/accounts";
import { ok, toErrorResponse } from "@/server/http";
import { loginSchema } from "@/lib/validations";

export async function POST(req: Request) {
  try {
    const input = loginSchema.parse(await req.json());
    const user = await login(input);
    await createSession(user.id);
    return ok(user);
  } catch (err) {
    return toErrorResponse(err);
  }
}
