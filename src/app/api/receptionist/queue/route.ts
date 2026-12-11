import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword } from "@/lib/auth";
import { generateAppointmentCode } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "RECEPTIONIST" && session.role !== "ADMIN" && session.role !== "DOCTOR")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const doctorId = req.nextUrl.searchParams.get("doctorId");

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const appointments = await prisma.appointment.findMany({
      where: {
        ...(doctorId ? { doctorId } : {}),
        status: { in: ["CONFIRMED", "CHECKED_IN", "IN_CONSULTATION"] },
      },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        department: true,
        queueEntry: true,
      },
      orderBy: [{ appointmentDate: "asc" }, { timeSlot: "asc" }],
    });

    const queue = appointments.map((a, idx) => {
      const avgMins = a.doctor.consultationMins || 20;
      const ahead = appointments.filter(
        (other, oIdx) => other.doctorId === a.doctorId && oIdx < idx
      ).length;
      return {
        id: a.id,
        appointmentCode: a.appointmentCode,
        tokenNumber: a.queueEntry?.tokenNumber ? `#${a.queueEntry.tokenNumber}` : a.appointmentCode,
        patientName: a.patient.user.name,
        doctorId: a.doctorId,
        doctorName: a.doctor.user.name,
        departmentName: a.department.name,
        timeSlot: a.timeSlot,
        status: a.status,
        estimatedWaitMins: a.status === "IN_CONSULTATION" ? 0 : ahead * avgMins,
      };
    });

    return NextResponse.json({ queue });
  } catch (err) {
    console.error("Receptionist queue error:", err);
    return NextResponse.json({ error: "Failed to load queue." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "RECEPTIONIST" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { patientName, phone, doctorId, departmentId, symptoms } = await req.json();
    if (!patientName || !doctorId || !departmentId) {
      return NextResponse.json({ error: "Patient name, doctor, and department are required." }, { status: 400 });
    }

    const email = `walkin.${Date.now()}@smartcare.health`;
    const passwordHash = await hashPassword("SmartCare@2026");

    const user = await prisma.user.create({
      data: {
        name: String(patientName).trim(),
        email,
        phone: phone || null,
        passwordHash,
        role: "PATIENT",
        patient: { create: {} },
      },
      include: { patient: true },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nowTime = `${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`;

    const lastToken = await prisma.patientQueue.findFirst({
      orderBy: { tokenNumber: "desc" },
      select: { tokenNumber: true },
    });
    const nextToken = (lastToken?.tokenNumber ?? 100) + 1;

    const appointment = await prisma.appointment.create({
      data: {
        appointmentCode: generateAppointmentCode(),
        patientId: user.patient!.id,
        doctorId,
        departmentId,
        appointmentDate: today,
        timeSlot: nowTime,
        type: "GENERAL",
        status: "CHECKED_IN",
        symptoms: symptoms || "Walk-in consultation",
        checkedInAt: new Date(),
        queueEntry: {
          create: {
            patientId: user.patient!.id,
            tokenNumber: nextToken,
            stage: "WAITING_AREA",
            estimatedWait: 20,
          },
        },
      },
    });

    return NextResponse.json({ appointment, tokenNumber: `#${nextToken}` }, { status: 201 });
  } catch (err) {
    console.error("Walk-in registration error:", err);
    return NextResponse.json({ error: "Failed to add walk-in patient." }, { status: 500 });
  }
}
