/**
 * API integration tests.
 *
 * These call the real Next.js route handlers against a throwaway SQLite
 * database (prisma/test.db), exercising authentication, role enforcement,
 * validation, the bug lifecycle and test execution recording end to end.
 */
import { execSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

process.env.DATABASE_URL = "file:./test.db";
process.env.SESSION_SECRET = "integration-test-secret-at-least-16-chars";

// Route handlers and the Prisma singleton must be imported only after the
// test environment variables above are set.
const { prisma } = await import("@/lib/db");
const { hashPassword } = await import("@/lib/auth");
const loginRoute = await import("@/app/api/auth/login/route");
const meRoute = await import("@/app/api/auth/me/route");
const bugsRoute = await import("@/app/api/bugs/route");
const transitionRoute = await import("@/app/api/bugs/[id]/transition/route");
const commentsRoute = await import("@/app/api/bugs/[id]/comments/route");
const testCasesRoute = await import("@/app/api/test-cases/route");
const executionsRoute = await import("@/app/api/test-cases/[id]/executions/route");
const dashboardRoute = await import("@/app/api/dashboard/route");

const BASE = "http://localhost:3000";

function request(
  urlPath: string,
  options: { method?: string; body?: unknown; cookie?: string } = {},
): Request {
  return new Request(`${BASE}${urlPath}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.cookie ? { cookie: options.cookie } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

async function login(email: string, password: string): Promise<string> {
  const response = await loginRoute.POST(
    request("/api/auth/login", { method: "POST", body: { email, password } }),
  );
  expect(response.status).toBe(200);
  const setCookie = response.headers.get("set-cookie");
  expect(setCookie).toContain("qa_session=");
  expect(setCookie).toContain("HttpOnly");
  return setCookie!.split(";")[0];
}

let qaCookie: string;
let devCookie: string;
let projectId: string;
let bugId: string;
let testCaseId: string;

beforeAll(async () => {
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    cwd: path.resolve(__dirname, ".."),
    env: { ...process.env },
    stdio: "pipe",
  });

  await prisma.testExecution.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.bug.deleteMany();
  await prisma.testCase.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.createMany({
    data: [
      {
        name: "Sara Quality",
        email: "qa@test.local",
        passwordHash: await hashPassword("Qa123456!"),
        role: "QA",
      },
      {
        name: "David Developer",
        email: "dev@test.local",
        passwordHash: await hashPassword("Dev123456!"),
        role: "DEVELOPER",
      },
    ],
  });
  const project = await prisma.project.create({
    data: { name: "ShopSphere E-commerce", key: "SHOP", description: "Test project" },
  });
  projectId = project.id;

  qaCookie = await login("qa@test.local", "Qa123456!");
  devCookie = await login("dev@test.local", "Dev123456!");
});

afterAll(async () => {
  await prisma.$disconnect();
  for (const file of ["prisma/test.db", "prisma/test.db-journal"]) {
    const fullPath = path.resolve(__dirname, "..", file);
    if (existsSync(fullPath)) rmSync(fullPath);
  }
});

describe("authentication", () => {
  it("rejects a wrong password with a generic 401", async () => {
    const response = await loginRoute.POST(
      request("/api/auth/login", {
        method: "POST",
        body: { email: "qa@test.local", password: "wrong-password" },
      }),
    );
    expect(response.status).toBe(401);
    const data = await response.json();
    expect(data.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects unknown emails with the same generic 401", async () => {
    const response = await loginRoute.POST(
      request("/api/auth/login", {
        method: "POST",
        body: { email: "nobody@test.local", password: "whatever" },
      }),
    );
    expect(response.status).toBe(401);
  });

  it("GET /api/auth/me requires a session", async () => {
    const anonymous = await meRoute.GET(request("/api/auth/me"));
    expect(anonymous.status).toBe(401);

    const authenticated = await meRoute.GET(request("/api/auth/me", { cookie: qaCookie }));
    expect(authenticated.status).toBe(200);
    const data = await authenticated.json();
    expect(data.user).toMatchObject({ email: "qa@test.local", role: "QA" });
    expect(data.user.passwordHash).toBeUndefined();
  });
});

describe("bug reporting and lifecycle", () => {
  it("validates the payload and returns 422 with field errors", async () => {
    const response = await bugsRoute.POST(
      request("/api/bugs", {
        method: "POST",
        cookie: qaCookie,
        body: { title: "Bug", description: "short", projectId },
      }),
    );
    expect(response.status).toBe(422);
    const data = await response.json();
    expect(data.error.code).toBe("VALIDATION_ERROR");
    expect(data.error.details.length).toBeGreaterThan(0);
  });

  it("creates a bug in NEW status with the reporter set from the session", async () => {
    const response = await bugsRoute.POST(
      request("/api/bugs", {
        method: "POST",
        cookie: qaCookie,
        body: {
          title: "Checkout total excludes shipping with promo code",
          description: "Displayed total omits the shipping fee when SAVE10 is applied.",
          severity: "CRITICAL",
          priority: "P1",
          projectId,
        },
      }),
    );
    expect(response.status).toBe(201);
    const data = await response.json();
    bugId = data.bug.id;
    expect(data.bug.status).toBe("NEW");
    expect(data.bug.reporter.email).toBe("qa@test.local");
  });

  it("lists bugs with filters", async () => {
    const all = await bugsRoute.GET(request("/api/bugs", { cookie: qaCookie }));
    expect(all.status).toBe(200);
    expect((await all.json()).bugs).toHaveLength(1);

    const filtered = await bugsRoute.GET(
      request("/api/bugs?status=NEW&severity=CRITICAL&search=checkout", { cookie: qaCookie }),
    );
    expect((await filtered.json()).bugs).toHaveLength(1);

    const none = await bugsRoute.GET(
      request("/api/bugs?status=CLOSED", { cookie: qaCookie }),
    );
    expect((await none.json()).bugs).toHaveLength(0);

    const invalid = await bugsRoute.GET(
      request("/api/bugs?status=OPEN", { cookie: qaCookie }),
    );
    expect(invalid.status).toBe(422);
  });

  it("rejects invalid lifecycle transitions with 400", async () => {
    const response = await transitionRoute.POST(
      request(`/api/bugs/${bugId}/transition`, {
        method: "POST",
        cookie: qaCookie,
        body: { to: "VERIFIED" },
      }),
      { params: Promise.resolve({ id: bugId }) },
    );
    expect(response.status).toBe(400);
  });

  it("enforces role rules: developers cannot triage, QA cannot mark fixed", async () => {
    const devTriage = await transitionRoute.POST(
      request(`/api/bugs/${bugId}/transition`, {
        method: "POST",
        cookie: devCookie,
        body: { to: "TRIAGED" },
      }),
      { params: Promise.resolve({ id: bugId }) },
    );
    expect(devTriage.status).toBe(403);

    const qaTriage = await transitionRoute.POST(
      request(`/api/bugs/${bugId}/transition`, {
        method: "POST",
        cookie: qaCookie,
        body: { to: "TRIAGED", comment: "Confirmed on staging, assigning to dev." },
      }),
      { params: Promise.resolve({ id: bugId }) },
    );
    expect(qaTriage.status).toBe(200);
    expect((await qaTriage.json()).bug.status).toBe("TRIAGED");

    const devStart = await transitionRoute.POST(
      request(`/api/bugs/${bugId}/transition`, {
        method: "POST",
        cookie: devCookie,
        body: { to: "IN_PROGRESS" },
      }),
      { params: Promise.resolve({ id: bugId }) },
    );
    expect(devStart.status).toBe(200);

    const qaFix = await transitionRoute.POST(
      request(`/api/bugs/${bugId}/transition`, {
        method: "POST",
        cookie: qaCookie,
        body: { to: "FIXED" },
      }),
      { params: Promise.resolve({ id: bugId }) },
    );
    expect(qaFix.status).toBe(403);

    const devFix = await transitionRoute.POST(
      request(`/api/bugs/${bugId}/transition`, {
        method: "POST",
        cookie: devCookie,
        body: { to: "FIXED" },
      }),
      { params: Promise.resolve({ id: bugId }) },
    );
    expect(devFix.status).toBe(200);

    const devVerify = await transitionRoute.POST(
      request(`/api/bugs/${bugId}/transition`, {
        method: "POST",
        cookie: devCookie,
        body: { to: "VERIFIED" },
      }),
      { params: Promise.resolve({ id: bugId }) },
    );
    expect(devVerify.status).toBe(403);

    const qaVerify = await transitionRoute.POST(
      request(`/api/bugs/${bugId}/transition`, {
        method: "POST",
        cookie: qaCookie,
        body: { to: "VERIFIED", comment: "Verified on staging build 1.4.3." },
      }),
      { params: Promise.resolve({ id: bugId }) },
    );
    expect(qaVerify.status).toBe(200);
  });

  it("records transition comments and free-form comments", async () => {
    const response = await commentsRoute.POST(
      request(`/api/bugs/${bugId}/comments`, {
        method: "POST",
        cookie: devCookie,
        body: { body: "Root cause was the discount reducer dropping the shipping line." },
      }),
      { params: Promise.resolve({ id: bugId }) },
    );
    expect(response.status).toBe(201);

    const comments = await prisma.comment.findMany({ where: { bugId } });
    // triage comment + verify comment + free-form comment
    expect(comments.length).toBeGreaterThanOrEqual(3);
    expect(comments.some((comment) => comment.body.includes("TRIAGED"))).toBe(true);
  });
});

describe("test management", () => {
  it("only ADMIN/QA can create test cases", async () => {
    const payload = {
      code: "TC-001",
      title: "Promo code keeps shipping in the total",
      preconditions: "Cart subtotal at least $50.",
      steps: "1. Apply SAVE10 at checkout.\n2. Check the total.",
      expectedResult: "Total = subtotal − 10% + shipping.",
      projectId,
    };

    const forbiddenResponse = await testCasesRoute.POST(
      request("/api/test-cases", { method: "POST", cookie: devCookie, body: payload }),
    );
    expect(forbiddenResponse.status).toBe(403);

    const created = await testCasesRoute.POST(
      request("/api/test-cases", { method: "POST", cookie: qaCookie, body: payload }),
    );
    expect(created.status).toBe(201);
    testCaseId = (await created.json()).testCase.id;

    const duplicate = await testCasesRoute.POST(
      request("/api/test-cases", { method: "POST", cookie: qaCookie, body: payload }),
    );
    expect(duplicate.status).toBe(409);
  });

  it("records executions, optionally linked to a bug", async () => {
    const fail = await executionsRoute.POST(
      request(`/api/test-cases/${testCaseId}/executions`, {
        method: "POST",
        cookie: qaCookie,
        body: { result: "FAIL", notes: "Shipping missing from total.", linkedBugId: bugId },
      }),
      { params: Promise.resolve({ id: testCaseId }) },
    );
    expect(fail.status).toBe(201);
    const failData = await fail.json();
    expect(failData.execution.linkedBug.id).toBe(bugId);

    const pass = await executionsRoute.POST(
      request(`/api/test-cases/${testCaseId}/executions`, {
        method: "POST",
        cookie: qaCookie,
        body: { result: "PASS", notes: "Fixed in build 1.4.3." },
      }),
      { params: Promise.resolve({ id: testCaseId }) },
    );
    expect(pass.status).toBe(201);
  });

  it("dashboard aggregates bugs and pass rate", async () => {
    const response = await dashboardRoute.GET(request("/api/dashboard", { cookie: qaCookie }));
    expect(response.status).toBe(200);
    const { dashboard } = await response.json();
    expect(dashboard.totalBugs).toBe(1);
    expect(dashboard.bugsByStatus.VERIFIED).toBe(1);
    expect(dashboard.bugsBySeverity.CRITICAL).toBe(1);
    expect(dashboard.testCases).toMatchObject({ active: 1, executed: 1, passed: 1, passRate: 100 });
  });
});
