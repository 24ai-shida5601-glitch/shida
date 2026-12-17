import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getSession } from "@/lib/auth";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

const ALLOWED_TYPES = new Set(["application/pdf", "image/jpeg", "image/jpg", "image/png"]);

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });

  try {
    const contentType = req.headers.get("content-type") || "";

    // Follow-up Q&A about an analyzed report
    if (contentType.includes("application/json")) {
      const { question, reportSummary } = await req.json();
      if (!question || !reportSummary) {
        return NextResponse.json({ error: "Question and report context are required." }, { status: 400 });
      }
      if (!genAI) {
        return NextResponse.json({
          answer: "Gemini API key is not configured. Please consult your doctor to review the extracted report values.",
        });
      }
      const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
      const res = await model.generateContent(
        `Answer the patient's question based ONLY on this medical report summary. Never invent values or prescribe medications.\n\nReport:\n${JSON.stringify(reportSummary)}\n\nQuestion: ${question}`
      );
      return NextResponse.json({ answer: res.response.text() });
    }

    // Multipart file upload & analysis
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "Please select a medical report file." }, { status: 400 });
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const resolvedMime =
      ALLOWED_TYPES.has(file.type)
        ? file.type
        : ext === "pdf"
        ? "application/pdf"
        : ext === "png"
        ? "image/png"
        : ext === "jpg" || ext === "jpeg"
        ? "image/jpeg"
        : "";

    if (!resolvedMime) {
      return NextResponse.json({ error: "Unsupported file type. Upload PDF, JPG, JPEG, or PNG." }, { status: 400 });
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
    const prompt = `You are SmartCare's AI Medical Report Analyzer. Read this uploaded medical document carefully.
Return ONLY valid JSON (no markdown fences) with this exact structure:
{
  "conditions": ["condition names explicitly mentioned"],
  "labResults": [{"testName": "", "value": "", "referenceRange": "", "status": "Normal|High|Low|Unknown", "explanation": "simple explanation"}],
  "medications": [{"name": "", "dosage": "", "frequency": "", "instructions": ""}],
  "allergies": ["allergies explicitly mentioned"],
  "doctorName": "",
  "consultationDate": "YYYY-MM-DD or empty",
  "summary": "Plain-English summary of what the report says, abnormal findings, and what to discuss with a doctor."
}
STRICT RULES: Never invent missing values, reference ranges, or diagnoses. Leave arrays empty if not present in the document.`;

    const result = await model.generateContent([
      { inlineData: { data: base64, mimeType: resolvedMime } },
      { text: prompt },
    ]);

    const raw = result.response.text().trim();
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const analysis = JSON.parse(match ? match[0] : cleaned);

    return NextResponse.json({
      fileName: file.name,
      fileSize: file.size,
      analysis,
      disclaimer:
        "AI-generated analysis is for informational purposes only and does not replace professional medical advice, diagnosis or treatment.",
    });
  } catch (err) {
    console.error("Analyze report error:", err);
    return NextResponse.json(
      { error: "Unable to read or analyze this document. Please ensure it is a clear PDF or image." },
      { status: 500 }
    );
  }
}
