import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireCurrentUser } from "@/lib/session-server";
import { BugActions } from "@/components/bug-actions";
import { PriorityBadge, ResultBadge, SeverityBadge, StatusBadge } from "@/components/badges";
import type { BugStatus } from "@/lib/constants";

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

export default async function BugDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCurrentUser();
  const { id } = await params;
  const bug = await prisma.bug.findUnique({
    where: { id },
    include: {
      project: { select: { key: true, name: true } },
      reporter: { select: { name: true, role: true } },
      assignee: { select: { name: true, role: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { name: true, role: true } } },
      },
      linkedExecutions: {
        orderBy: { createdAt: "desc" },
        include: {
          testCase: { select: { id: true, code: true, title: true } },
          executedBy: { select: { name: true } },
        },
      },
    },
  });
  if (!bug) notFound();

  return (
    <div className="space-y-5">
      <div>
        <Link href="/bugs" className="text-sm font-medium text-indigo-600 hover:underline">
          ← Back to bugs
        </Link>
        <p className="mt-3 font-mono text-xs text-slate-400">
          {bug.project.key} · {bug.project.name}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{bug.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={bug.status} />
          <SeverityBadge severity={bug.severity} />
          <PriorityBadge priority={bug.priority} />
          <span className="text-sm text-slate-500">
            Reported by {bug.reporter.name} ({bug.reporter.role}) ·{" "}
            {bug.assignee ? `Assigned to ${bug.assignee.name}` : "Unassigned"} · Updated{" "}
            {bug.updatedAt.toLocaleDateString("en-CA")}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 lg:col-span-2">
          <Section title="Description" body={bug.description} />
          <Section title="Steps to reproduce" body={bug.stepsToReproduce} />
          <Section title="Expected behaviour" body={bug.expectedBehaviour} />
          <Section title="Actual behaviour" body={bug.actualBehaviour} />
          <Section title="Environment" body={bug.environment} />

          {bug.linkedExecutions.length > 0 && (
            <section>
              <h2 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Linked test executions
              </h2>
              <ul className="space-y-2">
                {bug.linkedExecutions.map((execution) => (
                  <li key={execution.id} className="flex flex-wrap items-center gap-2 text-sm">
                    <ResultBadge result={execution.result} />
                    <Link
                      href={`/test-cases/${execution.testCase.id}`}
                      className="font-medium hover:text-indigo-700"
                    >
                      <span className="mr-1 font-mono text-xs text-slate-400">
                        {execution.testCase.code}
                      </span>
                      {execution.testCase.title}
                    </Link>
                    <span className="text-xs text-slate-500">
                      by {execution.executedBy.name} ·{" "}
                      {execution.createdAt.toLocaleDateString("en-CA")}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Activity &amp; comments ({bug.comments.length})
            </h2>
            <ul className="space-y-3">
              {bug.comments.map((comment) => (
                <li key={comment.id} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-100">
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">{comment.author.name}</span> (
                    {comment.author.role}) · {comment.createdAt.toLocaleString("en-CA")}
                  </p>
                  <p className="mt-1 text-sm whitespace-pre-wrap">{comment.body}</p>
                </li>
              ))}
              {bug.comments.length === 0 && (
                <li className="text-sm text-slate-500">No comments yet.</li>
              )}
            </ul>
          </section>
        </div>

        <div className="h-fit rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <BugActions bugId={bug.id} status={bug.status as BugStatus} role={user.role} />
        </div>
      </div>
    </div>
  );
}
