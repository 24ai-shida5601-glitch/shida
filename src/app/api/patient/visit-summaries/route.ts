import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    if (!patient) return NextResponse.json({ summaries: [] });

    const summaries = await prisma.visitSummary.findMany({
      where: { patientId: patient.id },
      include: {
        appointment: true,
        doctor: { include: { user: true, department: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      patientName: session.name,
      summaries: summaries.map((s) => ({
        id: s.id,
        appointmentCode: s.appointment.appointmentCode,
        consultationDate: s.appointment.appointmentDate.toISOString().split("T")[0],
        doctorName: s.doctor.user.name,
        departmentName: s.doctor.department.name,
        diagnosis: s.diagnosis,
        treatmentPlan: s.treatmentPlan,
        instructions: s.instructions || "",
        followUpDate: s.followUpDate ? s.followUpDate.toISOString().split("T")[0] : null,
      })),
    });
  } catch (err) {
    console.error("Visit summaries fetch error:", err);
    return NextResponse.json({ error: "Failed to load visit summaries." }, { status: 500 });
  }
}
