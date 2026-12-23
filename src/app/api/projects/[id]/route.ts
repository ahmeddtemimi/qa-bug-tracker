import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handleApiError, notFound } from "@/lib/errors";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser(request);
    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: { _count: { select: { bugs: true, testCases: true } } },
    });
    if (!project) throw notFound("Project");
    return NextResponse.json({ project });
  } catch (error) {
    return handleApiError(error);
  }
}
