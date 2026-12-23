import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { OPEN_BUG_STATUSES } from "@/lib/bug-lifecycle";
import { handleApiError } from "@/lib/errors";

/**
 * QA dashboard aggregates: bugs by status/severity, open-bug count,
 * test execution pass rate (latest execution per test case), recent activity.
 */
export async function GET(request: Request) {
  try {
    await requireUser(request);

    const [bugsByStatus, bugsBySeverity, openBugs, totalBugs, testCases, recentBugs, recentExecutions] =
      await Promise.all([
        prisma.bug.groupBy({ by: ["status"], _count: { _all: true } }),
        prisma.bug.groupBy({ by: ["severity"], _count: { _all: true } }),
        prisma.bug.count({ where: { status: { in: [...OPEN_BUG_STATUSES] } } }),
        prisma.bug.count(),
        prisma.testCase.findMany({
          select: {
            id: true,
            status: true,
            executions: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { result: true },
            },
          },
        }),
        prisma.bug.findMany({
          orderBy: { updatedAt: "desc" },
          take: 5,
          select: {
            id: true,
            title: true,
            status: true,
            severity: true,
            updatedAt: true,
            project: { select: { key: true } },
            assignee: { select: { name: true } },
          },
        }),
        prisma.testExecution.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            result: true,
            createdAt: true,
            testCase: { select: { id: true, code: true, title: true } },
            executedBy: { select: { name: true } },
          },
        }),
      ]);

    const activeCases = testCases.filter((tc) => tc.status === "ACTIVE");
    const latestResults = activeCases
      .map((tc) => tc.executions[0]?.result)
      .filter((result): result is string => Boolean(result));
    const passed = latestResults.filter((result) => result === "PASS").length;
    const passRate =
      latestResults.length > 0 ? Math.round((passed / latestResults.length) * 100) : null;

    return NextResponse.json({
      dashboard: {
        totalBugs,
        openBugs,
        bugsByStatus: Object.fromEntries(bugsByStatus.map((row) => [row.status, row._count._all])),
        bugsBySeverity: Object.fromEntries(
          bugsBySeverity.map((row) => [row.severity, row._count._all]),
        ),
        testCases: {
          total: testCases.length,
          active: activeCases.length,
          executed: latestResults.length,
          passed,
          passRate,
        },
        recentBugs,
        recentExecutions,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
