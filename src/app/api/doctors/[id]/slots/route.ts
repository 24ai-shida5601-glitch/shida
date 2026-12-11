import { NextRequest, NextResponse } from "next/server";
import { getDynamicSlotsForDoctor } from "@/services/appointment.service";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const dateStr = req.nextUrl.searchParams.get("date");

  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return NextResponse.json({ error: "Valid date (YYYY-MM-DD) is required." }, { status: 400 });
  }

  const todayStr = new Date().toISOString().split("T")[0];
  if (dateStr < todayStr) {
    return NextResponse.json({
      slots: [],
      isWorkingDay: false,
      isHoliday: false,
      doctorActive: true,
      message: "Cannot book appointments in the past.",
    });
  }

  try {
    const result = await getDynamicSlotsForDoctor(id, dateStr);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Slot generation error:", err);
    return NextResponse.json({ error: "Failed to load available slots." }, { status: 500 });
  }
}
