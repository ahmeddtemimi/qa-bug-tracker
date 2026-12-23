import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireCurrentUser } from "@/lib/session-server";
import { bugListQuerySchema } from "@/lib/validation";
import { BugFilters } from "@/components/bug-filters";
import { PriorityBadge, SeverityBadge, StatusBadge } from "@/components/badges";

export const dynamic = "force-dynamic";

export default async function BugsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireCurrentUser();
  const raw = await searchParams;
  const flat = Object.fromEntries(
    Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  const parsed = bugListQuerySchema.safeParse(flat);
  const query = parsed.success ? parsed.data : {};

  const where: Prisma.BugWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.severity ? { severity: query.severity } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.projectId ? { projectId: query.projectId } : {}),
    ...(query.assigneeId ? { assigneeId: query.assigneeId } : {}),
    ...(query.search
      ? {
          OR: [
            { title: { contains: query.search } },
            { description: { contains: query.search } },
          ],
        }
      : {}),
  };

  const [bugs, projects, users] = await Promise.all([
    prisma.bug.findMany({
      where,
      include: {
        project: { select: { key: true, name: true } },
        reporter: { select: { name: true } },
        assignee: { select: { name: true } },
        _count: { select: { comments: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
    prisma.project.findMany({ select: { id: true, name: true, key: true }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bugs</h1>
          <p className="text-sm text-slate-500">{bugs.length} bug(s) match the current filters.</p>
        </div>
        <Link
          href="/bugs/new"
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          Report a bug
        </Link>
      </div>

      <BugFilters projects={projects} users={users} />

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3 font-semibold">Bug</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Severity</th>
              <th className="px-4 py-3 font-semibold">Priority</th>
              <th className="px-4 py-3 font-semibold">Assignee</th>
              <th className="px-4 py-3 font-semibold">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bugs.map((bug) => (
              <tr key={bug.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/bugs/${bug.id}`} className="font-medium hover:text-indigo-700">
                    {bug.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {bug.project.key} · reported by {bug.reporter.name} · {bug._count.comments}{" "}
                    comment(s)
                  </p>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={bug.status} />
                </td>
                <td className="px-4 py-3">
                  <SeverityBadge severity={bug.severity} />
                </td>
                <td className="px-4 py-3">
                  <PriorityBadge priority={bug.priority} />
                </td>
                <td className="px-4 py-3 text-slate-600">{bug.assignee?.name ?? "Unassigned"}</td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                  {bug.updatedAt.toLocaleDateString("en-CA")}
                </td>
              </tr>
            ))}
            {bugs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No bugs match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
