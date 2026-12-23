import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handleApiError, notFound, readJsonBody } from "@/lib/errors";
import { createCommentSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser(request);
    const { id } = await params;
    const input = createCommentSchema.parse(await readJsonBody(request));

    const bug = await prisma.bug.findUnique({ where: { id } });
    if (!bug) throw notFound("Bug");

    const comment = await prisma.comment.create({
      data: { body: input.body, bugId: id, authorId: user.id },
      include: { author: { select: { id: true, name: true, role: true } } },
    });
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
