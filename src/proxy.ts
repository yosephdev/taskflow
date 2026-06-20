import { NextResponse, type NextRequest } from "next/server";

// Cheap edge gate: bounce unauthenticated users away from app routes by checking
// for the session cookie's presence only. Cryptographic validation happens in
// the app layout via getCurrentUser (Prisma can't run on the edge runtime).
const PROTECTED = ["/dashboard", "/projects"];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = req.cookies.has("tf_session");
  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));

  if (isProtected && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/projects/:path*"],
};
