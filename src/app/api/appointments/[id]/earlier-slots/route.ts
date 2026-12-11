import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getDynamicSlotsForDoctor } from "@/services/appointment.service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const app = await prisma.appointment.findUnique({
      where: { id },
      include: { patient: true },
    });
    if (!app) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }
    if (session.role === "PATIENT" && app.patient.userId !== session.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const currentAppDateStr = app.appointmentDate.toISOString().split("T")[0];
    const today = new Date();
    const results: { date: string; time: string }[] = [];

    // Check up to 5 days starting from today, strictly before or on current appointment date
    for (let offset = 0; offset <= 5; offset++) {
      const d = new Date(today.getTime() + offset * 86400000);
      const dateStr = d.toISOString().split("T")[0];
      if (dateStr > currentAppDateStr) break;

      const daySlots = await getDynamicSlotsForDoctor(app.doctorId, dateStr);
      for (const s of daySlots.slots) {
        if (!s.available) continue;
        if (dateStr === currentAppDateStr && s.time >= app.timeSlot) continue;
        results.push({ date: dateStr, time: s.time });
        if (results.length >= 8) break;
      }
      if (results.length >= 8) break;
    }

    return NextResponse.json({ earlierSlots: results });
  } catch (err) {
    console.error("Earlier slots error:", err);
    return NextResponse.json({ error: "Failed to search earlier slots." }, { status: 500 });
  }
}
