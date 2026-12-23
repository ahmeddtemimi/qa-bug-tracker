import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { checkTransition } from "@/lib/bug-lifecycle";
import {
  badRequest,
  forbidden,
  handleApiError,
  notFound,
  readJsonBody,
} from "@/lib/errors";
import { transitionBugSchema } from "@/lib/validation";
import type { BugStatus } from "@/lib/constants";

/**
 * Move a bug through its lifecycle. The state machine and role rules live in
 * src/lib/bug-lifecycle.ts; an optional comment is recorded with the change.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser(request);
    const { id } = await params;
    const input = transitionBugSchema.parse(await readJsonBody(request));

    const bug = await prisma.bug.findUnique({ where: { id } });
    if (!bug) throw notFound("Bug");

    const check = checkTransition(bug.status as BugStatus, input.to, user.role);
    if (!check.ok) {
      throw check.reason === "FORBIDDEN_ROLE"
        ? forbidden(check.message)
        : badRequest(check.message);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.bug.update({
        where: { id },
        data: { status: input.to },
        include: {
          project: { select: { id: true, name: true, key: true } },
          reporter: { select: { id: true, name: true, email: true, role: true } },
          assignee: { select: { id: true, name: true, email: true, role: true } },
        },
      });
      await tx.comment.create({
        data: {
          bugId: id,
          authorId: user.id,
          body: input.comment?.trim()
            ? `Status changed ${bug.status} → ${input.to}. ${input.comment.trim()}`
            : `Status changed ${bug.status} → ${input.to}.`,
        },
      });
      return result;
    });

    return NextResponse.json({ bug: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
