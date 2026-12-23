/**
 * Shared domain constants.
 *
 * These values are stored as strings in the database (SQLite has no enum
 * type) and validated at the API boundary with zod — see src/lib/validation.ts.
 */

export const ROLES = ["ADMIN", "QA", "DEVELOPER"] as const;
export type Role = (typeof ROLES)[number];

export const BUG_SEVERITIES = ["CRITICAL", "MAJOR", "MINOR", "TRIVIAL"] as const;
export type BugSeverity = (typeof BUG_SEVERITIES)[number];

export const PRIORITIES = ["P1", "P2", "P3", "P4"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const BUG_STATUSES = [
  "NEW",
  "TRIAGED",
  "IN_PROGRESS",
  "FIXED",
  "VERIFIED",
  "CLOSED",
  "REOPENED",
] as const;
export type BugStatus = (typeof BUG_STATUSES)[number];

export const TEST_CASE_STATUSES = ["ACTIVE", "DRAFT", "DEPRECATED"] as const;
export type TestCaseStatus = (typeof TEST_CASE_STATUSES)[number];

export const EXECUTION_RESULTS = ["PASS", "FAIL", "BLOCKED"] as const;
export type ExecutionResult = (typeof EXECUTION_RESULTS)[number];

export const SESSION_COOKIE = "qa_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
