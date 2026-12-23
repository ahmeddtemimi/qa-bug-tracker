"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EXECUTION_RESULTS } from "@/lib/constants";

const inputClass =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none";

export function ExecutionForm({
  testCaseId,
  bugs,
  canExecute,
}: {
  testCaseId: string;
  bugs: Array<{ id: string; title: string; status: string }>;
  canExecute: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!canExecute) {
    return (
      <p className="text-sm text-slate-500">
        Only ADMIN and QA roles can record test executions.
      </p>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      result: String(form.get("result") ?? "PASS"),
      notes: String(form.get("notes") ?? ""),
      linkedBugId: String(form.get("linkedBugId") ?? "") || null,
    };
    try {
      const response = await fetch(`/api/test-cases/${testCaseId}/executions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.error?.message ?? "Could not record the execution.");
        return;
      }
      event.currentTarget.reset();
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div>
        <label htmlFor="result" className="mb-1 block text-sm font-medium">
          Result
        </label>
        <select id="result" name="result" className={inputClass} defaultValue="PASS">
          {EXECUTION_RESULTS.map((result) => (
            <option key={result} value={result}>
              {result}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="linkedBugId" className="mb-1 block text-sm font-medium">
          Linked bug (optional)
        </label>
        <select id="linkedBugId" name="linkedBugId" className={inputClass} defaultValue="">
          <option value="">None</option>
          {bugs.map((bug) => (
            <option key={bug.id} value={bug.id}>
              [{bug.status}] {bug.title}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="notes" className="mb-1 block text-sm font-medium">
          Notes
        </label>
        <textarea id="notes" name="notes" rows={3} className={inputClass}
          placeholder="Build number, evidence, failure details…" />
      </div>
      {error && (
        <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
      >
        {submitting ? "Recording…" : "Record execution"}
      </button>
    </form>
  );
}
