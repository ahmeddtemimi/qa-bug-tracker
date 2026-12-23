import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireCurrentUser } from "@/lib/session-server";
import { testCaseListQuerySchema } from "@/lib/validation";
import { PriorityBadge, ResultBadge, StatusBadge } from "@/components/badges";

export const dynamic = "force-dynamic";

export default async function TestCasesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireCurrentUser();
  const raw = await searchParams;
  const flat = Object.fromEntries(
    Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  const parsed = testCaseListQuerySchema.safeParse(flat);
  const query = parsed.success ? parsed.data : {};

  const where: Prisma.TestCaseWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.projectId ? { projectId: query.projectId } : {}),
    ...(query.search
      ? {
          OR: [
            { title: { contains: query.search } },
            { code: { contains: query.search } },
          ],
        }
      : {}),
  };

  const testCases = await prisma.testCase.findMany({
    where,
    include: {
      project: { select: { key: true } },
      executions: { orderBy: { createdAt: "desc" }, take: 1, select: { result: true, createdAt: true } },
      _count: { select: { executions: true } },
    },
    orderBy: { code: "asc" },
    take: 200,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Test Cases</h1>
        <p className="text-sm text-slate-500">
          {testCases.length} test case(s). Latest execution result shown per case.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3 font-semibold">ID</th>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Priority</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Latest result</th>
              <th className="px-4 py-3 font-semibold">Executions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {testCases.map((testCase) => (
              <tr key={testCase.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{testCase.code}</td>
                <td className="px-4 py-3">
                  <Link href={`/test-cases/${testCase.id}`} className="font-medium hover:text-indigo-700">
                    {testCase.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">{testCase.project.key}</p>
                </td>
                <td className="px-4 py-3">
                  <PriorityBadge priority={testCase.priority} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={testCase.status} />
                </td>
                <td className="px-4 py-3">
                  {testCase.executions[0] ? (
                    <ResultBadge result={testCase.executions[0].result} />
                  ) : (
                    <span className="text-xs text-slate-400">Not executed</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">{testCase._count.executions}</td>
              </tr>
            ))}
            {testCases.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No test cases found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
