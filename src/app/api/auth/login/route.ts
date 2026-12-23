import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  createSessionToken,
  sessionCookieHeader,
  verifyPassword,
  type SessionUser,
} from "@/lib/auth";
import { handleApiError, readJsonBody, unauthorized } from "@/lib/errors";
import { loginSchema } from "@/lib/validation";
import type { Role } from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await readJsonBody(request));
    const user = await prisma.user.findUnique({ where: { email: input.email } });

    // Same generic error whether the email exists or the password is wrong,
    // so the endpoint cannot be used to enumerate accounts.
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw unauthorized("Invalid email or password");
    }

    const sessionUser: SessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as Role,
    };
    const token = await createSessionToken(sessionUser);
    return NextResponse.json(
      { user: sessionUser },
      { headers: { "Set-Cookie": sessionCookieHeader(token) } },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
