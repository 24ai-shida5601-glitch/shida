import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { generateAIResponse } from "@/lib/ai";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { question, medications } = await req.json();
    if (!question || typeof question !== "string") {
      return NextResponse.json({ error: "Question is required." }, { status: 400 });
    }

    const systemPrompt = `You are SmartCare's AI Medication Assistant.
Provide general educational information about medications, food instructions, and common precautions.
STRICT SAFETY RULES:
- Never prescribe medications or recommend changing dosages.
- Never instruct patients to double a missed dose.
- Clearly distinguish general educational information from professional medical advice.
Patient's current reminders: ${JSON.stringify(medications || [])}`;

    const ai = await generateAIResponse(systemPrompt, question);
    return NextResponse.json({ reply: ai.text });
  } catch {
    return NextResponse.json({ error: "Unable to answer right now." }, { status: 500 });
  }
}
