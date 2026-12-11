import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, getDashboardPathForRole, verifyPassword } from "@/lib/auth";
import { DEMO_USERS } from "@/lib/demo-store";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format." }, { status: 400 });
    }

    const { email, password } = parsed.data;

    let sessionUser = null;

    try {
      const dbUser = await prisma.user.findUnique({ where: { email } });
      if (dbUser && (await verifyPassword(password, dbUser.passwordHash))) {
        sessionUser = {
          id: dbUser.id,
          email: dbUser.email,
          name: dbUser.name,
          role: dbUser.role,
          language: dbUser.language,
        };
      }
    } catch {
      // Fallback to demo users when PostgreSQL is offline
      const demoUser = DEMO_USERS[email];
      if (demoUser && password === "SmartCare@2026") {
        sessionUser = demoUser;
      }
    }

    if (!sessionUser) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const token = await createSessionToken(sessionUser);
    const res = NextResponse.json({
      user: sessionUser,
      redirectTo: getDashboardPathForRole(sessionUser.role),
    });

    res.cookies.set("smartcare_session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
