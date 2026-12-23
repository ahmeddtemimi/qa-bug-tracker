import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole, requireUser } from "@/lib/auth";
import { badRequest, handleApiError, notFound, readJsonBody } from "@/lib/errors";
import { createExecutionSchema } from "@/lib/validation";

/** Record a test execution (PASS / FAIL / BLOCKED), optionally linked to a bug. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser(request);
    requireRole(user, ["ADMIN", "QA"]);
    const { id } = await params;
    const input = createExecutionSchema.parse(await readJsonBody(request));

    const testCase = await prisma.testCase.findUnique({ where: { id } });
    if (!testCase) throw notFound("Test case");

    if (input.linkedBugId) {
      const bug = await prisma.bug.findUnique({ where: { id: input.linkedBugId } });
      if (!bug) throw badRequest("Linked bug does not exist");
    }

    const execution = await prisma.testExecution.create({
      data: {
        result: input.result,
        notes: input.notes,
        testCaseId: id,
        executedById: user.id,
        linkedBugId: input.linkedBugId ?? null,
      },
      include: {
        executedBy: { select: { id: true, name: true, role: true } },
        linkedBug: { select: { id: true, title: true, status: true, severity: true } },
      },
    });
    return NextResponse.json({ execution }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
