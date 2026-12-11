"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { MarkdownMessage } from "@/components/ai/MarkdownMessage";
import { Receipt, Loader2, Printer, Upload, AlertTriangle } from "lucide-react";

export default function BillExplainerPage() {
  const [consultationFee, setConsultationFee] = useState(800);
  const [diagnosticFee, setDiagnosticFee] = useState(450);
  const [labFee, setLabFee] = useState(600);
  const [medicineFee, setMedicineFee] = useState(320);
  const [otherFee, setOtherFee] = useState(100);
  const [gstPercent, setGstPercent] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [question, setQuestion] = useState("");
  const [explanation, setExplanation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [auditFlags, setAuditFlags] = useState<{ description: string; reason: string; suggestedAction: string }[]>([]);

  async function handleBillScan(file: File | null) {
    if (!file) return;
    setError("");
    setScanning(true);
    setAuditFlags([]);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/ai/bill-scan", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to scan bill.");
        return;
      }
      const ex = data.extracted;
      if (ex) {
        setConsultationFee(Number(ex.consultationFee || 0));
        setDiagnosticFee(Number(ex.diagnosticFee || 0));
        setLabFee(Number(ex.labFee || 0));
        setMedicineFee(Number(ex.medicineFee || 0));
        setOtherFee(Number(ex.otherFee || 0));
        setGstPercent(Number(ex.gstPercent || 0));
        setDiscountAmount(Number(ex.discountAmount || 0));
        setAuditFlags(ex.auditFlags || []);
      }
    } catch {
      setError("Network error while scanning bill.");
    } finally {
      setScanning(false);
    }
  }

  const subtotal = Math.max(0, consultationFee) + Math.max(0, diagnosticFee) + Math.max(0, labFee) + Math.max(0, medicineFee) + Math.max(0, otherFee);
  const gstAmount = Math.round((subtotal * Math.max(0, gstPercent)) / 100);
  const totalAmount = Math.max(0, subtotal + gstAmount - Math.max(0, discountAmount));

  async function handleExplain(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai/bill-explainer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consultationFee,
          diagnosticFee,
          labFee,
          medicineFee,
          otherFee,
          gstPercent,
          discountAmount,
          question,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to explain bill.");
        return;
      }
      setExplanation(data.explanation || "");
    } catch {
      setError("Network error while contacting AI Bill Explainer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#164E63] text-[#22D3EE]">
              <Receipt className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">AI Medical Bill Explainer</h1>
              <p className="text-xs text-[#94A3B8]">Understand your hospital charges in simple, clear language.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#06B6D4] px-3.5 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#06B6D4]/10"
          >
            <Printer className="h-4 w-4" /> Download Bill as PDF
          </button>
        </div>

        {/* AI Bill Scanner Upload */}
        <label className="flex cursor-pointer items-center justify-between rounded-2xl border-2 border-dashed border-[#DCE5DC] bg-white p-4 hover:border-[#38845D]">
          <div className="flex items-center gap-3">
            <Upload className="h-5 w-5 text-[#38845D]" />
            <div>
              <p className="text-sm font-semibold text-[#24352C]">
                {scanning ? "Scanning hospital bill with AI..." : "Upload Hospital Bill (PDF, JPG, PNG)"}
              </p>
              <p className="text-xs text-[#667B6C]">Auto-extracts charges and checks for billing discrepancies</p>
            </div>
          </div>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => handleBillScan(e.target.files?.[0] || null)} />
        </label>

        {auditFlags.length > 0 && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5"><AlertTriangle className="h-4 w-4 text-amber-600" /> Billing Audit Flags</p>
            {auditFlags.map((f, i) => (
              <p key={i}>• <strong>{f.description}:</strong> {f.reason} ({f.suggestedAction})</p>
            ))}
          </div>
        )}

        {/* Live Total Banner */}
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
            <p className="text-xs text-[#94A3B8]">Subtotal</p>
            <p className="mt-1 text-xl font-bold text-white">₹{subtotal}</p>
          </div>
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
            <p className="text-xs text-[#94A3B8]">GST ({gstPercent}%)</p>
            <p className="mt-1 text-xl font-bold text-white">₹{gstAmount}</p>
          </div>
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
            <p className="text-xs text-[#94A3B8]">Discount</p>
            <p className="mt-1 text-xl font-bold text-[#34D399]">-₹{discountAmount}</p>
          </div>
          <div className="rounded-2xl border border-[#06B6D4]/40 bg-[#164E63]/40 p-4">
            <p className="text-xs text-[#67E8F9]">Total Amount</p>
            <p className="mt-1 text-2xl font-extrabold text-[#22D3EE]">₹{totalAmount}</p>
          </div>
        </div>

        <form onSubmit={handleExplain} className="space-y-4 rounded-2xl border border-[#26364C] bg-[#16243A] p-6">
          {error && <div className="rounded-xl bg-[#FB7185]/10 p-3 text-xs font-semibold text-[#FB7185]">{error}</div>}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#CBD5E1]">Consultation (₹)</label>
              <input type="number" min={0} value={consultationFee} onChange={(e) => setConsultationFee(Math.max(0, Number(e.target.value)))} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#CBD5E1]">Diagnostic (₹)</label>
              <input type="number" min={0} value={diagnosticFee} onChange={(e) => setDiagnosticFee(Math.max(0, Number(e.target.value)))} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#CBD5E1]">Laboratory (₹)</label>
              <input type="number" min={0} value={labFee} onChange={(e) => setLabFee(Math.max(0, Number(e.target.value)))} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#CBD5E1]">Medicine (₹)</label>
              <input type="number" min={0} value={medicineFee} onChange={(e) => setMedicineFee(Math.max(0, Number(e.target.value)))} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#CBD5E1]">Other Expenses (₹)</label>
              <input type="number" min={0} value={otherFee} onChange={(e) => setOtherFee(Math.max(0, Number(e.target.value)))} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#CBD5E1]">GST % (Optional)</label>
              <input type="number" min={0} max={50} value={gstPercent} onChange={(e) => setGstPercent(Math.max(0, Number(e.target.value)))} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#CBD5E1]">Discount ₹ (Optional)</label>
              <input type="number" min={0} value={discountAmount} onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value)))} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#CBD5E1]">Ask a question about your bill (optional)</label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., What is included in diagnostic charges?"
              className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-[#06B6D4] px-6 py-2.5 text-sm font-semibold text-[#0B1220] hover:bg-[#0891B2] disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Generating explanation..." : "Explain Bill in Simple Language"}
          </button>
        </form>

        {explanation && (
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6">
            <MarkdownMessage content={explanation} />
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
