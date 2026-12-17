import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getSession } from "@/lib/auth";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "Please select a prescription file." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported format. Upload JPG, JPEG, PNG, WEBP, or PDF." },
        { status: 400 }
      );
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File size must be under 10 MB." }, { status: 400 });
    }

    if (!genAI) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 503 }
      );
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");

    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
    const prompt = `You are SmartCare's AI Prescription Scanner. Carefully read this printed or handwritten medical prescription.
Return ONLY valid JSON (no markdown fences) with this exact structure:
{
  "patientName": "",
  "doctorName": "",
  "prescriptionDate": "",
  "unclearFlags": ["list any unclear handwriting, dosage, or frequency warnings"],
  "medicines": [
    {
      "medicineName": "",
      "strength": "",
      "dosage": "e.g. 1 tablet",
      "frequency": "Once daily|Twice daily|Three times daily|Four times daily|Weekly|Custom",
      "reminderTime": "Exact HH:MM (24-hour) from prescription, or comma-separated times like 08:00, 20:00. Leave empty \"\" if timing is not specified.",
      "foodInstruction": "Before Food|After Food|With Food|Anytime",
      "durationDays": 5,
      "specialInstructions": "",
      "needsVerification": false
    }
  ]
}
STRICT SAFETY RULES:
- Never invent missing medicines, dosages, or durations.
- If handwriting or medicine name/dosage is unclear, set "needsVerification": true and add a note in "unclearFlags".`;

    const result = await model.generateContent([
      { inlineData: { data: base64, mimeType: file.type } },
      { text: prompt },
    ]);

    const raw = result.response.text().trim();
    const jsonText = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/, "")
      .trim();

    const parsed = JSON.parse(jsonText);
    return NextResponse.json({
      patientName: parsed.patientName || "",
      doctorName: parsed.doctorName || "",
      prescriptionDate: parsed.prescriptionDate || "",
      unclearFlags: Array.isArray(parsed.unclearFlags) ? parsed.unclearFlags : [],
      medicines: Array.isArray(parsed.medicines) ? parsed.medicines : [],
    });
  } catch (err) {
    console.error("Scan prescription error:", err);
    return NextResponse.json(
      { error: "Could not read prescription clearly. Please upload a clearer image or PDF." },
      { status: 500 }
    );
  }
}
