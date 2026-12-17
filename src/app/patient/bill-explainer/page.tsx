"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import {
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Download,
  Loader2,
  RefreshCw,
} from "lucide-react";

interface LineItem {
  description: string;
  category?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount: number;
}

interface AuditFlag {
  description: string;
  reason: string;
  severity?: string;
  confidence?: string;
  suggestedAction: string;
}

interface ScannedBill {
  hospitalName?: string;
  patientName?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  consultationFee: number;
  diagnosticFee: number;
  labFee: number;
  medicineFee: number;
  otherFee: number;
  gstPercent: number | null;
  discountAmount: number;
  insuranceAdjustment?: number;
  calculatedSubtotal: number;
  calculatedGst: number | null;
  calculatedTotal: number;
  lineItems: LineItem[];
  auditFlags: AuditFlag[];
}

const SCAN_STAGES = [
  "Document uploaded",
  "Reading document",
  "Extracting billing information",
  "Identifying charges",
  "Checking calculation accuracy",
  "AI bill analysis",
];

export default function BillExplainerPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [scanError, setScanError] = useState("");
  const [bill, setBill] = useState<ScannedBill | null>(null);

  function handleSelectFile(file: File | null) {
    setScanError("");
    setBill(null);
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setScanError("File size must be under 10 MB.");
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
  }

  async function handleStartScan() {
    if (!selectedFile) return;
    setScanError("");
    setScanning(true);
    setStageIndex(1);

    const timer = setInterval(() => {
      setStageIndex((prev) => (prev < 4 ? prev + 1 : prev));
    }, 650);

    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      const res = await fetch("/api/ai/bill-scan", { method: "POST", body: fd });
      const json = await res.json();
      clearInterval(timer);

      if (!res.ok) {
        setScanError(json.error || "Unable to scan this bill.");
        setScanning(false);
        return;
      }

      const ext = json.extracted as ScannedBill;
      setStageIndex(5);
      setBill(ext);
      setStageIndex(6);
    } catch {
      clearInterval(timer);
      setScanError("Network error while scanning the bill. Please retry.");
    } finally {
      setScanning(false);
    }
  }

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="space-y-6 text-[#172D3A]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5F1] text-[#167D61]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172D3A]">AI Medical Bill Scanner &amp; Auditor</h1>
              <p className="text-xs text-[#64748B]">
                Upload your hospital bill to extract charges, verify calculations, and understand every item.
              </p>
            </div>
          </div>
          {bill && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#167D61] hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Download Bill as PDF
            </button>
          )}
        </div>

        {/* 1. Upload Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleSelectFile(e.dataTransfer.files?.[0] || null);
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-[#F7FAF9] p-8 text-center transition hover:border-[#167D61]"
          >
            <Upload className="h-8 w-8 text-[#167D61]" />
            <span className="mt-2 text-sm font-semibold text-[#172D3A]">
              Drag &amp; drop your hospital bill here, or Browse Files
            </span>
            <span className="mt-1 text-xs text-[#64748B]">Supports PDF, JPG, JPEG, PNG • Max 10 MB</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
            />
          </label>

          {selectedFile && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F7FAF9] p-4">
              <div className="flex items-center gap-3">
                {previewUrl && (
                  <img src={previewUrl} alt="Bill preview" className="h-12 w-12 rounded-lg border object-cover" />
                )}
                <div>
                  <p className="text-xs font-bold text-[#172D3A]">{selectedFile.name}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.type}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectFile(null)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Remove
                </button>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={handleStartScan}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#167D61] px-5 py-2 text-xs font-semibold text-white hover:bg-[#12664F] disabled:opacity-50"
                >
                  {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {scanning ? "Scanning..." : "Start AI Scan"}
                </button>
              </div>
            </div>
          )}

          {/* 3. Visible 6-Stage AI Scanning Progress */}
          {scanning && (
            <div className="mt-5 rounded-xl border border-[#167D61]/30 bg-[#E8F5F1] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#167D61]">
                <span>AI Document Scanning in Progress...</span>
                <span>{Math.min(100, Math.round((stageIndex / SCAN_STAGES.length) * 100))}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full bg-[#167D61] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((stageIndex / SCAN_STAGES.length) * 100))}%` }}
                />
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {SCAN_STAGES.map((label, idx) => {
                  const done = idx < stageIndex;
                  const active = idx === stageIndex;
                  return (
                    <div key={label} className="flex items-center gap-2 text-xs">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-[#167D61]" />
                      ) : active ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#167D61]" />
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-slate-300 bg-white" />
                      )}
                      <span className={done || active ? "font-semibold text-[#172D3A]" : "text-[#64748B]"}>
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {scanError && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              <span>{scanError}</span>
              <button
                type="button"
                onClick={handleStartScan}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry Scan
              </button>
            </div>
          )}
        </section>

        {/* 4. Scan Completion & Extracted Details */}
        {bill && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-[#167D61]" />
                <div>
                  <h2 className="text-sm font-bold text-[#172D3A]">Your hospital bill has been successfully scanned!</h2>
                  <p className="text-xs text-[#64748B]">
                    {selectedFile?.name} • {bill.lineItems.length} billing entries extracted
                    {bill.hospitalName ? ` • ${bill.hospitalName}` : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs text-[#64748B]">Subtotal</p>
                <p className="mt-1 text-2xl font-bold text-[#172D3A]">₹{bill.calculatedSubtotal.toFixed(2)}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs text-[#64748B]">GST</p>
                <p className="mt-1 text-2xl font-bold text-[#172D3A]">
                  {bill.gstPercent === null ? "Not mentioned" : `${bill.gstPercent}% (₹${(bill.calculatedGst ?? 0).toFixed(2)})`}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs text-[#64748B]">Discount</p>
                <p className="mt-1 text-2xl font-bold text-[#167D61]">-₹{(bill.discountAmount || 0).toFixed(2)}</p>
              </div>
              <div className="rounded-2xl border border-[#167D61]/30 bg-[#E8F5F1] p-5 shadow-sm">
                <p className="text-xs font-semibold text-[#167D61]">Final Bill Amount</p>
                <p className="mt-1 text-2xl font-bold text-[#172D3A]">₹{bill.calculatedTotal.toFixed(2)}</p>
              </div>
            </div>

            {/* Extracted Bill Details Table */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-[#172D3A]">Extracted Bill Details</h3>
              <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#E8F5F1] text-[#172D3A]">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Description</th>
                      <th className="px-4 py-2.5 font-semibold">Quantity</th>
                      <th className="px-4 py-2.5 font-semibold">Unit Price</th>
                      <th className="px-4 py-2.5 font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bill.lineItems.length > 0 ? (
                      bill.lineItems.map((item, i) => (
                        <tr key={i}>
                          <td className="px-4 py-2.5 font-medium">{item.description}</td>
                          <td className="px-4 py-2.5">{item.quantity ?? 1}</td>
                          <td className="px-4 py-2.5">₹{(item.unitPrice ?? item.totalAmount).toFixed(2)}</td>
                          <td className="px-4 py-2.5 font-semibold">₹{Number(item.totalAmount).toFixed(2)}</td>
                        </tr>
                      ))
                    ) : (
                      <>
                        <tr><td className="px-4 py-2.5">Consultation</td><td className="px-4 py-2.5">1</td><td className="px-4 py-2.5">₹{bill.consultationFee}</td><td className="px-4 py-2.5 font-semibold">₹{bill.consultationFee}</td></tr>
                        <tr><td className="px-4 py-2.5">Diagnostics</td><td className="px-4 py-2.5">1</td><td className="px-4 py-2.5">₹{bill.diagnosticFee}</td><td className="px-4 py-2.5 font-semibold">₹{bill.diagnosticFee}</td></tr>
                        <tr><td className="px-4 py-2.5">Laboratory</td><td className="px-4 py-2.5">1</td><td className="px-4 py-2.5">₹{bill.labFee}</td><td className="px-4 py-2.5 font-semibold">₹{bill.labFee}</td></tr>
                        <tr><td className="px-4 py-2.5">Medicines</td><td className="px-4 py-2.5">1</td><td className="px-4 py-2.5">₹{bill.medicineFee}</td><td className="px-4 py-2.5 font-semibold">₹{bill.medicineFee}</td></tr>
                        <tr><td className="px-4 py-2.5">Other expenses</td><td className="px-4 py-2.5">1</td><td className="px-4 py-2.5">₹{bill.otherFee}</td><td className="px-4 py-2.5 font-semibold">₹{bill.otherFee}</td></tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* AI Bill Audit Findings */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-[#172D3A]">AI Bill Audit Findings</h3>

              {(() => {
                const validFlags = bill.auditFlags.filter((f) => f.description?.trim() || f.reason?.trim());
                const dupCount = validFlags.filter((f) => f.description?.toLowerCase().includes("duplicate")).length;
                const verifiedCount = Math.max(0, bill.lineItems.length - validFlags.length);
                return (
                  <>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                        <p className="text-[11px] font-medium text-emerald-800">Verified Entries</p>
                        <p className="mt-1 text-xl font-bold text-emerald-900">{verifiedCount}</p>
                      </div>
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                        <p className="text-[11px] font-medium text-amber-800">Items Needing Review</p>
                        <p className="mt-1 text-xl font-bold text-amber-900">{validFlags.length}</p>
                      </div>
                      <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5">
                        <p className="text-[11px] font-medium text-blue-800">Possible Duplicate Entries</p>
                        <p className="mt-1 text-xl font-bold text-blue-900">{dupCount}</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-[#F7FAF9] p-3.5">
                        <p className="text-[11px] font-medium text-[#64748B]">Total Extracted</p>
                        <p className="mt-1 text-xl font-bold text-[#172D3A]">₹{bill.calculatedTotal.toFixed(2)}</p>
                      </div>
                    </div>

                    {validFlags.length === 0 ? (
                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800">
                        <CheckCircle2 className="h-4 w-4" />
                        Great! No billing discrepancies were identified in the extracted information.
                      </div>
                    ) : (
                      <div className="mt-4 space-y-2.5">
                        {validFlags.map((f, idx) => (
                          <div key={idx} className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="flex items-center gap-2 font-bold text-amber-900">
                                <AlertTriangle className="h-4 w-4" />
                                {f.description || "Needs Verification"}
                              </span>
                              {f.severity && (
                                <span className="rounded-full bg-amber-200/70 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                  {f.severity}
                                </span>
                              )}
                            </div>
                            {f.reason && <p className="mt-1 text-amber-800">{f.reason}</p>}
                            {f.suggestedAction && (
                              <p className="mt-1 font-semibold text-amber-900">Recommended action: {f.suggestedAction}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </section>

            {/* Where Is Your Money Going? */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-[#172D3A]">Where Is Your Money Going?</h3>
              {(() => {
                const cats = [
                  { label: "Consultation", amount: bill.consultationFee || 0 },
                  { label: "Diagnostics", amount: bill.diagnosticFee || 0 },
                  { label: "Laboratory", amount: bill.labFee || 0 },
                  { label: "Medicines", amount: bill.medicineFee || 0 },
                  { label: "Other Expenses", amount: bill.otherFee || 0 },
                ].filter((c) => c.amount > 0);
                const maxAmt = Math.max(...cats.map((c) => c.amount), 1);
                if (cats.length === 0) {
                  return (
                    <p className="mt-3 text-xs text-[#64748B]">
                      Category-level amounts were not available on this document.
                    </p>
                  );
                }
                return (
                  <div className="mt-4 space-y-3">
                    {cats.map((c) => (
                      <div key={c.label} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span>{c.label}</span>
                          <span className="font-bold">₹{c.amount.toFixed(2)}</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#167D61]"
                            style={{ width: `${Math.round((c.amount / maxAmt) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </section>

          </>
        )}
      </div>
    </DashboardShell>
  );
}
