import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createAppointmentSafe } from "@/services/appointment.service";

const bookSchema = z.object({
  doctorId: z.string().min(1, "Please select a doctor."),
  departmentId: z.string().min(1, "Please select a department."),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date is required."),
  timeSlot: z.string().min(1, "Please select a time slot."),
  type: z.enum(["GENERAL", "FOLLOW_UP", "EMERGENCY", "SPECIALIST"]).default("GENERAL"),
  symptoms: z
    .string()
    .trim()
    .max(500, "Symptoms description cannot exceed 500 characters.")
    .optional()
    .default(""),
  familyMemberId: z.string().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
  }

  try {
    const whereClause =
      session.role === "PATIENT"
        ? { patient: { userId: session.id } }
        : session.role === "DOCTOR"
        ? { doctor: { userId: session.id } }
        : {};

    const appointments = await prisma.appointment.findMany({
      where: whereClause,
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        department: true,
        familyMember: true,
      },
      orderBy: [{ createdAt: "desc" }],
    });

    const formatted = appointments.map((a) => ({
      id: a.id,
      appointmentCode: a.appointmentCode,
      patientId: a.patientId,
      patientName: a.familyMember ? a.familyMember.name : a.patient.user.name,
      relationship: a.familyMember?.relationship || null,
      doctorId: a.doctorId,
      doctorName: a.doctor.user.name,
      departmentId: a.departmentId,
      departmentName: a.department.name,
      appointmentDate: a.appointmentDate.toISOString().split("T")[0],
      timeSlot: a.timeSlot,
      type: a.type,
      status: a.status,
      symptoms: a.symptoms || "",
      consultationFee: a.consultationFee,
      createdAt: a.createdAt.toISOString(),
      noShowRisk: (a.noShowRisk as "LOW" | "MEDIUM" | "HIGH") || "LOW",
      estimatedWaitMin: a.estimatedWaitMin || 15,
    }));

    return NextResponse.json({ appointments: formatted });
  } catch (err) {
    console.error("Fetch appointments error:", err);
    return NextResponse.json({ error: "Failed to load appointments." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Session expired. Please sign in again." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = bookSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Invalid appointment details.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const created = await createAppointmentSafe({
      userId: session.id,
      ...parsed.data,
    });

    return NextResponse.json(
      {
        appointment: {
          id: created.id,
          appointmentCode: created.appointmentCode,
          patientName: created.familyMember ? created.familyMember.name : created.patient.user.name,
          relationship: created.familyMember?.relationship || null,
          doctorName: created.doctor.user.name,
          departmentName: created.department.name,
          appointmentDate: created.appointmentDate.toISOString().split("T")[0],
          timeSlot: created.timeSlot,
          type: created.type,
          status: created.status,
          consultationFee: created.consultationFee,
          roomNumber: created.doctor.roomNumber,
        },
        appointmentCode: created.appointmentCode,
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Booking failed.";
    if (msg.startsWith("SLOT_TAKEN:")) {
      return NextResponse.json({ error: msg.replace("SLOT_TAKEN: ", "") }, { status: 409 });
    }
    if (msg.startsWith("PAST_DATE:") || msg.startsWith("INVALID_DEPARTMENT:")) {
      return NextResponse.json({ error: msg.split(": ")[1] }, { status: 400 });
    }
    if (msg.startsWith("DOCTOR_UNAVAILABLE:") || msg.startsWith("PATIENT_NOT_FOUND:")) {
      return NextResponse.json({ error: msg.split(": ")[1] }, { status: 404 });
    }
    console.error("Book appointment error:", err);
    return NextResponse.json({ error: "Booking failed. Please try again." }, { status: 500 });
  }
}
