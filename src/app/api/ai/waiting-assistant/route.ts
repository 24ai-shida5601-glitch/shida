import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { generateAIResponse } from "@/lib/ai";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { question, queueContext } = await req.json();
    if (!question || typeof question !== "string") {
      return NextResponse.json({ error: "Question is required." }, { status: 400 });
    }

    if (!queueContext || !queueContext.hasAppointment) {
      return NextResponse.json({
        reply: "You do not have an active appointment in the queue right now. Please book an appointment first to track your waiting time.",
      });
    }

    const systemPrompt = `You are SmartCare's Waiting Time Assistant. Answer ONLY using the verified queue data below. Never invent queue positions, times, or doctor availability.
Verified Queue Data:
- Appointment: ${queueContext.appointmentCode} (${queueContext.status})
- Doctor: ${queueContext.doctorName} (${queueContext.departmentName}, ${queueContext.roomNumber})
- Scheduled: ${queueContext.appointmentDate} at ${queueContext.timeSlot}
- Token: ${queueContext.tokenNumber}
- Patients Ahead: ${queueContext.patientsAhead}
- Estimated Wait: ~${queueContext.estimatedWaitMins} minutes (${queueContext.waitCategory})`;

    const ai = await generateAIResponse(systemPrompt, question);
    return NextResponse.json({ reply: ai.text });
  } catch {
    return NextResponse.json({ error: "Unable to answer right now." }, { status: 500 });
  }
}
