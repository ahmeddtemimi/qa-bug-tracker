import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireRole, requireUser } from "@/lib/auth";
import { badRequest, conflict, handleApiError, readJsonBody } from "@/lib/errors";
import { createTestCaseSchema, testCaseListQuerySchema } from "@/lib/validation";

const testCaseInclude = {
  project: { select: { id: true, name: true, key: true } },
  author: { select: { id: true, name: true, email: true, role: true } },
  executions: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
    select: { id: true, result: true, createdAt: true },
  },
  _count: { select: { executions: true } },
} satisfies Prisma.TestCaseInclude;

export async function GET(request: Request) {
  try {
    await requireUser(request);
    const url = new URL(request.url);
    const query = testCaseListQuerySchema.parse(
      Object.fromEntries(url.searchParams.entries()),
    );

    const where: Prisma.TestCaseWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search } },
              { code: { contains: query.search } },
            ],
          }
        : {}),
    };

    const testCases = await prisma.testCase.findMany({
      where,
      include: testCaseInclude,
      orderBy: { code: "asc" },
      take: 200,
    });
    return NextResponse.json({ testCases });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    requireRole(user, ["ADMIN", "QA"]);
    const input = createTestCaseSchema.parse(await readJsonBody(request));

    const project = await prisma.project.findUnique({ where: { id: input.projectId } });
    if (!project) throw badRequest("Project does not exist");

    const existing = await prisma.testCase.findUnique({ where: { code: input.code } });
    if (existing) throw conflict(`A test case with code ${input.code} already exists`);

    const testCase = await prisma.testCase.create({
      data: { ...input, authorId: user.id },
      include: testCaseInclude,
    });
    return NextResponse.json({ testCase }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
