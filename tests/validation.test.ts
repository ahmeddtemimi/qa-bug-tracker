import { describe, expect, it } from "vitest";
import {
  bugListQuerySchema,
  createBugSchema,
  createExecutionSchema,
  createProjectSchema,
  createTestCaseSchema,
  loginSchema,
  transitionBugSchema,
  updateBugSchema,
} from "@/lib/validation";

describe("loginSchema", () => {
  it("normalizes email to lowercase and trims whitespace", () => {
    const parsed = loginSchema.parse({ email: "  QA@Demo.Local ", password: "secret" });
    expect(parsed.email).toBe("qa@demo.local");
  });

  it("rejects invalid emails and empty passwords", () => {
    expect(loginSchema.safeParse({ email: "not-an-email", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("createProjectSchema", () => {
  it("uppercases the project key", () => {
    const parsed = createProjectSchema.parse({ name: "Shop", key: "shop" });
    expect(parsed.key).toBe("SHOP");
    expect(parsed.description).toBe("");
  });

  it("rejects keys starting with a digit or containing symbols", () => {
    expect(createProjectSchema.safeParse({ name: "Shop", key: "1SHOP" }).success).toBe(false);
    expect(createProjectSchema.safeParse({ name: "Shop", key: "SH-OP" }).success).toBe(false);
  });
});

describe("createBugSchema", () => {
  const valid = {
    title: "Checkout total is wrong",
    description: "The total excludes shipping when a promo code is applied.",
    projectId: "project-1",
  };

  it("applies severity/priority defaults", () => {
    const parsed = createBugSchema.parse(valid);
    expect(parsed.severity).toBe("MAJOR");
    expect(parsed.priority).toBe("P2");
    expect(parsed.stepsToReproduce).toBe("");
  });

  it("rejects too-short titles and descriptions", () => {
    expect(createBugSchema.safeParse({ ...valid, title: "Bug" }).success).toBe(false);
    expect(createBugSchema.safeParse({ ...valid, description: "Broken" }).success).toBe(false);
  });

  it("rejects unknown severity/priority values", () => {
    expect(createBugSchema.safeParse({ ...valid, severity: "BLOCKER" }).success).toBe(false);
    expect(createBugSchema.safeParse({ ...valid, priority: "URGENT" }).success).toBe(false);
  });

  it("requires a project", () => {
    const withoutProject = { title: valid.title, description: valid.description };
    expect(createBugSchema.safeParse(withoutProject).success).toBe(false);
  });
});

describe("updateBugSchema", () => {
  it("accepts a partial update", () => {
    expect(updateBugSchema.safeParse({ priority: "P1" }).success).toBe(true);
    expect(updateBugSchema.safeParse({ assigneeId: null }).success).toBe(true);
  });

  it("rejects an empty update", () => {
    expect(updateBugSchema.safeParse({}).success).toBe(false);
  });
});

describe("transitionBugSchema", () => {
  it("accepts known statuses and rejects unknown ones", () => {
    expect(transitionBugSchema.safeParse({ to: "TRIAGED" }).success).toBe(true);
    expect(transitionBugSchema.safeParse({ to: "DONE" }).success).toBe(false);
  });
});

describe("createTestCaseSchema", () => {
  const valid = {
    code: "tc-042",
    title: "User can reset their password",
    projectId: "project-1",
  };

  it("uppercases the test case code and applies defaults", () => {
    const parsed = createTestCaseSchema.parse(valid);
    expect(parsed.code).toBe("TC-042");
    expect(parsed.status).toBe("ACTIVE");
    expect(parsed.priority).toBe("P2");
  });

  it("rejects malformed codes", () => {
    expect(createTestCaseSchema.safeParse({ ...valid, code: "TC42" }).success).toBe(false);
    expect(createTestCaseSchema.safeParse({ ...valid, code: "TC-42" }).success).toBe(false);
    expect(createTestCaseSchema.safeParse({ ...valid, code: "TEST-042" }).success).toBe(false);
  });
});

describe("createExecutionSchema", () => {
  it("accepts PASS/FAIL/BLOCKED only", () => {
    for (const result of ["PASS", "FAIL", "BLOCKED"]) {
      expect(createExecutionSchema.safeParse({ result }).success).toBe(true);
    }
    expect(createExecutionSchema.safeParse({ result: "SKIPPED" }).success).toBe(false);
  });
});

describe("bugListQuerySchema", () => {
  it("accepts valid filters", () => {
    const parsed = bugListQuerySchema.parse({
      status: "NEW",
      severity: "CRITICAL",
      priority: "P1",
      search: "checkout",
    });
    expect(parsed.status).toBe("NEW");
  });

  it("rejects unknown filter values instead of silently ignoring them", () => {
    expect(bugListQuerySchema.safeParse({ status: "OPEN" }).success).toBe(false);
    expect(bugListQuerySchema.safeParse({ severity: "HIGH" }).success).toBe(false);
  });
});
