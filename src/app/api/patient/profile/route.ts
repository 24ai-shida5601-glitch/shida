import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      include: { patient: true },
    });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

    return NextResponse.json({
      profile: {
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        language: user.language || "en",
        avatarUrl: user.avatarUrl || "",
        bloodGroup: user.patient?.bloodGroup || "",
        emergencyContact: user.patient?.emergencyContact || "",
        address: user.patient?.address || "",
        dateOfBirth: user.patient?.dateOfBirth ? user.patient.dateOfBirth.toISOString().split("T")[0] : "",
        gender: user.patient?.gender || "",
      },
    });
  } catch (err) {
    console.error("Fetch profile error:", err);
    return NextResponse.json({ error: "Failed to load profile." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { name, phone, avatarUrl, language, bloodGroup, emergencyContact, address, dateOfBirth, gender } = body;

    if (language && (language === "en" || language === "kn" || language === "ml") && !name) {
      await prisma.user.update({
        where: { id: session.id },
        data: { language },
      });
      return NextResponse.json({ success: true, language });
    }

    if (!name || String(name).trim().length < 2) {
      return NextResponse.json({ error: "Full name must be at least 2 characters." }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: session.id },
      data: {
        name: String(name).trim(),
        phone: phone ? String(phone).trim() : null,
        avatarUrl: avatarUrl ? String(avatarUrl).trim() : null,
        patient: {
          upsert: {
            create: {
              bloodGroup: bloodGroup || null,
              emergencyContact: emergencyContact || null,
              address: address || null,
              dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
              gender: gender || null,
            },
            update: {
              bloodGroup: bloodGroup || null,
              emergencyContact: emergencyContact || null,
              address: address || null,
              dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
              gender: gender || null,
            },
          },
        },
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Update profile error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
