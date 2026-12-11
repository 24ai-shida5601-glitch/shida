import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "DOCTOR" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Unauthorized. Doctor access required." }, { status: 401 });
  }

  try {
    const { appointmentId, diagnosis, notes, treatmentPlan, medication, dosage, frequency, followUpDate } =
      await req.json();

    if (!appointmentId || !diagnosis) {
      return NextResponse.json({ error: "Appointment ID and diagnosis are required." }, { status: 400 });
    }

    const app = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { doctor: true },
    });
    if (!app) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.appointment.update({
        where: { id: appointmentId },
        data: { status: "COMPLETED" },
      });

      const consultation = await tx.consultation.upsert({
        where: { appointmentId },
        update: { diagnosis, notes: notes || "", endedAt: new Date() },
        create: {
          appointmentId,
          doctorId: app.doctorId,
          diagnosis,
          notes: notes || "",
          endedAt: new Date(),
        },
      });

      const visitSummary = await tx.visitSummary.upsert({
        where: { appointmentId },
        update: {
          diagnosis,
          treatmentPlan: treatmentPlan || notes || "Follow prescribed care.",
          followUpDate: followUpDate ? new Date(followUpDate) : null,
        },
        create: {
          appointmentId,
          patientId: app.patientId,
          doctorId: app.doctorId,
          diagnosis,
          treatmentPlan: treatmentPlan || notes || "Follow prescribed care.",
          instructions: notes || null,
          followUpDate: followUpDate ? new Date(followUpDate) : null,
        },
      });

      await tx.medicalHistory.create({
        data: {
          patientId: app.patientId,
          condition: diagnosis,
          diagnosedAt: new Date(),
          notes: notes || null,
          status: "ACTIVE",
        },
      });

      if (medication) {
        await tx.prescription.create({
          data: {
            patientId: app.patientId,
            doctorId: app.doctorId,
            medication,
            dosage: dosage || "1 tablet",
            frequency: frequency || "Once daily",
            durationDays: 7,
            instructions: notes || null,
          },
        });
      }

      if (followUpDate) {
        await tx.followUp.create({
          data: {
            patientId: app.patientId,
            doctorId: app.doctorId,
            scheduledDate: new Date(followUpDate),
            reason: diagnosis,
            status: "PENDING",
          },
        });
      }

      return { consultation, visitSummary };
    });

    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (err) {
    console.error("Complete consultation error:", err);
    return NextResponse.json({ error: "Failed to complete consultation." }, { status: 500 });
  }
}
