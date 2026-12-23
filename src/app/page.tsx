import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireCurrentUser } from "@/lib/session-server";
import { OPEN_BUG_STATUSES } from "@/lib/bug-lifecycle";
import { BUG_SEVERITIES, BUG_STATUSES } from "@/lib/constants";
import { ResultBadge, SeverityBadge, StatusBadge } from "@/components/badges";

export const dynamic = "force-dynamic";

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function BarRow({ label, count, max }: { label: string; count: number; max: number }) {
  const width = max > 0 ? Math.max(4, Math.round((count / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-28 shrink-0 text-slate-600">{label.replaceAll("_", " ")}</span>
      <div className="h-2.5 flex-1 rounded-full bg-slate-100">
        <div className="h-2.5 rounded-full bg-indigo-500" style={{ width: `${width}%` }} />
      </div>
      <span className="w-8 text-right font-semibold">{count}</span>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireCurrentUser();

  const [bugsByStatus, bugsBySeverity, openBugs, totalBugs, testCases, recentBugs, recentExecutions] =
    await Promise.all([
      prisma.bug.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.bug.groupBy({ by: ["severity"], _count: { _all: true } }),
      prisma.bug.count({ where: { status: { in: [...OPEN_BUG_STATUSES] } } }),
      prisma.bug.count(),
      prisma.testCase.findMany({
        select: {
          status: true,
          executions: { orderBy: { createdAt: "desc" }, take: 1, select: { result: true } },
        },
      }),
      prisma.bug.findMany({
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: { project: { select: { key: true } }, assignee: { select: { name: true } } },
      }),
      prisma.testExecution.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          testCase: { select: { id: true, code: true, title: true } },
          executedBy: { select: { name: true } },
        },
      }),
    ]);

  const statusCounts = new Map(bugsByStatus.map((row) => [row.status, row._count._all]));
  const severityCounts = new Map(bugsBySeverity.map((row) => [row.severity, row._count._all]));
  const maxStatus = Math.max(0, ...statusCounts.values());
  const maxSeverity = Math.max(0, ...severityCounts.values());

  const activeCases = testCases.filter((tc) => tc.status === "ACTIVE");
  const latestResults = activeCases
    .map((tc) => tc.executions[0]?.result)
    .filter((result): result is string => Boolean(result));
  const passed = latestResults.filter((result) => result === "PASS").length;
  const passRate =
    latestResults.length > 0 ? Math.round((passed / latestResults.length) * 100) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">QA Dashboard</h1>
        <p className="text-sm text-slate-500">
          Welcome back, {user.name}. Here is the current quality picture.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open bugs" value={String(openBugs)} hint={`${totalBugs} total reported`} />
        <StatCard
          label="Critical bugs"
          value={String(severityCounts.get("CRITICAL") ?? 0)}
          hint="Highest severity"
        />
        <StatCard
          label="Active test cases"
          value={String(activeCases.length)}
          hint={`${latestResults.length} executed at least once`}
        />
        <StatCard
          label="Pass rate"
          value={passRate === null ? "—" : `${passRate}%`}
          hint="Latest execution per active case"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-4 text-sm font-semibold tracking-wide text-slate-700 uppercase">
            Bugs by status
          </h2>
          <div className="space-y-2.5">
            {BUG_STATUSES.map((status) => (
              <BarRow
                key={status}
                label={status}
                count={statusCounts.get(status) ?? 0}
                max={maxStatus}
              />
            ))}
          </div>
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-4 text-sm font-semibold tracking-wide text-slate-700 uppercase">
            Bugs by severity
          </h2>
          <div className="space-y-2.5">
            {BUG_SEVERITIES.map((severity) => (
              <BarRow
                key={severity}
                label={severity}
                count={severityCounts.get(severity) ?? 0}
                max={maxSeverity}
              />
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-wide text-slate-700 uppercase">
              Recently updated bugs
            </h2>
            <Link href="/bugs" className="text-sm font-medium text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {recentBugs.map((bug) => (
              <li key={bug.id} className="py-2.5">
                <Link href={`/bugs/${bug.id}`} className="font-medium hover:text-indigo-700">
                  <span className="mr-2 font-mono text-xs text-slate-400">{bug.project.key}</span>
                  {bug.title}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <StatusBadge status={bug.status} />
                  <SeverityBadge severity={bug.severity} />
                  <span className="text-xs text-slate-500">
                    {bug.assignee ? `Assigned to ${bug.assignee.name}` : "Unassigned"}
                  </span>
                </div>
              </li>
            ))}
            {recentBugs.length === 0 && <li className="py-2.5 text-sm text-slate-500">No bugs yet.</li>}
          </ul>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-wide text-slate-700 uppercase">
              Recent test executions
            </h2>
            <Link href="/test-cases" className="text-sm font-medium text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {recentExecutions.map((execution) => (
              <li key={execution.id} className="py-2.5">
                <Link
                  href={`/test-cases/${execution.testCase.id}`}
                  className="font-medium hover:text-indigo-700"
                >
                  <span className="mr-2 font-mono text-xs text-slate-400">
                    {execution.testCase.code}
                  </span>
                  {execution.testCase.title}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <ResultBadge result={execution.result} />
                  <span className="text-xs text-slate-500">
                    by {execution.executedBy.name} ·{" "}
                    {execution.createdAt.toLocaleDateString("en-CA")}
                  </span>
                </div>
              </li>
            ))}
            {recentExecutions.length === 0 && (
              <li className="py-2.5 text-sm text-slate-500">No executions recorded yet.</li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
