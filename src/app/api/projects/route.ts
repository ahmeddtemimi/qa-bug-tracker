import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole, requireUser } from "@/lib/auth";
import { conflict, handleApiError, readJsonBody } from "@/lib/errors";
import { createProjectSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    await requireUser(request);
    const projects = await prisma.project.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { bugs: true, testCases: true } } },
    });
    return NextResponse.json({ projects });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    requireRole(user, ["ADMIN", "QA"]);
    const input = createProjectSchema.parse(await readJsonBody(request));

    const existing = await prisma.project.findUnique({ where: { key: input.key } });
    if (existing) throw conflict(`A project with key ${input.key} already exists`);

    const project = await prisma.project.create({ data: input });
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
