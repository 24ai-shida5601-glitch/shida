"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import {
  FileText,
  Upload,
  Download,
  Pill,
  Activity,
  Stethoscope,
  Sparkles,
  Trash2,
  Eye,
  AlertTriangle,
} from "lucide-react";

interface MedicalHistoryItem {
  id: string;
  condition: string;
  diagnosedAt: string;
  notes: string;
  status: string;
}

interface MedicalRecordItem {
  id: string;
  title: string;
  recordType: string;
  summary: string;
  recordedAt: string;
}

interface PrescriptionItem {
  id: string;
  medication: string;
  dosage: string;
  frequency: string;
  durationDays: number;
  instructions: string;
  doctorName: string;
  departmentName: string;
  prescribedAt: string;
}

interface MedicalHistoryData {
  patientName?: string;
  chronicConditions: string;
  histories: MedicalHistoryItem[];
  records: MedicalRecordItem[];
  prescriptions: PrescriptionItem[];
}

interface AnalyzedLabResult {
  testName: string;
  value: string;
  unit?: string;
  referenceRange?: string;
  status?: string;
  explanation?: string;
}

interface AnalyzedReport {
  fileName: string;
  summary: string;
  reportDate?: string;
  labResults?: AnalyzedLabResult[];
}

type TabKey = "overview" | "reports" | "visits" | "conditions" | "prescriptions";

export default function MedicalHistoryPage() {
  const [data, setData] = useState<MedicalHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [viewingRecord, setViewingRecord] = useState<MedicalRecordItem | null>(null);

  // AI Report Analyzer state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");
  const [analyzedReport, setAnalyzedReport] = useState<AnalyzedReport | null>(null);
  const [reportQuestion, setReportQuestion] = useState("");
  const [askingReport, setAskingReport] = useState(false);
  const [reportAnswer, setReportAnswer] = useState("");

  async function handleAskReport(e: React.FormEvent) {
    e.preventDefault();
    if (!analyzedReport || !reportQuestion.trim()) return;
    setAskingReport(true);
    setReportAnswer("");
    try {
      const res = await fetch("/api/ai/analyze-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: reportQuestion.trim(), reportSummary: analyzedReport }),
      });
      const json = await res.json();
      setReportAnswer(json.answer || json.error || "Unable to answer right now.");
    } catch {
      setReportAnswer("Network error while asking AI.");
    } finally {
      setAskingReport(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/patient/medical-history");
      if (res.ok) {
        setData(await res.json());
      }
    } catch {
      // handled by empty state
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteRecord(recordId: string) {
    if (!confirm("Delete this medical record?")) return;
    await fetch(`/api/patient/medical-history?recordId=${encodeURIComponent(recordId)}`, {
      method: "DELETE",
    });
    load();
  }

  function handleSelectFile(file: File | null) {
    setAnalyzeError("");
    setAnalyzedReport(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setAnalyzeError("File size must be under 10 MB.");
      return;
    }
    setSelectedFile(file);
  }

  async function handleAnalyzeSelectedFile() {
    if (!selectedFile) return;
    setAnalyzeError("");
    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      const res = await fetch("/api/ai/analyze-report", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) {
        setAnalyzeError(json.error || "Unable to analyze report.");
      } else {
        const payload = json.analysis || json;
        setAnalyzedReport({
          fileName: selectedFile.name,
          summary: payload.summary || payload.explanation || "Report analyzed.",
          reportDate: payload.consultationDate || "",
          labResults: Array.isArray(payload.labResults) ? payload.labResults : [],
        });
      }
    } catch {
      setAnalyzeError("Failed to upload and analyze report.");
    } finally {
      setAnalyzing(false);
    }
  }

  const lastUpdated = useMemo(() => {
    if (!data) return "—";
    const dates = [
      ...data.records.map((r) => r.recordedAt),
      ...data.histories.map((h) => h.diagnosedAt),
      ...data.prescriptions.map((p) => p.prescribedAt),
    ].sort();
    return dates.length > 0 ? dates[dates.length - 1] : "No records yet";
  }, [data]);

  const reports = useMemo(
    () => (data?.records || []).filter((r) => r.recordType !== "Consultation"),
    [data]
  );
  const visits = useMemo(
    () => (data?.records || []).filter((r) => r.recordType === "Consultation"),
    [data]
  );

  const recentActivities = useMemo(() => {
    if (!data) return [];
    const items = [
      ...data.records.map((r) => ({ id: r.id, date: r.recordedAt, label: `${r.recordType}: ${r.title}` })),
      ...data.histories.map((h) => ({ id: h.id, date: h.diagnosedAt, label: `Condition recorded: ${h.condition}` })),
      ...data.prescriptions.map((p) => ({ id: p.id, date: p.prescribedAt, label: `Prescription added: ${p.medication}` })),
    ];
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  }, [data]);

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: "overview", label: "Overview" },
    { key: "reports", label: "My Reports", count: reports.length },
    { key: "visits", label: "Doctor Visits", count: visits.length },
    { key: "conditions", label: "My Conditions", count: data?.histories.length ?? 0 },
    { key: "prescriptions", label: "Prescriptions", count: data?.prescriptions.length ?? 0 },
  ];

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="space-y-6 text-[#172D3A]">
        {/* Compact Patient Information Panel */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#172D3A]">My Health File</h1>
            <p className="mt-0.5 text-sm text-[#64748B]">
              Your complete health information, organized in one simple place.
            </p>
            <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#64748B]">
              <span>
                Patient: <strong className="text-[#172D3A]">{data?.patientName || "—"}</strong>
              </span>
              <span>
                Last updated: <strong className="text-[#172D3A]">{lastUpdated}</strong>
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#167D61] shadow-sm hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Download Health Summary
          </button>
        </div>

        {/* 5-Tab Health File Navigation */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === t.key
                  ? "bg-[#167D61] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-[#64748B] hover:text-[#172D3A]"
              }`}
            >
              {t.label}
              {t.count !== undefined && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${activeTab === t.key ? "bg-white/20 text-white" : "bg-slate-100 text-[#172D3A]"}`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 1. OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-[#172D3A]">Recent Health Activity</h2>
              {loading ? (
                <div className="mt-4 h-24 animate-pulse rounded-xl bg-slate-100" />
              ) : recentActivities.length === 0 ? (
                <p className="mt-4 text-xs text-[#64748B]">No medical information has been added yet.</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {recentActivities.map((act) => (
                    <li key={act.id} className="flex items-center justify-between rounded-xl bg-[#F7FAF9] px-4 py-3 text-xs">
                      <span className="font-medium text-[#172D3A]">{act.label}</span>
                      <span className="text-[#64748B]">{act.date}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-[#172D3A]">Important Health Information</h2>
              {!data || (data.histories.length === 0 && data.prescriptions.length === 0) ? (
                <p className="mt-4 text-xs text-[#64748B]">No medical information has been added yet.</p>
              ) : (
                <div className="mt-4 space-y-3 text-xs">
                  <div className="rounded-xl bg-[#F7FAF9] p-4">
                    <p className="font-semibold text-[#167D61]">Verified Conditions ({data.histories.length})</p>
                    <p className="mt-1 text-[#64748B]">
                      {data.histories.length > 0 ? data.histories.map((h) => h.condition).join(", ") : "None recorded"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F7FAF9] p-4">
                    <p className="font-semibold text-[#167D61]">Active Prescriptions ({data.prescriptions.length})</p>
                    <p className="mt-1 text-[#64748B]">
                      {data.prescriptions.length > 0 ? data.prescriptions.map((p) => p.medication).join(", ") : "None recorded"}
                    </p>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* 2. MY REPORTS TAB */}
        {activeTab === "reports" && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#168365]" />
                <h2 className="text-base font-bold text-[#172D3A]">Upload &amp; Analyze Medical Report</h2>
              </div>
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleSelectFile(e.dataTransfer.files?.[0] || null);
                }}
                className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-[#F7FAF9] p-6 text-center hover:border-[#168365]"
              >
                <Upload className="h-6 w-6 text-[#168365]" />
                <span className="mt-2 text-xs font-semibold text-[#172D3A]">
                  Drag &amp; drop PDF, JPG, JPEG, or PNG (Max 10 MB)
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
                />
              </label>

              {selectedFile && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F7FAF9] px-4 py-3 text-xs">
                  <span className="font-semibold">{selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleSelectFile(null)} className="text-rose-600 font-semibold">Remove</button>
                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={handleAnalyzeSelectedFile}
                      className="rounded-lg bg-[#168365] px-4 py-1.5 font-semibold text-white disabled:opacity-50"
                    >
                      {analyzing ? "Analyzing..." : "Analyze Report with AI"}
                    </button>
                  </div>
                </div>
              )}

              {analyzeError && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">
                  <AlertTriangle className="h-4 w-4" />
                  {analyzeError}
                </div>
              )}

              {analyzedReport && (
                <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-[#F7FAF9] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#172D3A]">What Does This Mean for You? — {analyzedReport.fileName}</h3>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#167D61]"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </button>
                  </div>

                  {analyzedReport.labResults && analyzedReport.labResults.length > 0 && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#E8F5F1] text-[#172D3A]">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Test</th>
                            <th className="px-3 py-2 font-semibold">Your Result</th>
                            <th className="px-3 py-2 font-semibold">Reference Range</th>
                            <th className="px-3 py-2 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {analyzedReport.labResults.map((row, idx) => (
                            <tr key={idx}>
                              <td className="px-3 py-2 font-semibold">{row.testName}</td>
                              <td className="px-3 py-2">{row.value} {row.unit || ""}</td>
                              <td className="px-3 py-2 text-[#64748B]">{row.referenceRange || "Not supplied"}</td>
                              <td className="px-3 py-2 font-semibold">{row.status || "Unknown"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{analyzedReport.summary}</p>

                  <div className="border-t border-slate-200 pt-3">
                    <p className="text-xs font-bold text-[#172D3A]">Ask AI About Your Report</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[
                        "How is my health based on this report?",
                        "Which values are abnormal?",
                        "What does my hemoglobin level mean?",
                        "What should I discuss with my doctor?",
                      ].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setReportQuestion(q)}
                          className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-[#167D61] hover:bg-[#E8F5F1]"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                    <form onSubmit={handleAskReport} className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={reportQuestion}
                        onChange={(e) => setReportQuestion(e.target.value)}
                        placeholder="e.g., What does this test measure? Which doctor should I consult?"
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#172D3A]"
                      />
                      <button
                        type="submit"
                        disabled={askingReport || !reportQuestion.trim()}
                        className="rounded-xl bg-[#167D61] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        {askingReport ? "Asking..." : "Ask"}
                      </button>
                    </form>
                    {reportAnswer && (
                      <p className="mt-2 whitespace-pre-wrap rounded-xl bg-white p-3 text-xs text-[#172D3A]">{reportAnswer}</p>
                    )}
                  </div>

                  <p className="text-[11px] text-[#64748B]">
                    SmartCare AI provides educational explanations of medical reports. It does not replace a qualified healthcare professional or provide a confirmed diagnosis.
                  </p>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-[#172D3A]">Saved Reports</h2>
              {reports.length === 0 ? (
                <p className="mt-3 text-xs text-[#64748B]">No medical reports uploaded yet.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {reports.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-[#167D61]" />
                        <div>
                          <p className="font-bold text-[#172D3A]">{r.title}</p>
                          <p className="text-[#64748B]">{r.recordType} • {r.recordedAt}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setViewingRecord(r)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold">
                          <Eye className="h-3.5 w-3.5 text-[#167D61]" /> View
                        </button>
                        <button type="button" onClick={() => handleDeleteRecord(r.id)} aria-label="Delete report" className="text-slate-400 hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* 3. DOCTOR VISITS TAB */}
        {activeTab === "visits" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-[#167D61]" />
              <h2 className="text-base font-bold text-[#172D3A]">Doctor Visits</h2>
            </div>
            {visits.length === 0 ? (
              <p className="mt-3 text-xs text-[#64748B]">No doctor consultations recorded yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {visits.map((v) => (
                  <div key={v.id} className="rounded-xl border border-slate-200 bg-[#F7FAF9] p-4 text-xs">
                    <div className="flex justify-between">
                      <span className="font-bold text-[#172D3A]">{v.title}</span>
                      <span className="text-[#64748B]">{v.recordedAt}</span>
                    </div>
                    {v.summary && <p className="mt-1.5 text-slate-600">{v.summary}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 4. MY CONDITIONS TAB */}
        {activeTab === "conditions" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#167D61]" />
              <h2 className="text-base font-bold text-[#172D3A]">My Conditions</h2>
            </div>
            {!data || data.histories.length === 0 ? (
              <p className="mt-3 text-xs text-[#64748B]">No medical conditions recorded yet.</p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {data.histories.map((h) => (
                  <div key={h.id} className="rounded-xl border border-slate-200 bg-[#F7FAF9] p-4 text-xs">
                    <div className="flex justify-between">
                      <span className="font-bold text-[#172D3A]">{h.condition}</span>
                      <span className="rounded-full bg-[#E8F5F1] px-2 py-0.5 text-[10px] font-semibold text-[#167D61]">{h.status}</span>
                    </div>
                    <p className="mt-1 text-[#64748B]">Recorded: {h.diagnosedAt}</p>
                    {h.notes && <p className="mt-1.5 text-slate-600">{h.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 5. PRESCRIPTIONS TAB */}
        {activeTab === "prescriptions" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Pill className="h-5 w-5 text-[#167D61]" />
              <h2 className="text-base font-bold text-[#172D3A]">Prescriptions</h2>
            </div>
            {!data || data.prescriptions.length === 0 ? (
              <p className="mt-3 text-xs text-[#64748B]">No documented prescriptions yet.</p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {data.prescriptions.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 bg-[#F7FAF9] p-4 text-xs">
                    <p className="font-bold text-[#172D3A]">{p.medication}</p>
                    <p className="mt-1 text-[#64748B]">{p.dosage} • {p.frequency} • {p.durationDays} days</p>
                    <p className="mt-1 text-[#64748B]">{p.doctorName} ({p.departmentName}) • {p.prescribedAt}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* View Record Modal */}
        {viewingRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <span className="inline-block rounded-full bg-[#E8F5F1] px-2.5 py-0.5 text-xs font-semibold text-[#167D61]">
                {viewingRecord.recordType}
              </span>
              <h3 className="mt-2 text-lg font-bold text-[#172D3A]">{viewingRecord.title}</h3>
              <p className="mt-1 text-xs text-[#64748B]">Date: {viewingRecord.recordedAt}</p>
              <p className="mt-4 whitespace-pre-wrap text-sm text-slate-700">
                {viewingRecord.summary || "No additional description recorded."}
              </p>
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewingRecord(null)}
                  className="rounded-xl bg-[#167D61] px-4 py-2 text-xs font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
