"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { BUG_SEVERITIES, BUG_STATUSES, PRIORITIES } from "@/lib/constants";

const inputClass =
  "rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none";

export function BugFilters({
  projects,
  users,
}: {
  projects: Array<{ id: string; name: string; key: string }>;
  users: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function update(name: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(name, value);
    else params.delete(name);
    router.push(`/bugs?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Search
        <input
          type="search"
          placeholder="Title or description…"
          defaultValue={searchParams.get("search") ?? ""}
          onKeyDown={(event) => {
            if (event.key === "Enter") update("search", event.currentTarget.value);
          }}
          onBlur={(event) => update("search", event.currentTarget.value)}
          className={`${inputClass} w-56`}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Status
        <select
          value={searchParams.get("status") ?? ""}
          onChange={(event) => update("status", event.target.value)}
          className={inputClass}
        >
          <option value="">All statuses</option>
          {BUG_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Severity
        <select
          value={searchParams.get("severity") ?? ""}
          onChange={(event) => update("severity", event.target.value)}
          className={inputClass}
        >
          <option value="">All severities</option>
          {BUG_SEVERITIES.map((severity) => (
            <option key={severity} value={severity}>
              {severity}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Priority
        <select
          value={searchParams.get("priority") ?? ""}
          onChange={(event) => update("priority", event.target.value)}
          className={inputClass}
        >
          <option value="">All priorities</option>
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Project
        <select
          value={searchParams.get("projectId") ?? ""}
          onChange={(event) => update("projectId", event.target.value)}
          className={inputClass}
        >
          <option value="">All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.key} — {project.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Assignee
        <select
          value={searchParams.get("assigneeId") ?? ""}
          onChange={(event) => update("assigneeId", event.target.value)}
          className={inputClass}
        >
          <option value="">Anyone</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
