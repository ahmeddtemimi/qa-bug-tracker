import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, handleApiError, notFound, readJsonBody } from "@/lib/errors";
import { updateBugSchema } from "@/lib/validation";

const bugDetailInclude = {
  project: { select: { id: true, name: true, key: true } },
  reporter: { select: { id: true, name: true, email: true, role: true } },
  assignee: { select: { id: true, name: true, email: true, role: true } },
  comments: {
    orderBy: { createdAt: "asc" as const },
    include: { author: { select: { id: true, name: true, role: true } } },
  },
  linkedExecutions: {
    orderBy: { createdAt: "desc" as const },
    include: {
      testCase: { select: { id: true, code: true, title: true } },
      executedBy: { select: { id: true, name: true } },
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
    const bug = await prisma.bug.findUnique({ where: { id }, include: bugDetailInclude });
    if (!bug) throw notFound("Bug");
    return NextResponse.json({ bug });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser(request);
    const { id } = await params;
    const input = updateBugSchema.parse(await readJsonBody(request));

    const existing = await prisma.bug.findUnique({ where: { id } });
    if (!existing) throw notFound("Bug");

    if (input.assigneeId) {
      const assignee = await prisma.user.findUnique({ where: { id: input.assigneeId } });
      if (!assignee) throw badRequest("Assignee does not exist");
    }

    const bug = await prisma.bug.update({
      where: { id },
      data: input,
      include: bugDetailInclude,
    });
    return NextResponse.json({ bug });
  } catch (error) {
    return handleApiError(error);
  }
}
