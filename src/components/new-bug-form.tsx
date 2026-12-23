"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BUG_SEVERITIES, PRIORITIES } from "@/lib/constants";

const inputClass =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none";
const labelClass = "mb-1 block text-sm font-medium";

export function NewBugForm({
  projects,
  users,
}: {
  projects: Array<{ id: string; name: string; key: string }>;
  users: Array<{ id: string; name: string; role: string }>;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      stepsToReproduce: String(form.get("stepsToReproduce") ?? ""),
      expectedBehaviour: String(form.get("expectedBehaviour") ?? ""),
      actualBehaviour: String(form.get("actualBehaviour") ?? ""),
      severity: String(form.get("severity") ?? "MAJOR"),
      priority: String(form.get("priority") ?? "P2"),
      environment: String(form.get("environment") ?? ""),
      projectId: String(form.get("projectId") ?? ""),
      assigneeId: String(form.get("assigneeId") ?? "") || null,
    };
    try {
      const response = await fetch("/api/bugs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const details = data?.error?.details as Array<{ path: string; message: string }> | undefined;
        setError(
          details?.length
            ? details.map((detail) => `${detail.path}: ${detail.message}`).join("; ")
            : (data?.error?.message ?? "Could not create the bug."),
        );
        return;
      }
      router.push(`/bugs/${data.bug.id}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="title" className={labelClass}>
          Title *
        </label>
        <input id="title" name="title" required minLength={5} maxLength={200} className={inputClass}
          placeholder="Short, specific summary of the problem" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="projectId" className={labelClass}>
            Project *
          </label>
          <select id="projectId" name="projectId" required className={inputClass}>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.key} — {project.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="assigneeId" className={labelClass}>
            Assignee
          </label>
          <select id="assigneeId" name="assigneeId" className={inputClass} defaultValue="">
            <option value="">Unassigned</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.role})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="severity" className={labelClass}>
            Severity
          </label>
          <select id="severity" name="severity" className={inputClass} defaultValue="MAJOR">
            {BUG_SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>
                {severity}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="priority" className={labelClass}>
            Priority
          </label>
          <select id="priority" name="priority" className={inputClass} defaultValue="P2">
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="description" className={labelClass}>
          Description *
        </label>
        <textarea id="description" name="description" required minLength={10} rows={3} className={inputClass} />
      </div>
      <div>
        <label htmlFor="stepsToReproduce" className={labelClass}>
          Steps to reproduce
        </label>
        <textarea id="stepsToReproduce" name="stepsToReproduce" rows={4} className={inputClass}
          placeholder={"1. …\n2. …\n3. …"} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="expectedBehaviour" className={labelClass}>
            Expected behaviour
          </label>
          <textarea id="expectedBehaviour" name="expectedBehaviour" rows={2} className={inputClass} />
        </div>
        <div>
          <label htmlFor="actualBehaviour" className={labelClass}>
            Actual behaviour
          </label>
          <textarea id="actualBehaviour" name="actualBehaviour" rows={2} className={inputClass} />
        </div>
      </div>
      <div>
        <label htmlFor="environment" className={labelClass}>
          Environment
        </label>
        <input id="environment" name="environment" className={inputClass}
          placeholder="Browser / OS / build, e.g. Chrome 131, Windows 11, staging" />
      </div>
      {error && (
        <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
      >
        {submitting ? "Reporting…" : "Report bug"}
      </button>
    </form>
  );
}
