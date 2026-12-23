import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <div className="mx-auto mt-10 w-full max-w-md rounded-xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
      <h1 className="text-2xl font-bold tracking-tight">QA Bug Tracker</h1>
      <p className="mt-1 mb-6 text-sm text-slate-500">
        Sign in to manage bugs, test cases and executions.
      </p>
      <Suspense>
        <LoginForm />
      </Suspense>
      <div className="mt-6 rounded-md bg-slate-50 p-4 text-xs text-slate-600 ring-1 ring-slate-200">
        <p className="mb-1 font-semibold text-slate-700">Demo accounts</p>
        <ul className="space-y-0.5 font-mono">
          <li>admin@demo.local / Admin123! (ADMIN)</li>
          <li>qa@demo.local / Qa123456! (QA)</li>
          <li>dev@demo.local / Dev123456! (DEVELOPER)</li>
        </ul>
      </div>
    </div>
  );
}
