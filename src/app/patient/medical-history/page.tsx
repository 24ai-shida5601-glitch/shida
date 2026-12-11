"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { formatDate } from "@/lib/utils";
import { FileText, Pill, AlertCircle, Plus, Search, Pencil, Loader2, Upload, Sparkles, CheckCircle2, Send } from "lucide-react";

interface MedicalData {
  allergies: string;
  chronicConditions: string;
  histories: { id: string; condition: string; diagnosedAt: string; notes: string; status: string }[];
  records: { id: string; title: string; recordType: string; summary: string; recordedAt: string }[];
  prescriptions: {
    id: string;
    medication: string;
    dosage: string;
    frequency: string;
    durationDays: number;
    doctorName: string;
    departmentName: string;
    prescribedAt: string;
  }[];
}

export default function MedicalHistoryPage() {
  const [data, setData] = useState<MedicalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingAllergies, setEditingAllergies] = useState(false);
  const [allergiesInput, setAllergiesInput] = useState("");

  // Add record form
  const [diagnosis, setDiagnosis] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [department, setDepartment] = useState("General Medicine");
  const [consultationDate, setConsultationDate] = useState("");
  const [bp, setBp] = useState("");
  const [pulse, setPulse] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // AI Report Analyzer state
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");
  const [analyzedFile, setAnalyzedFile] = useState("");
  const [analysis, setAnalysis] = useState<{
    conditions: string[];
    labResults: { testName: string; value: string; referenceRange: string; status: string; explanation: string }[];
    medications: { name: string; dosage: string; frequency: string; instructions: string }[];
    allergies: string[];
    doctorName: string;
    consultationDate: string;
    summary: string;
  } | null>(null);
  const [reportQuestion, setReportQuestion] = useState("");
  const [reportAnswer, setReportAnswer] = useState("");
  const [askingReport, setAskingReport] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/patient/medical-history", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setAllergiesInput(json.allergies || "");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/patient/medical-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ diagnosis, doctorName, department, consultationDate, bp, pulse, notes }),
      });
      if (res.ok) {
        setDiagnosis("");
        setDoctorName("");
        setBp("");
        setPulse("");
        setNotes("");
        setShowAdd(false);
        load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function saveAllergies() {
    await fetch("/api/patient/medical-history", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allergies: allergiesInput }),
    });
    setEditingAllergies(false);
    load();
  }

  async function handleFileUpload(file: File | null) {
    if (!file) return;
    setAnalyzeError("");
    setSavedNotice("");
    setAnalysis(null);
    setReportAnswer("");
    setAnalyzing(true);
    setAnalyzedFile(file.name);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/ai/analyze-report", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setAnalyzeError(json.error || "Failed to analyze report.");
        return;
      }
      setAnalysis(json.analysis);
    } catch {
      setAnalyzeError("Network error while analyzing report.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function confirmAndSaveAnalysis() {
    if (!analysis) return;
    const diag = analysis.conditions[0] || `Uploaded Report (${analyzedFile})`;
    const res = await fetch("/api/patient/medical-history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        diagnosis: diag,
        doctorName: analysis.doctorName,
        consultationDate: analysis.consultationDate,
        notes: analysis.summary,
      }),
    });
    if (res.ok) {
      setSavedNotice("Verified report findings saved to your Medical History!");
      load();
    }
  }

  async function askAboutReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportQuestion.trim() || !analysis || askingReport) return;
    setAskingReport(true);
    try {
      const res = await fetch("/api/ai/analyze-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: reportQuestion.trim(), reportSummary: analysis }),
      });
      const json = await res.json();
      setReportAnswer(json.answer || "Unable to answer.");
    } finally {
      setAskingReport(false);
    }
  }

  const q = search.trim().toLowerCase();
  const filteredHistories = (data?.histories || []).filter(
    (h) => !q || h.condition.toLowerCase().includes(q) || h.notes.toLowerCase().includes(q)
  );
  const filteredPrescriptions = (data?.prescriptions || []).filter(
    (p) => !q || p.medication.toLowerCase().includes(q) || p.doctorName.toLowerCase().includes(q)
  );

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">Smart Patient Medical History</h1>
          <button
            type="button"
            onClick={() => setShowAdd(!showAdd)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-[#0B1220] hover:bg-[#0891B2]"
          >
            <Plus className="h-4 w-4" /> Add Medical Record
          </button>
        </div>

        {/* AI Medical Report Analyzer */}
        <div className="rounded-2xl border border-[#DCE5DC] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F0E8] text-[#244C3B]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#24352C]">AI Medical Report Analyzer</h2>
              <p className="text-xs text-[#667B6C]">
                Upload your medical reports (PDF, JPG, PNG) and let SmartCare organize and explain your health information.
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#DCE5DC] bg-[#F5F5EC] p-6 text-center hover:border-[#38845D]">
            <Upload className="h-7 w-7 text-[#38845D]" />
            <span className="mt-2 text-sm font-semibold text-[#24352C]">
              {analyzing ? `Analyzing ${analyzedFile}...` : "Click to upload medical report (PDF, JPG, PNG)"}
            </span>
            <span className="mt-1 text-xs text-[#667B6C]">Max 10 MB • Lab reports, prescriptions, discharge summaries</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files?.[0] || null)}
            />
          </label>

          {analyzeError && <div className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{analyzeError}</div>}
          {savedNotice && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> {savedNotice}
            </div>
          )}

          {analysis && (
            <div className="space-y-4 border-t border-[#DCE5DC] pt-4">
              <div className="rounded-xl bg-[#E8F0E8] p-4 text-sm text-[#24352C]">
                <p className="font-bold">AI Health Summary</p>
                <p className="mt-1 text-xs leading-relaxed">{analysis.summary}</p>
              </div>

              {analysis.labResults?.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold text-[#24352C]">Extracted Laboratory Results</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {analysis.labResults.map((lab, i) => (
                      <div key={i} className="rounded-xl border border-[#DCE5DC] p-3 text-xs">
                        <div className="flex justify-between font-bold">
                          <span>{lab.testName}</span>
                          <span className="text-[#38845D]">{lab.value} ({lab.status})</span>
                        </div>
                        <p className="text-[#667B6C]">Ref: {lab.referenceRange || "N/A"} • {lab.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#667B6C]">
                  AI-generated analysis is for informational purposes only and does not replace professional medical advice.
                </span>
                <button
                  type="button"
                  onClick={confirmAndSaveAnalysis}
                  className="rounded-xl bg-[#38845D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#244C3B]"
                >
                  Confirm &amp; Save to Medical History
                </button>
              </div>

              <form onSubmit={askAboutReport} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={reportQuestion}
                  onChange={(e) => setReportQuestion(e.target.value)}
                  placeholder="Ask a question about this uploaded report..."
                  className="flex-1 rounded-xl border border-[#DCE5DC] px-3 py-2 text-xs"
                />
                <button type="submit" disabled={askingReport} className="rounded-xl bg-[#38845D] px-3 py-2 text-xs font-semibold text-white">
                  {askingReport ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </form>
              {reportAnswer && <div className="rounded-xl bg-[#F5F5EC] p-3 text-xs text-[#24352C]">{reportAnswer}</div>}
            </div>
          )}
        </div>

        {/* Allergies & Conditions */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#FB7185]/30 bg-[#16243A] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#FB7185]">
                <AlertCircle className="h-5 w-5" />
                <h2 className="text-sm font-bold">Allergies</h2>
              </div>
              <button type="button" onClick={() => setEditingAllergies(!editingAllergies)} className="text-xs text-[#22D3EE] hover:underline inline-flex items-center gap-1">
                <Pencil className="h-3 w-3" /> Edit
              </button>
            </div>
            {editingAllergies ? (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={allergiesInput}
                  onChange={(e) => setAllergiesInput(e.target.value)}
                  className="flex-1 rounded-lg border border-[#26364C] bg-[#0F172A] px-2.5 py-1 text-xs text-white"
                />
                <button type="button" onClick={saveAllergies} className="rounded-lg bg-[#06B6D4] px-3 py-1 text-xs font-semibold text-[#0B1220]">
                  Save
                </button>
              </div>
            ) : (
              <p className="mt-2 text-sm text-white">{data?.allergies || "Loading..."}</p>
            )}
          </div>

          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5">
            <div className="flex items-center gap-2 text-[#22D3EE]">
              <FileText className="h-5 w-5" />
              <h2 className="text-sm font-bold">Existing Conditions</h2>
            </div>
            <p className="mt-2 text-sm text-white">{data?.chronicConditions || "Loading..."}</p>
          </div>
        </div>

        {/* Add Medical Record Form */}
        {showAdd && (
          <form onSubmit={handleAddRecord} className="space-y-3 rounded-2xl border border-[#26364C] bg-[#16243A] p-5">
            <h2 className="text-sm font-bold text-white">New Medical Record</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input type="text" required value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Diagnosis (e.g., Seasonal Flu)" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="text" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} placeholder="Doctor Name" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Department" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="date" value={consultationDate} onChange={(e) => setConsultationDate(e.target.value)} className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="text" value={bp} onChange={(e) => setBp(e.target.value)} placeholder="Blood Pressure (e.g., 120/80)" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="text" value={pulse} onChange={(e) => setPulse(e.target.value)} placeholder="Pulse (e.g., 72 bpm)" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            </div>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Doctor's notes..." className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] p-3 text-sm text-white" />
            <button type="submit" disabled={saving} className="rounded-xl bg-[#06B6D4] px-5 py-2 text-xs font-semibold text-[#0B1220]">
              {saving ? "Saving..." : "Save Medical Record"}
            </button>
          </form>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by diagnosis, doctor, or medication..."
            className="w-full rounded-xl border border-[#26364C] bg-[#16243A] py-2 pl-9 pr-3 text-sm text-white"
          />
        </div>

        {/* Chronological Timeline */}
        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-[#94A3B8]">
            <Loader2 className="h-5 w-5 animate-spin text-[#22D3EE]" /> Loading medical history...
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6">
              <h2 className="mb-4 text-lg font-bold text-white">Consultation &amp; Diagnosis Timeline</h2>
              {filteredHistories.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No medical history records found.</p>
              ) : (
                <div className="space-y-4 border-l-2 border-[#06B6D4]/40 pl-4">
                  {filteredHistories.map((h) => (
                    <div key={h.id}>
                      <span className="text-xs font-semibold text-[#22D3EE]">{formatDate(h.diagnosedAt)} • {h.status}</span>
                      <h3 className="text-sm font-bold text-white">{h.condition}</h3>
                      {h.notes && <p className="text-xs text-[#CBD5E1]">{h.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6">
              <h2 className="mb-4 text-lg font-bold text-white">Prescription History</h2>
              {filteredPrescriptions.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No prescriptions recorded.</p>
              ) : (
                <div className="space-y-3">
                  {filteredPrescriptions.map((p) => (
                    <div key={p.id} className="flex items-center gap-3 rounded-xl bg-[#0F172A] p-3 text-xs">
                      <Pill className="h-4 w-4 text-[#22D3EE]" />
                      <div>
                        <p className="font-bold text-white">{p.medication} — {p.dosage}</p>
                        <p className="text-[#94A3B8]">{p.frequency} ({p.durationDays} days) • {p.doctorName} ({p.departmentName}) • {formatDate(p.prescribedAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
