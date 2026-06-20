import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 text-center">
      <span className="mb-4 rounded-full bg-brand-100 px-3 py-1 text-sm font-medium text-brand-700">
        TaskFlow
      </span>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Project management that gets out of the way
      </h1>
      <p className="mt-4 max-w-xl text-lg text-slate-600">
        Multi-tenant workspaces, kanban boards, and role-based access — the
        minimal core of a real SaaS, built to scale.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/signup"
          className="rounded-lg bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700"
        >
          Get started free
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-medium hover:bg-slate-100"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
