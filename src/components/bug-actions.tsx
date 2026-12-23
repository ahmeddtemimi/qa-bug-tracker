"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { allowedTransitions, canRoleTransition } from "@/lib/bug-lifecycle";
import type { BugStatus, Role } from "@/lib/constants";

export function BugActions({
  bugId,
  status,
  role,
}: {
  bugId: string;
  status: BugStatus;
  role: Role;
}) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const transitions = allowedTransitions(status);

  async function transition(to: BugStatus) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/bugs/${bugId}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, comment: comment.trim() || undefined }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.error?.message ?? "Transition failed.");
        return;
      }
      setComment("");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function addComment() {
    if (!comment.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/bugs/${bugId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: comment.trim() }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.error?.message ?? "Could not add the comment.");
        return;
      }
      setComment("");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Move to
        </h3>
        <div className="flex flex-wrap gap-2">
          {transitions.map((to) => {
            const allowed = canRoleTransition(role, to);
            return (
              <button
                key={to}
                disabled={busy || !allowed}
                onClick={() => transition(to)}
                title={allowed ? undefined : `Role ${role} cannot perform this transition`}
                className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {to.replaceAll("_", " ")}
              </button>
            );
          })}
          {transitions.length === 0 && (
            <p className="text-sm text-slate-500">No further transitions.</p>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Transitions follow the bug lifecycle and your role ({role}). Verification and closure
          are QA responsibilities.
        </p>
      </div>

      <div>
        <label htmlFor="bug-comment" className="mb-1 block text-sm font-medium">
          Add a comment
        </label>
        <textarea
          id="bug-comment"
          rows={3}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Investigation notes, fix details, verification evidence…"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
        />
        <button
          onClick={addComment}
          disabled={busy || !comment.trim()}
          className="mt-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
        >
          Comment
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
