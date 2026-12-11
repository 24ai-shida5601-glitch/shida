import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getSession } from "@/lib/auth";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
const ALLOWED = new Set(["application/pdf", "image/jpeg", "image/jpg", "image/png"]);

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "Please select a bill file." }, { status: 400 });
    if (!ALLOWED.has(file.type)) return NextResponse.json({ error: "Upload PDF, JPG, JPEG, or PNG." }, { status: 400 });
    if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Max file size is 10 MB." }, { status: 400 });
    if (!genAI) return NextResponse.json({ error: "GEMINI_API_KEY is not configured." }, { status: 503 });

    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
    const prompt = `You are SmartCare's AI Medical Bill Auditor. Extract billing amounts from this invoice.
Return ONLY valid JSON (no markdown fences):
{
  "hospitalName": "",
  "invoiceNumber": "",
  "invoiceDate": "",
  "consultationFee": 0,
  "diagnosticFee": 0,
  "labFee": 0,
  "medicineFee": 0,
  "otherFee": 0,
  "gstPercent": 0,
  "discountAmount": 0,
  "auditFlags": [{"description": "", "reason": "", "suggestedAction": ""}]
}
Never invent charges. Use 0 if a category is not present.`;

    const res = await model.generateContent([{ inlineData: { data: base64, mimeType: file.type } }, { text: prompt }]);
    const raw = res.response.text().trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim();
    const extracted = JSON.parse(raw);

    return NextResponse.json({ fileName: file.name, extracted });
  } catch (err) {
    console.error("Bill scan error:", err);
    return NextResponse.json({ error: "Unable to scan this bill. Please enter values manually." }, { status: 500 });
  }
}
