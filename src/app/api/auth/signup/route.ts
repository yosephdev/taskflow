import { createSession } from "@/server/auth";
import { signup } from "@/server/services/accounts";
import { ok, toErrorResponse } from "@/server/http";
import { signupSchema } from "@/lib/validations";

export async function POST(req: Request) {
  try {
    const input = signupSchema.parse(await req.json());
    const user = await signup(input);
    await createSession(user.id);
    return ok(user, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
