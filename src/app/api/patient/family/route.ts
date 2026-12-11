import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const memberSchema = z.object({
  name: z.string().trim().min(2, "Full name is required.").max(100),
  relationship: z.string().min(1),
  age: z.number().int().min(0).max(120).optional(),
  bloodGroup: z.string().min(1),
});

function dobFromAge(age?: number): Date | null {
  if (typeof age !== "number" || Number.isNaN(age)) return null;
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  return d;
}

function ageFromDob(dob: Date | null): number | null {
  if (!dob) return null;
  const diff = Date.now() - dob.getTime();
  return Math.max(0, Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000)));
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    if (!patient) return NextResponse.json({ familyMembers: [] });

    const members = await prisma.familyMember.findMany({
      where: { patientId: patient.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      familyMembers: members.map((m) => ({
        id: m.id,
        name: m.name,
        relationship: m.relationship,
        age: ageFromDob(m.dateOfBirth),
        bloodGroup: m.bloodGroup || "O+",
        allergies: m.allergies || "None",
      })),
    });
  } catch (err) {
    console.error("Fetch family error:", err);
    return NextResponse.json({ error: "Failed to load family members." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = memberSchema.safeParse({
      ...body,
      age: body.age !== undefined && body.age !== "" ? Number(body.age) : undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input." }, { status: 400 });
    }

    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    if (!patient) return NextResponse.json({ error: "Patient profile not found." }, { status: 404 });

    const created = await prisma.familyMember.create({
      data: {
        patientId: patient.id,
        name: parsed.data.name,
        relationship: parsed.data.relationship,
        dateOfBirth: dobFromAge(parsed.data.age),
        bloodGroup: parsed.data.bloodGroup,
        consentGiven: true,
      },
    });

    return NextResponse.json(
      {
        familyMember: {
          id: created.id,
          name: created.name,
          relationship: created.relationship,
          age: parsed.data.age ?? null,
          bloodGroup: created.bloodGroup,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create family error:", err);
    return NextResponse.json({ error: "Failed to add family member." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { id, name, relationship, age, bloodGroup } = body;
    if (!id) return NextResponse.json({ error: "Member ID is required." }, { status: 400 });

    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    const existing = await prisma.familyMember.findUnique({ where: { id } });
    if (!existing || !patient || existing.patientId !== patient.id) {
      return NextResponse.json({ error: "Family member not found." }, { status: 404 });
    }

    const updated = await prisma.familyMember.update({
      where: { id },
      data: {
        ...(name ? { name: String(name).trim() } : {}),
        ...(relationship ? { relationship } : {}),
        ...(bloodGroup ? { bloodGroup } : {}),
        ...(age !== undefined && age !== "" ? { dateOfBirth: dobFromAge(Number(age)) } : {}),
      },
    });

    return NextResponse.json({ familyMember: updated });
  } catch (err) {
    console.error("Update family error:", err);
    return NextResponse.json({ error: "Failed to update family member." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Member ID is required." }, { status: 400 });

    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    const existing = await prisma.familyMember.findUnique({ where: { id } });
    if (!existing || !patient || existing.patientId !== patient.id) {
      return NextResponse.json({ error: "Family member not found." }, { status: 404 });
    }

    await prisma.familyMember.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete family error:", err);
    return NextResponse.json({ error: "Failed to delete family member." }, { status: 500 });
  }
}
