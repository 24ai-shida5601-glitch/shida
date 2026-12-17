import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getSession } from "@/lib/auth";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
const ALLOWED = new Set(["application/pdf", "image/jpeg", "image/jpg", "image/png"]);

interface LineItem {
  description: string;
  category?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount: number;
  date?: string;
}

interface AuditFlag {
  description: string;
  reason: string;
  severity: "Low" | "Medium" | "High";
  confidence: "Low" | "Medium" | "High";
  suggestedAction: string;
}

function toPaise(n: unknown): number {
  const num = Number(n);
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

function fromPaise(p: number): number {
  return Math.round(p) / 100;
}

function runDeterministicAudit(extracted: Record<string, unknown>) {
  const flags: AuditFlag[] = Array.isArray(extracted.auditFlags)
    ? (extracted.auditFlags as AuditFlag[])
    : [];

  const lineItems: LineItem[] = Array.isArray(extracted.lineItems)
    ? (extracted.lineItems as LineItem[])
    : [];

  // 1. Duplicate line-item detection
  const seen = new Map<string, LineItem>();
  for (const item of lineItems) {
    const norm = (item.description || "").trim().toLowerCase().replace(/\s+/g, " ");
    if (!norm) {
      flags.push({
        description: "Missing item description",
        reason: `An item of ₹${item.totalAmount || 0} has no description.`,
        severity: "Medium",
        confidence: "High",
        suggestedAction: "Request an itemized breakdown from the hospital billing desk.",
      });
      continue;
    }
    const key = `${norm}|${toPaise(item.totalAmount)}`;
    if (seen.has(key)) {
      flags.push({
        description: `Potential duplicate: ${item.description}`,
        reason: `Appears multiple times with identical amount ₹${item.totalAmount}.`,
        severity: "Medium",
        confidence: "Medium",
        suggestedAction: "Verify with the hospital whether this service was performed twice.",
      });
    } else {
      seen.set(key, item);
    }
  }

  // 2. Decimal-safe arithmetic verification (reconcile category totals from lineItems if category totals are 0)
  let cP = toPaise(extracted.consultationFee);
  let dP = toPaise(extracted.diagnosticFee);
  let lP = toPaise(extracted.labFee);
  let mP = toPaise(extracted.medicineFee);
  let oP = toPaise(extracted.otherFee);

  if (cP + dP + lP + mP + oP === 0 && lineItems.length > 0) {
    for (const item of lineItems) {
      const amtP = toPaise(item.totalAmount);
      const cat = (item.category || item.description || "").toLowerCase();
      if (cat.includes("consult") || cat.includes("opd") || cat.includes("doctor")) cP += amtP;
      else if (cat.includes("diag") || cat.includes("x-ray") || cat.includes("xray") || cat.includes("scan") || cat.includes("ecg") || cat.includes("mri") || cat.includes("ct")) dP += amtP;
      else if (cat.includes("lab") || cat.includes("blood") || cat.includes("test") || cat.includes("urine") || cat.includes("cbc")) lP += amtP;
      else if (cat.includes("med") || cat.includes("pharm") || cat.includes("drug") || cat.includes("tablet")) mP += amtP;
      else oP += amtP;
    }
  }

  const subtotalP = cP + dP + lP + mP + oP;

  const gstPct = extracted.gstPercent === null || extracted.gstPercent === undefined ? null : Number(extracted.gstPercent);
  const gstP = gstPct !== null && Number.isFinite(gstPct) ? Math.round((subtotalP * gstPct) / 100) : 0;
  const discountP = toPaise(extracted.discountAmount);
  const insuranceP = toPaise(extracted.insuranceAdjustment);
  const calculatedTotalP = Math.max(0, subtotalP + gstP - discountP - insuranceP);

  const printedTotalP = extracted.printedTotal !== undefined && extracted.printedTotal !== null ? toPaise(extracted.printedTotal) : null;
  if (printedTotalP !== null && Math.abs(printedTotalP - calculatedTotalP) > 100) {
    flags.push({
      description: "Total calculation discrepancy",
      reason: `Calculated total (₹${fromPaise(calculatedTotalP).toFixed(2)}) differs from printed invoice total (₹${fromPaise(printedTotalP).toFixed(2)}).`,
      severity: "High",
      confidence: "High",
      suggestedAction: "Verify subtotal, GST, and discounts with the billing counter.",
    });
  }

  return {
    consultationFee: fromPaise(cP),
    diagnosticFee: fromPaise(dP),
    labFee: fromPaise(lP),
    medicineFee: fromPaise(mP),
    otherFee: fromPaise(oP),
    calculatedSubtotal: fromPaise(subtotalP),
    calculatedGst: gstPct === null ? null : fromPaise(gstP),
    calculatedTotal: fromPaise(calculatedTotalP),
    auditFlags: flags,
  };
}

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
    const prompt = `You are SmartCare's AI Medical Bill Auditor. Extract billing details from this invoice.
Return ONLY valid JSON (no markdown fences):
{
  "hospitalName": "",
  "patientName": "",
  "invoiceNumber": "",
  "invoiceDate": "",
  "consultationFee": 0,
  "diagnosticFee": 0,
  "labFee": 0,
  "medicineFee": 0,
  "otherFee": 0,
  "gstPercent": null,
  "discountAmount": 0,
  "insuranceAdjustment": 0,
  "printedTotal": null,
  "lineItems": [{"description": "", "category": "", "quantity": 1, "unitPrice": 0, "totalAmount": 0, "date": ""}],
  "auditFlags": []
}
Never invent charges. Use null for gstPercent or printedTotal if not shown on the bill.`;

    const res = await model.generateContent([{ inlineData: { data: base64, mimeType: file.type } }, { text: prompt }]);
    const raw = res.response.text().trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim();
    const extracted = JSON.parse(raw) as Record<string, unknown>;
    const audit = runDeterministicAudit(extracted);

    return NextResponse.json({
      fileName: file.name,
      extracted: {
        ...extracted,
        ...audit,
      },
    });
  } catch (err) {
    console.error("Bill scan error:", err);
    return NextResponse.json({ error: "Unable to scan this bill. Please enter values manually." }, { status: 500 });
  }
}
