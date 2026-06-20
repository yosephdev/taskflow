import { Suspense } from "react";
import { AuthForm } from "../AuthForm";

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Welcome back</h1>
      <p className="mb-5 text-sm text-slate-600">Sign in to your workspace.</p>
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </>
  );
}
