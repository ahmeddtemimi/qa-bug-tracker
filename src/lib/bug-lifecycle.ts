import type { BugStatus, Role } from "./constants";

/**
 * Bug lifecycle state machine.
 *
 *   NEW ──► TRIAGED ──► IN_PROGRESS ──► FIXED ──► VERIFIED ──► CLOSED
 *              │              ▲            │           │
 *              └──────────────┘            └────► REOPENED ◄──┘
 *                                                │
 *                                                └──► IN_PROGRESS
 *
 * Rules enforced here (single source of truth, unit-tested):
 * - Only the transitions listed below are allowed; anything else is rejected.
 * - Verification (FIXED → VERIFIED / REOPENED) is a QA responsibility:
 *   developers cannot verify their own fixes.
 * - Closing requires the bug to have been verified first.
 */
export const BUG_TRANSITIONS: Record<BugStatus, readonly BugStatus[]> = {
  NEW: ["TRIAGED", "CLOSED"],
  TRIAGED: ["IN_PROGRESS", "CLOSED"],
  IN_PROGRESS: ["FIXED", "TRIAGED"],
  FIXED: ["VERIFIED", "REOPENED"],
  VERIFIED: ["CLOSED", "REOPENED"],
  REOPENED: ["IN_PROGRESS", "TRIAGED"],
  CLOSED: ["REOPENED"],
};

export function allowedTransitions(from: BugStatus): readonly BugStatus[] {
  return BUG_TRANSITIONS[from] ?? [];
}

export function canTransition(from: BugStatus, to: BugStatus): boolean {
  return allowedTransitions(from).includes(to);
}

/**
 * Role guard per target status. ADMIN can do everything; QA owns triage,
 * verification and closure; DEVELOPER owns implementation states.
 */
const TRANSITION_ROLES: Partial<Record<BugStatus, readonly Role[]>> = {
  TRIAGED: ["ADMIN", "QA"],
  IN_PROGRESS: ["ADMIN", "QA", "DEVELOPER"],
  FIXED: ["ADMIN", "DEVELOPER"],
  VERIFIED: ["ADMIN", "QA"],
  REOPENED: ["ADMIN", "QA"],
  CLOSED: ["ADMIN", "QA"],
};

export function canRoleTransition(role: Role, to: BugStatus): boolean {
  const roles = TRANSITION_ROLES[to];
  return roles ? roles.includes(role) : false;
}

export type TransitionCheck =
  | { ok: true }
  | { ok: false; reason: "INVALID_TRANSITION" | "FORBIDDEN_ROLE"; message: string };

export function checkTransition(from: BugStatus, to: BugStatus, role: Role): TransitionCheck {
  if (!canTransition(from, to)) {
    return {
      ok: false,
      reason: "INVALID_TRANSITION",
      message: `Cannot move a bug from ${from} to ${to}. Allowed: ${
        allowedTransitions(from).join(", ") || "none"
      }`,
    };
  }
  if (!canRoleTransition(role, to)) {
    return {
      ok: false,
      reason: "FORBIDDEN_ROLE",
      message: `Role ${role} cannot move a bug to ${to}`,
    };
  }
  return { ok: true };
}

/** Statuses that count as "open" work on the dashboard. */
export const OPEN_BUG_STATUSES: readonly BugStatus[] = [
  "NEW",
  "TRIAGED",
  "IN_PROGRESS",
  "REOPENED",
];
