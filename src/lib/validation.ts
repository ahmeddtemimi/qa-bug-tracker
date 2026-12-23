import { z } from "zod";
import {
  BUG_SEVERITIES,
  BUG_STATUSES,
  EXECUTION_RESULTS,
  PRIORITIES,
  TEST_CASE_STATUSES,
} from "./constants";

/**
 * Zod schemas for every API payload. Route handlers parse with these before
 * touching the database, so invalid input fails fast with a 422 and a
 * field-level error list (see handleApiError).
 */

const trimmed = (min: number, max: number) =>
  z.string().trim().min(min).max(max);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("A valid email is required"),
  password: z.string().min(1, "Password is required").max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const createProjectSchema = z.object({
  name: trimmed(2, 120),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9]{1,9}$/, "Key must be 2-10 uppercase letters/digits, starting with a letter"),
  description: z.string().trim().max(2000).default(""),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const createBugSchema = z.object({
  title: trimmed(5, 200),
  description: trimmed(10, 5000),
  stepsToReproduce: z.string().trim().max(5000).default(""),
  expectedBehaviour: z.string().trim().max(2000).default(""),
  actualBehaviour: z.string().trim().max(2000).default(""),
  severity: z.enum(BUG_SEVERITIES).default("MAJOR"),
  priority: z.enum(PRIORITIES).default("P2"),
  environment: z.string().trim().max(200).default(""),
  projectId: z.string().min(1, "Project is required"),
  assigneeId: z.string().min(1).nullable().optional(),
});
export type CreateBugInput = z.infer<typeof createBugSchema>;

export const updateBugSchema = z
  .object({
    title: trimmed(5, 200).optional(),
    description: trimmed(10, 5000).optional(),
    stepsToReproduce: z.string().trim().max(5000).optional(),
    expectedBehaviour: z.string().trim().max(2000).optional(),
    actualBehaviour: z.string().trim().max(2000).optional(),
    severity: z.enum(BUG_SEVERITIES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    environment: z.string().trim().max(200).optional(),
    assigneeId: z.string().min(1).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });
export type UpdateBugInput = z.infer<typeof updateBugSchema>;

export const transitionBugSchema = z.object({
  to: z.enum(BUG_STATUSES),
  comment: z.string().trim().max(2000).optional(),
});
export type TransitionBugInput = z.infer<typeof transitionBugSchema>;

export const createCommentSchema = z.object({
  body: trimmed(1, 2000),
});
export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export const createTestCaseSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^TC-\d{3,}$/, "Code must look like TC-001"),
  title: trimmed(5, 200),
  preconditions: z.string().trim().max(2000).default(""),
  steps: z.string().trim().max(5000).default(""),
  expectedResult: z.string().trim().max(2000).default(""),
  priority: z.enum(PRIORITIES).default("P2"),
  status: z.enum(TEST_CASE_STATUSES).default("ACTIVE"),
  projectId: z.string().min(1, "Project is required"),
});
export type CreateTestCaseInput = z.infer<typeof createTestCaseSchema>;

export const updateTestCaseSchema = z
  .object({
    title: trimmed(5, 200).optional(),
    preconditions: z.string().trim().max(2000).optional(),
    steps: z.string().trim().max(5000).optional(),
    expectedResult: z.string().trim().max(2000).optional(),
    priority: z.enum(PRIORITIES).optional(),
    status: z.enum(TEST_CASE_STATUSES).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });
export type UpdateTestCaseInput = z.infer<typeof updateTestCaseSchema>;

export const createExecutionSchema = z.object({
  result: z.enum(EXECUTION_RESULTS),
  notes: z.string().trim().max(2000).default(""),
  linkedBugId: z.string().min(1).nullable().optional(),
});
export type CreateExecutionInput = z.infer<typeof createExecutionSchema>;

/** Query-string filters for GET /api/bugs. Unknown values are rejected. */
export const bugListQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: z.enum(BUG_STATUSES).optional(),
  severity: z.enum(BUG_SEVERITIES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  projectId: z.string().min(1).optional(),
  assigneeId: z.string().min(1).optional(),
});
export type BugListQuery = z.infer<typeof bugListQuerySchema>;

export const testCaseListQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: z.enum(TEST_CASE_STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  projectId: z.string().min(1).optional(),
});
export type TestCaseListQuery = z.infer<typeof testCaseListQuerySchema>;
