import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: session.id },
      include: {
        medicalHistories: { orderBy: { diagnosedAt: "desc" } },
        medicalRecords: { orderBy: { recordedAt: "desc" } },
        prescriptions: {
          orderBy: { prescribedAt: "desc" },
          include: { doctor: { include: { user: true, department: true } } },
        },
      },
    });

    if (!patient) {
      return NextResponse.json({
        allergies: "None recorded",
        chronicConditions: "None recorded",
        histories: [],
        records: [],
        prescriptions: [],
      });
    }

    return NextResponse.json({
      patientName: session.name,
      allergies: patient.allergies || "None recorded",
      chronicConditions: patient.chronicConditions || "None recorded",
      histories: patient.medicalHistories.map((h) => ({
        id: h.id,
        condition: h.condition,
        diagnosedAt: h.diagnosedAt.toISOString().split("T")[0],
        notes: h.notes || "",
        status: h.status,
      })),
      records: patient.medicalRecords.map((r) => ({
        id: r.id,
        title: r.title,
        recordType: r.recordType,
        summary: r.summary || "",
        recordedAt: r.recordedAt.toISOString().split("T")[0],
      })),
      prescriptions: patient.prescriptions.map((p) => ({
        id: p.id,
        medication: p.medication,
        dosage: p.dosage,
        frequency: p.frequency,
        durationDays: p.durationDays,
        instructions: p.instructions || "",
        doctorName: p.doctor.user.name,
        departmentName: p.doctor.department.name,
        prescribedAt: p.prescribedAt.toISOString().split("T")[0],
      })),
    });
  } catch (err) {
    console.error("Medical history fetch error:", err);
    return NextResponse.json({ error: "Failed to load medical history." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { diagnosis, doctorName, department, consultationDate, bp, pulse, temp, notes } = body;
    if (!diagnosis || String(diagnosis).trim().length < 2) {
      return NextResponse.json({ error: "Diagnosis is required." }, { status: 400 });
    }

    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    if (!patient) return NextResponse.json({ error: "Patient profile not found." }, { status: 404 });

    const vitalsSummary = [
      bp ? `BP: ${bp}` : "",
      pulse ? `Pulse: ${pulse}` : "",
      temp ? `Temp: ${temp}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const summary = [
      doctorName ? `Doctor: ${doctorName}` : "",
      department ? `Dept: ${department}` : "",
      vitalsSummary,
      notes ? `Notes: ${notes}` : "",
    ]
      .filter(Boolean)
      .join(" • ");

    const recDate = consultationDate ? new Date(consultationDate) : new Date();

    const [record] = await Promise.all([
      prisma.medicalRecord.create({
        data: {
          patientId: patient.id,
          title: String(diagnosis).trim(),
          recordType: "CONSULTATION",
          summary,
          recordedAt: recDate,
        },
      }),
      prisma.medicalHistory.create({
        data: {
          patientId: patient.id,
          condition: String(diagnosis).trim(),
          diagnosedAt: recDate,
          notes: summary,
          status: "ACTIVE",
        },
      }),
    ]);

    return NextResponse.json({ record }, { status: 201 });
  } catch (err) {
    console.error("Add medical record error:", err);
    return NextResponse.json({ error: "Failed to save medical record." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { allergies, chronicConditions } = await req.json();
    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    if (!patient) return NextResponse.json({ error: "Patient profile not found." }, { status: 404 });

    const updated = await prisma.patient.update({
      where: { id: patient.id },
      data: {
        ...(allergies !== undefined ? { allergies: String(allergies).trim() } : {}),
        ...(chronicConditions !== undefined ? { chronicConditions: String(chronicConditions).trim() } : {}),
      },
    });

    return NextResponse.json({ allergies: updated.allergies, chronicConditions: updated.chronicConditions });
  } catch (err) {
    console.error("Update allergies error:", err);
    return NextResponse.json({ error: "Failed to update medical profile." }, { status: 500 });
  }
}
