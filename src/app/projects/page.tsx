import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireCurrentUser } from "@/lib/session-server";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  await requireCurrentUser();
  const projects = await prisma.project.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { bugs: true, testCases: true } } },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
        <p className="text-sm text-slate-500">Products tracked for bugs and test coverage.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {projects.map((project) => (
          <article
            key={project.id}
            className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
          >
            <p className="font-mono text-xs text-slate-400">{project.key}</p>
            <h2 className="mt-1 text-lg font-bold">{project.name}</h2>
            <p className="mt-1 text-sm text-slate-600">{project.description}</p>
            <div className="mt-4 flex gap-6 text-sm">
              <span>
                <strong className="text-base">{project._count.bugs}</strong>{" "}
                <span className="text-slate-500">bugs</span>
              </span>
              <span>
                <strong className="text-base">{project._count.testCases}</strong>{" "}
                <span className="text-slate-500">test cases</span>
              </span>
            </div>
            <div className="mt-4 flex gap-4 text-sm font-medium">
              <Link
                href={`/bugs?projectId=${project.id}`}
                className="text-indigo-600 hover:underline"
              >
                View bugs
              </Link>
              <Link
                href={`/test-cases?projectId=${project.id}`}
                className="text-indigo-600 hover:underline"
              >
                View test cases
              </Link>
            </div>
          </article>
        ))}
        {projects.length === 0 && (
          <p className="text-sm text-slate-500">No projects yet. Run the seed to load demo data.</p>
        )}
      </div>
    </div>
  );
}
