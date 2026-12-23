import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireCurrentUser } from "@/lib/session-server";
import { NewBugForm } from "@/components/new-bug-form";

export const dynamic = "force-dynamic";

export default async function NewBugPage() {
  await requireCurrentUser();
  const [projects, users] = await Promise.all([
    prisma.project.findMany({ select: { id: true, name: true, key: true }, orderBy: { name: "asc" } }),
    prisma.user.findMany({
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link href="/bugs" className="text-sm font-medium text-indigo-600 hover:underline">
          ← Back to bugs
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">Report a bug</h1>
        <p className="text-sm text-slate-500">
          A good report is reproducible: clear steps, expected vs actual behaviour, environment.
        </p>
      </div>
      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <NewBugForm projects={projects} users={users} />
      </div>
    </div>
  );
}
