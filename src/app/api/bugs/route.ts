import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, handleApiError, readJsonBody } from "@/lib/errors";
import { bugListQuerySchema, createBugSchema } from "@/lib/validation";

const bugInclude = {
  project: { select: { id: true, name: true, key: true } },
  reporter: { select: { id: true, name: true, email: true, role: true } },
  assignee: { select: { id: true, name: true, email: true, role: true } },
  _count: { select: { comments: true } },
} satisfies Prisma.BugInclude;

export async function GET(request: Request) {
  try {
    await requireUser(request);
    const url = new URL(request.url);
    const query = bugListQuerySchema.parse(
      Object.fromEntries(url.searchParams.entries()),
    );

    const where: Prisma.BugWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.severity ? { severity: query.severity } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.assigneeId ? { assigneeId: query.assigneeId } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search } },
              { description: { contains: query.search } },
            ],
          }
        : {}),
    };

    const bugs = await prisma.bug.findMany({
      where,
      include: bugInclude,
      orderBy: { updatedAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ bugs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const input = createBugSchema.parse(await readJsonBody(request));

    const project = await prisma.project.findUnique({ where: { id: input.projectId } });
    if (!project) throw badRequest("Project does not exist");

    if (input.assigneeId) {
      const assignee = await prisma.user.findUnique({ where: { id: input.assigneeId } });
      if (!assignee) throw badRequest("Assignee does not exist");
    }

    const bug = await prisma.bug.create({
      data: { ...input, assigneeId: input.assigneeId ?? null, reporterId: user.id },
      include: bugInclude,
    });
    return NextResponse.json({ bug }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
