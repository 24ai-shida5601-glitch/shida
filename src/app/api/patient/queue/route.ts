import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
  }

  const requestedAppId = req.nextUrl.searchParams.get("appointmentId");

  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: session.id },
    });

    if (!patient) {
      return NextResponse.json({ hasAppointment: false, message: "No patient profile found." });
    }

    const allActive = await prisma.appointment.findMany({
      where: {
        patientId: patient.id,
        status: { in: ["CHECKED_IN", "IN_CONSULTATION", "CONFIRMED", "PENDING"] },
      },
      include: {
        doctor: { include: { user: true } },
        department: true,
        queueEntry: true,
        billing: true,
      },
      orderBy: [{ appointmentDate: "asc" }, { timeSlot: "asc" }],
    });

    const appointment =
      (requestedAppId ? allActive.find((a) => a.id === requestedAppId) : allActive[0]) || allActive[0];

    if (!appointment) {
      return NextResponse.json({
        hasAppointment: false,
        lastUpdated: new Date().toISOString(),
      });
    }

    // Count actual patients ahead for the same doctor on the same date (confirmed, checked-in, or in consultation)
    const patientsAhead = await prisma.appointment.count({
      where: {
        doctorId: appointment.doctorId,
        appointmentDate: appointment.appointmentDate,
        status: { in: ["CONFIRMED", "CHECKED_IN", "IN_CONSULTATION"] },
        timeSlot: { lt: appointment.timeSlot },
        id: { not: appointment.id },
      },
    });

    const avgMins = appointment.doctor.consultationMins || 20;
    const estimatedWaitMins =
      appointment.status === "IN_CONSULTATION"
        ? 0
        : Math.max(5, patientsAhead * avgMins + (appointment.status === "CONFIRMED" ? 5 : 0));

    const waitCategory =
      estimatedWaitMins <= 15 ? "Short wait" : estimatedWaitMins <= 35 ? "Moderate wait" : "Long wait";

    const tokenNumber = appointment.queueEntry?.tokenNumber
      ? `#${appointment.queueEntry.tokenNumber}`
      : appointment.appointmentCode;

    // Check if patient has prescriptions or lab records for dynamic journey
    const [prescriptionCount, labCount] = await Promise.all([
      prisma.prescription.count({ where: { patientId: patient.id, doctorId: appointment.doctorId } }),
      prisma.medicalRecord.count({ where: { patientId: patient.id, recordType: "LAB_REPORT" } }),
    ]);

    const isCheckedIn = appointment.status === "CHECKED_IN" || appointment.status === "IN_CONSULTATION";
    const isInConsultation = appointment.status === "IN_CONSULTATION";

    const journey = [
      {
        label: "Reception / Check-in",
        status: isCheckedIn ? "COMPLETED" : "CURRENT",
      },
      {
        label: "Registration Verification",
        status: isCheckedIn ? "COMPLETED" : "UPCOMING",
      },
      {
        label: "Waiting Area",
        status: isInConsultation ? "COMPLETED" : isCheckedIn ? "CURRENT" : "UPCOMING",
      },
      {
        label: `Doctor Consultation (${appointment.doctor.roomNumber})`,
        status: isInConsultation ? "CURRENT" : "UPCOMING",
      },
      {
        label: "Laboratory / Diagnostic Tests",
        status: labCount > 0 ? "UPCOMING" : "NOT_REQUIRED",
      },
      {
        label: "Pharmacy",
        status: prescriptionCount > 0 ? "UPCOMING" : "NOT_REQUIRED",
      },
      {
        label: "Billing",
        status: appointment.billing?.status === "PAID" ? "COMPLETED" : "UPCOMING",
      },
      {
        label: "Exit",
        status: "UPCOMING",
      },
    ];

    return NextResponse.json({
      hasAppointment: true,
      selectedAppointmentId: appointment.id,
      activeAppointments: allActive.map((a) => ({
        id: a.id,
        appointmentCode: a.appointmentCode,
        doctorName: a.doctor.user.name,
        appointmentDate: a.appointmentDate.toISOString().split("T")[0],
        timeSlot: a.timeSlot,
      })),
      appointmentCode: appointment.appointmentCode,
      status: appointment.status,
      appointmentDate: appointment.appointmentDate.toISOString().split("T")[0],
      timeSlot: appointment.timeSlot,
      doctorName: appointment.doctor.user.name,
      departmentName: appointment.department.name,
      roomNumber: appointment.doctor.roomNumber,
      doctorAvailable: appointment.doctor.isAvailable,
      tokenNumber,
      patientsAhead,
      avgConsultationMins: avgMins,
      estimatedWaitMins,
      waitCategory,
      explanation: `Your estimated waiting time is approximately ${estimatedWaitMins} minutes (${waitCategory}). There ${
        patientsAhead === 1 ? "is 1 patient" : `are ${patientsAhead} patients`
      } ahead of you (avg. ${avgMins} min/consultation). This estimate may change depending on consultation duration and emergency cases.`,
      journey,
      lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Queue fetch error:", err);
    return NextResponse.json({ error: "Waiting time currently unavailable." }, { status: 500 });
  }
}
