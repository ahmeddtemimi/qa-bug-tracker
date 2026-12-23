const STATUS_STYLES: Record<string, string> = {
  NEW: "bg-sky-100 text-sky-800",
  TRIAGED: "bg-violet-100 text-violet-800",
  IN_PROGRESS: "bg-amber-100 text-amber-800",
  FIXED: "bg-teal-100 text-teal-800",
  VERIFIED: "bg-emerald-100 text-emerald-800",
  CLOSED: "bg-slate-200 text-slate-700",
  REOPENED: "bg-rose-100 text-rose-800",
  ACTIVE: "bg-emerald-100 text-emerald-800",
  DRAFT: "bg-slate-200 text-slate-700",
  DEPRECATED: "bg-rose-100 text-rose-800",
};

const SEVERITY_STYLES: Record<string, string> = {
  CRITICAL: "bg-red-600 text-white",
  MAJOR: "bg-orange-100 text-orange-800",
  MINOR: "bg-yellow-100 text-yellow-800",
  TRIVIAL: "bg-slate-100 text-slate-600",
};

const RESULT_STYLES: Record<string, string> = {
  PASS: "bg-emerald-100 text-emerald-800",
  FAIL: "bg-rose-100 text-rose-800",
  BLOCKED: "bg-amber-100 text-amber-800",
};

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${className}`}
    >
      {label.replaceAll("_", " ")}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge label={status} className={STATUS_STYLES[status] ?? "bg-slate-100 text-slate-700"} />;
}

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <Badge label={severity} className={SEVERITY_STYLES[severity] ?? "bg-slate-100 text-slate-700"} />
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    P1: "bg-red-100 text-red-800",
    P2: "bg-orange-100 text-orange-800",
    P3: "bg-sky-100 text-sky-800",
    P4: "bg-slate-100 text-slate-600",
  };
  return <Badge label={priority} className={styles[priority] ?? "bg-slate-100 text-slate-700"} />;
}

export function ResultBadge({ result }: { result: string }) {
  return <Badge label={result} className={RESULT_STYLES[result] ?? "bg-slate-100 text-slate-700"} />;
}

export function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    ADMIN: "bg-indigo-100 text-indigo-800",
    QA: "bg-emerald-100 text-emerald-800",
    DEVELOPER: "bg-sky-100 text-sky-800",
  };
  return <Badge label={role} className={styles[role] ?? "bg-slate-100 text-slate-700"} />;
}
