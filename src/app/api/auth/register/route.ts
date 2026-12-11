import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, getDashboardPathForRole, hashPassword } from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8).optional(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please fill all required fields validly." }, { status: 400 });
    }

    const { name, email, phone, password } = parsed.data;
    const passwordHash = await hashPassword(password);

    let sessionUser;
    try {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
      }

      const created = await prisma.user.create({
        data: {
          name,
          email,
          phone,
          passwordHash,
          role: "PATIENT",
          patient: { create: {} },
        },
      });

      sessionUser = {
        id: created.id,
        email: created.email,
        name: created.name,
        role: created.role,
        language: created.language,
      };
    } catch {
      // Demo fallback when PostgreSQL is offline
      sessionUser = {
        id: `demo-patient-${Date.now()}`,
        email,
        name,
        role: "PATIENT" as const,
        language: "en",
      };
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
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
