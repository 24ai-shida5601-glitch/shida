import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const { status, appointmentDate, timeSlot, cancellationReason } = body;

  try {
    const existing = await prisma.appointment.findUnique({
      where: { id },
      include: { patient: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }

    // Strict ownership check for patients
    if (session.role === "PATIENT" && existing.patient.userId !== session.id) {
      return NextResponse.json({ error: "Forbidden. You can only manage your own appointments." }, { status: 403 });
    }

    if (status === "CANCELLED") {
      if (existing.status === "COMPLETED") {
        return NextResponse.json({ error: "Completed appointments cannot be cancelled." }, { status: 400 });
      }
      const updated = await prisma.appointment.update({
        where: { id },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
          cancellationReason: cancellationReason || "Cancelled by patient",
        },
      });
      return NextResponse.json({ appointment: updated });
    }

    // Reschedule to an earlier/new slot
    if (appointmentDate && timeSlot) {
      if (existing.status === "CANCELLED" || existing.status === "COMPLETED") {
        return NextResponse.json(
          { error: "Cancelled or completed appointments cannot be rescheduled." },
          { status: 400 }
        );
      }

      const dateObj = new Date(`${appointmentDate}T00:00:00.000Z`);
      const todayStr = new Date().toISOString().split("T")[0];
      if (appointmentDate < todayStr) {
        return NextResponse.json({ error: "Cannot reschedule to a past date." }, { status: 400 });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const conflict = await tx.appointment.findFirst({
          where: {
            doctorId: existing.doctorId,
            appointmentDate: dateObj,
            timeSlot,
            status: { notIn: ["CANCELLED", "NO_SHOW"] },
            id: { not: id },
          },
        });

        if (conflict) {
          throw new Error("SLOT_CONFLICT");
        }

        return tx.appointment.update({
          where: { id },
          data: {
            appointmentDate: dateObj,
            timeSlot,
            status: "CONFIRMED",
          },
        });
      });

      return NextResponse.json({ appointment: updated });
    }

    // Staff-only status updates (CHECKED_IN, IN_CONSULTATION, COMPLETED, NO_SHOW)
    if (status && session.role === "PATIENT") {
      return NextResponse.json({ error: "Only hospital staff can update this status." }, { status: 403 });
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(status === "CHECKED_IN" ? { checkedInAt: new Date() } : {}),
      },
    });

    if (status === "CHECKED_IN") {
      const lastToken = await prisma.patientQueue.findFirst({
        orderBy: { tokenNumber: "desc" },
        select: { tokenNumber: true },
      });
      const nextToken = (lastToken?.tokenNumber ?? 100) + 1;
      await prisma.patientQueue.upsert({
        where: { appointmentId: id },
        update: { stage: "WAITING_AREA" },
        create: {
          appointmentId: id,
          patientId: existing.patientId,
          tokenNumber: nextToken,
          stage: "WAITING_AREA",
          estimatedWait: 15,
        },
      });
    }

    return NextResponse.json({ appointment: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "SLOT_CONFLICT") {
      return NextResponse.json({ error: "Selected slot is no longer available." }, { status: 409 });
    }
    console.error("Update appointment error:", err);
    return NextResponse.json({ error: "Failed to update appointment." }, { status: 500 });
  }
}
