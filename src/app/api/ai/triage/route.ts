import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateAIResponse } from "@/lib/ai";
import { retrieveMedicalKnowledge } from "@/lib/medical-rag";
import { prisma } from "@/lib/prisma";
import { getDynamicSlotsForDoctor } from "@/services/appointment.service";

const triageSchema = z.object({
  symptoms: z.string().trim().min(3, "Please describe your symptoms.").max(1000),
  duration: z.string().min(1),
  severity: z.enum(["Mild", "Moderate", "Severe"]),
  ageGroup: z.string().optional(),
  additionalInfo: z.string().max(500).optional(),
  followUpAnswers: z.string().max(1000).optional(),
});

function hasEmergencyRedFlags(text: string): boolean {
  const q = text.toLowerCase();
  return (
    q.includes("chest pain") ||
    q.includes("difficulty breathing") ||
    q.includes("shortness of breath") ||
    q.includes("unconscious") ||
    q.includes("stroke") ||
    q.includes("stiff neck") ||
    q.includes("severe bleeding") ||
    q.includes("seizure")
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = triageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please fill in your symptoms." },
        { status: 400 }
      );
    }

    const { symptoms, duration, severity, ageGroup, additionalInfo, followUpAnswers } = parsed.data;
    const combined = `${symptoms} ${additionalInfo || ""} ${followUpAnswers || ""}`;

    if (hasEmergencyRedFlags(combined)) {
      return NextResponse.json({
        urgency: "EMERGENCY",
        suggestedDepartment: "Emergency Department",
        summary:
          "Your symptoms include potential emergency warning signs (such as chest pain, difficulty breathing, neurological symptoms, or severe bleeding). Do not wait for a routine appointment.",
        followUpQuestions: [],
        warningSigns: "Call 108 or visit the nearest Emergency Department immediately.",
        nextSteps: "Seek immediate in-person emergency medical evaluation.",
        disclaimer: "Preliminary AI triage guidance only — not a clinical diagnosis.",
      });
    }

    const lower = combined.toLowerCase();
    let suggestedDepartment = "General Medicine";
    if (lower.includes("skin") || lower.includes("rash") || lower.includes("acne") || lower.includes("itch")) {
      suggestedDepartment = "Dermatology";
    } else if (lower.includes("heart") || lower.includes("palpitation") || lower.includes("bp")) {
      suggestedDepartment = "Cardiology";
    } else if (lower.includes("migraine") || lower.includes("dizzy") || lower.includes("nerve")) {
      suggestedDepartment = "Neurology";
    } else if (lower.includes("bone") || lower.includes("joint") || lower.includes("fracture")) {
      suggestedDepartment = "Orthopedics";
    } else if (lower.includes("child") || lower.includes("baby")) {
      suggestedDepartment = "Pediatrics";
    }

    const urgency: "ROUTINE" | "SOON" | "URGENT" =
      severity === "Severe" || duration === "More than one month"
        ? "URGENT"
        : severity === "Moderate"
        ? "SOON"
        : "ROUTINE";

    const ragDocs = retrieveMedicalKnowledge(combined);
    let recommendedBooking = null;
    try {
      const doctor = await prisma.doctor.findFirst({
        where: { isAvailable: true, department: { name: suggestedDepartment, isActive: true } },
        include: { user: true, department: true },
      });
      if (doctor) {
        const tmr = new Date();
        tmr.setDate(tmr.getDate() + 1);
        const dateStr = tmr.toISOString().split("T")[0];
        const slotData = await getDynamicSlotsForDoctor(doctor.id, dateStr);
        recommendedBooking = {
          departmentId: doctor.departmentId,
          departmentName: doctor.department.name,
          doctorId: doctor.id,
          doctorName: doctor.user.name,
          qualification: doctor.qualification,
          consultationFee: doctor.consultationFee,
          date: dateStr,
          availableSlots: slotData.slots.filter((s) => s.available).map((s) => s.time).slice(0, 6),
        };
      }
    } catch {
      recommendedBooking = null;
    }

    const systemPrompt = `You are SmartCare's AI Symptom Triage assistant.
Analyze the patient's symptoms and return a concise, medically responsible preliminary assessment (NOT a diagnosis).
Include:
1. Symptoms identified & possible explanations (with uncertainty clearly stated).
2. Recommended next steps.
Never prescribe medications or dosages.`;

    const userPrompt = `Symptoms: ${symptoms}
Duration: ${duration}
Reported Severity: ${severity}
Age Group: ${ageGroup || "Not specified"}
Additional Info: ${additionalInfo || "None"}
Follow-up Answers: ${followUpAnswers || "None yet"}`;

    const ai = await generateAIResponse(systemPrompt, userPrompt);

    const interactiveQuestions = followUpAnswers
      ? []
      : lower.includes("cough")
      ? [
          { id: "q1", question: "Do you also have a fever?", options: ["Yes", "No", "Not sure"] },
          { id: "q2", question: "What type of cough do you have?", options: ["Dry cough", "Cough with mucus", "Not sure"] },
          { id: "q3", question: "Are you experiencing any breathing difficulty?", options: ["No", "Sometimes", "Yes"] },
        ]
      : lower.includes("headache")
      ? [
          { id: "q1", question: "Where is the headache located?", options: ["One side", "Forehead", "All over", "Not sure"] },
          { id: "q2", question: "Do you have fever, vomiting, or vision changes?", options: ["No", "Yes", "Not sure"] },
        ]
      : [
          { id: "q1", question: "Are the symptoms getting better, staying the same, or worsening?", options: ["Getting better", "Staying the same", "Worsening", "Not sure"] },
          { id: "q2", question: "Do you have any fever, dizziness, or vomiting?", options: ["No", "Yes", "Not sure"] },
        ];

    return NextResponse.json({
      urgency,
      suggestedDepartment,
      summary: ai.text,
      possibleConditions: ragDocs.map((d) => ({
        name: d.topic,
        summary: d.summary,
        precautions: d.precautions,
        sourceName: d.sourceName,
        sourceUrl: d.sourceUrl,
      })),
      recommendedBooking,
      interactiveQuestions,
      followUpQuestions: interactiveQuestions.map((q) => q.question),
      warningSigns:
        "Seek immediate emergency care (call 108) if you develop difficulty breathing, chest pain, confusion, stiff neck, or persistent vomiting.",
      nextSteps: `Consider booking a ${urgency.toLowerCase()} evaluation with ${suggestedDepartment}.`,
      disclaimer: "Preliminary AI triage guidance only — not a clinical diagnosis.",
      source: ai.source,
    });
  } catch (err) {
    console.error("AI Triage error:", err);
    return NextResponse.json({ error: "Triage failed. Please try again." }, { status: 500 });
  }
}
