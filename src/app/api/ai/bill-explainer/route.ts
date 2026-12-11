import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateAIResponse } from "@/lib/ai";

const billSchema = z.object({
  consultationFee: z.number().min(0),
  diagnosticFee: z.number().min(0),
  labFee: z.number().min(0),
  medicineFee: z.number().min(0),
  otherFee: z.number().min(0),
  gstPercent: z.number().min(0).max(50).default(0),
  discountAmount: z.number().min(0).default(0),
  question: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = billSchema.safeParse({
      consultationFee: Number(body.consultationFee || 0),
      diagnosticFee: Number(body.diagnosticFee || 0),
      labFee: Number(body.labFee || 0),
      medicineFee: Number(body.medicineFee || 0),
      otherFee: Number(body.otherFee || 0),
      gstPercent: Number(body.gstPercent || 0),
      discountAmount: Number(body.discountAmount || 0),
      question: body.question,
    });

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid bill amounts. Negative values are not allowed." }, { status: 400 });
    }

    const { consultationFee, diagnosticFee, labFee, medicineFee, otherFee, gstPercent, discountAmount, question } = parsed.data;
    const subtotal = consultationFee + diagnosticFee + labFee + medicineFee + otherFee;
    const gstAmount = Math.round((subtotal * gstPercent) / 100);
    const totalAmount = Math.max(0, subtotal + gstAmount - discountAmount);

    const prompt = `Explain this hospital bill in simple, patient-friendly language without fabricating any services or claiming charges are incorrect:
- Consultation Charges: ₹${consultationFee}
- Diagnostic Charges: ₹${diagnosticFee}
- Laboratory Charges: ₹${labFee}
- Medicine Charges: ₹${medicineFee}
- Other Hospital Expenses: ₹${otherFee}
- Subtotal: ₹${subtotal}
${gstPercent > 0 ? `- GST (${gstPercent}%): ₹${gstAmount}` : ""}
${discountAmount > 0 ? `- Discount: -₹${discountAmount}` : ""}
- Final Total Amount: ₹${totalAmount}
${question ? `\nPatient Question: ${question}` : ""}`;

    const ai = await generateAIResponse(
      "You are SmartCare's AI Medical Bill Explainer. Explain each charge clearly in plain language.",
      prompt
    );

    return NextResponse.json({
      explanation: ai.text,
      subtotal,
      gstAmount,
      totalAmount,
      source: ai.source,
    });
  } catch (err) {
    console.error("Bill explainer error:", err);
    return NextResponse.json({ error: "Failed to explain bill. Please try again." }, { status: 500 });
  }
}
