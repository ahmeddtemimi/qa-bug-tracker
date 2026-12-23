import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole, requireUser } from "@/lib/auth";
import { handleApiError, notFound, readJsonBody } from "@/lib/errors";
import { updateTestCaseSchema } from "@/lib/validation";

const testCaseDetailInclude = {
  project: { select: { id: true, name: true, key: true } },
  author: { select: { id: true, name: true, email: true, role: true } },
  executions: {
    orderBy: { createdAt: "desc" as const },
    include: {
      executedBy: { select: { id: true, name: true, role: true } },
      linkedBug: { select: { id: true, title: true, status: true, severity: true } },
    },
  },
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser(request);
    const { id } = await params;
    const testCase = await prisma.testCase.findUnique({
      where: { id },
      include: testCaseDetailInclude,
    });
    if (!testCase) throw notFound("Test case");
    return NextResponse.json({ testCase });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser(request);
    requireRole(user, ["ADMIN", "QA"]);
    const { id } = await params;
    const input = updateTestCaseSchema.parse(await readJsonBody(request));

    const existing = await prisma.testCase.findUnique({ where: { id } });
    if (!existing) throw notFound("Test case");

    const testCase = await prisma.testCase.update({
      where: { id },
      data: input,
      include: testCaseDetailInclude,
    });
    return NextResponse.json({ testCase });
  } catch (error) {
    return handleApiError(error);
  }
}
