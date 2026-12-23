import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCurrentUser } from "@/lib/session-server";
import { ExecutionForm } from "@/components/execution-form";
import { PriorityBadge, ResultBadge, SeverityBadge, StatusBadge } from "@/components/badges";

export const dynamic = "force-dynamic";

function Section({ title, body }: { title: string; body: string }) {
  if (!body) return null;
  return (
    <section>
      <h2 className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">{title}</h2>
      <p className="text-sm whitespace-pre-wrap text-slate-800">{body}</p>
    </section>
  );
}

export default async function TestCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCurrentUser();
  const { id } = await params;
  const testCase = await prisma.testCase.findUnique({
    where: { id },
    include: {
      project: { select: { id: true, key: true, name: true } },
      author: { select: { name: true, role: true } },
      executions: {
        orderBy: { createdAt: "desc" },
        include: {
          executedBy: { select: { name: true, role: true } },
          linkedBug: { select: { id: true, title: true, status: true, severity: true } },
        },
      },
    },
  });
  if (!testCase) notFound();

  const projectBugs = await prisma.bug.findMany({
    where: { projectId: testCase.project.id },
    select: { id: true, title: true, status: true },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-5">
      <div>
        <Link href="/test-cases" className="text-sm font-medium text-indigo-600 hover:underline">
          ← Back to test cases
        </Link>
        <p className="mt-3 font-mono text-xs text-slate-400">
          {testCase.code} · {testCase.project.key} · {testCase.project.name}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{testCase.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={testCase.status} />
          <PriorityBadge priority={testCase.priority} />
          <span className="text-sm text-slate-500">
            Authored by {testCase.author.name} ({testCase.author.role})
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 lg:col-span-2">
          <Section title="Preconditions" body={testCase.preconditions} />
          <Section title="Steps" body={testCase.steps} />
          <Section title="Expected result" body={testCase.expectedResult} />

          <section>
            <h2 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Execution history ({testCase.executions.length})
            </h2>
            <ul className="space-y-3">
              {testCase.executions.map((execution) => (
                <li key={execution.id} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <ResultBadge result={execution.result} />
                    <span className="text-xs text-slate-500">
                      {execution.executedBy.name} ({execution.executedBy.role}) ·{" "}
                      {execution.createdAt.toLocaleString("en-CA")}
                    </span>
                  </div>
                  {execution.notes && <p className="mt-1 text-sm">{execution.notes}</p>}
                  {execution.linkedBug && (
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-slate-500">Linked bug:</span>
                      <Link
                        href={`/bugs/${execution.linkedBug.id}`}
                        className="font-medium hover:text-indigo-700"
                      >
                        {execution.linkedBug.title}
                      </Link>
                      <StatusBadge status={execution.linkedBug.status} />
                      <SeverityBadge severity={execution.linkedBug.severity} />
                    </p>
                  )}
                </li>
              ))}
              {testCase.executions.length === 0 && (
                <li className="text-sm text-slate-500">No executions recorded yet.</li>
              )}
            </ul>
          </section>
        </div>

        <div className="h-fit rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-3 text-sm font-semibold">Record execution</h2>
          <ExecutionForm
            testCaseId={testCase.id}
            bugs={projectBugs}
            canExecute={user.role === "ADMIN" || user.role === "QA"}
          />
        </div>
      </div>
    </div>
  );
}
