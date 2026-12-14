"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import {
  FileText,
  Upload,
  Download,
  Search,
  Calendar,
  Pill,
  Activity,
  Stethoscope,
  Sparkles,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  MoreVertical,
  Eye,
  Pencil,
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
  doctorName?: string;
  labResults?: AnalyzedLabResult[];
}

export default function MedicalHistoryPage() {
  const [data, setData] = useState<MedicalHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "CONDITIONS" | "REPORTS" | "PRESCRIPTIONS">("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  // Add Medical Record modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalTab, setModalTab] = useState<"upload" | "manual">("upload");
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState("Lab Report");
  const [newDoctor, setNewDoctor] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newDate, setNewDate] = useState("");
  const [savingRecord, setSavingRecord] = useState(false);
  const [recordMsg, setRecordMsg] = useState("");
  const [reviewReady, setReviewReady] = useState(false);

  // View / Edit / Menu state
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [viewingRecord, setViewingRecord] = useState<MedicalRecordItem | null>(null);
  const [editingRecord, setEditingRecord] = useState<MedicalRecordItem | null>(null);

  // AI Report Analyzer state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");
  const [analyzedReport, setAnalyzedReport] = useState<AnalyzedReport | null>(null);

  useEffect(() => {
    setNewDate(new Date().toISOString().split("T")[0]);
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/patient/medical-history");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      // handled by empty state
    } finally {
      setLoading(false);
    }
  }

  async function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSavingRecord(true);
    setRecordMsg("");
    const fullSummary = [newDoctor.trim() ? `Doctor: ${newDoctor.trim()}` : "", newSummary.trim()]
      .filter(Boolean)
      .join(" • ");
    try {
      const res = await fetch("/api/patient/medical-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          recordType: newType,
          summary: fullSummary,
          recordedAt: newDate,
        }),
      });
      if (res.ok) {
        setNewTitle("");
        setNewDoctor("");
        setNewSummary("");
        setReviewReady(false);
        setShowAddModal(false);
        setRecordMsg("Medical record saved successfully.");
        load();
      } else {
        setRecordMsg("Failed to add medical record.");
      }
    } catch {
      setRecordMsg("Network error while saving record.");
    } finally {
      setSavingRecord(false);
    }
  }

  async function handleUpdateRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRecord || !editingRecord.title.trim()) return;
    setSavingRecord(true);
    try {
      const res = await fetch("/api/patient/medical-history", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recordId: editingRecord.id,
          title: editingRecord.title.trim(),
          recordType: editingRecord.recordType,
          summary: editingRecord.summary,
          recordedAt: editingRecord.recordedAt,
        }),
      });
      if (res.ok) {
        setEditingRecord(null);
        setRecordMsg("Medical record updated.");
        load();
      }
    } finally {
      setSavingRecord(false);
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
        setAnalyzedReport({
          fileName: selectedFile.name,
          summary: json.summary || json.explanation || "Report analyzed.",
          reportDate: json.consultationDate || "",
          doctorName: json.doctorName || "",
          labResults: Array.isArray(json.labResults) ? json.labResults : [],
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

  const filteredRecords = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const list = data.records.filter((r) => {
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.recordType.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q)
      );
    });
    return list.sort((a, b) =>
      sortOrder === "newest"
        ? b.recordedAt.localeCompare(a.recordedAt)
        : a.recordedAt.localeCompare(b.recordedAt)
    );
  }, [data, search, sortOrder]);

  const initials = (data?.patientName || "P")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="space-y-6 text-[#172D3A]">
        {/* 1. Modern Page Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#167D61] text-lg font-bold text-white shadow-sm">
              {initials}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172D3A]">My Medical Records</h1>
              <p className="mt-0.5 text-sm text-[#64748B]">
                Your health information, medical reports, and consultation history in one place.
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Last updated: <span className="font-semibold text-[#172D3A]">{lastUpdated}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#172D3A] shadow-sm hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-[#167D61]" />
              Download Medical History
            </button>
          </div>
        </div>

        {recordMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            {recordMsg}
          </div>
        )}

        {/* 2. Patient Health Overview */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#20A58A]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B]">Medical Records</span>
              <FileText className="h-5 w-5 text-[#167D61]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#172D3A]">{data?.records.length ?? 0}</p>
            <p className="mt-1 text-xs text-[#64748B]">Uploaded &amp; documented reports</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#20A58A]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B]">Consultations</span>
              <Stethoscope className="h-5 w-5 text-[#20A58A]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#172D3A]">
              {(data?.records.filter((r) => r.recordType === "Consultation").length ?? 0) +
                (data?.histories.length ?? 0)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">Recorded clinical visits</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#20A58A]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B]">Existing Conditions</span>
              <Activity className="h-5 w-5 text-[#167D61]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#172D3A]">{data?.histories.length ?? 0}</p>
            <p className="mt-1 text-xs text-[#64748B]">Documented conditions</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#20A58A]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B]">Medications</span>
              <Pill className="h-5 w-5 text-[#20A58A]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#172D3A]">{data?.prescriptions.length ?? 0}</p>
            <p className="mt-1 text-xs text-[#64748B]">Prescribed medications</p>
          </div>
        </div>

        {/* 3. Existing Conditions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#172D3A]">Existing Conditions</h2>
              <p className="text-xs text-[#64748B]">Verified medical conditions from your health record</p>
            </div>
          </div>

          {loading ? (
            <div className="mt-4 h-24 animate-pulse rounded-xl bg-slate-100" />
          ) : !data || data.histories.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#F7FAF9] p-8 text-center">
              <p className="text-sm font-semibold text-[#172D3A]">No medical conditions recorded yet.</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Only conditions explicitly documented by you or your doctor appear here.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.histories.map((h) => (
                <div key={h.id} className="rounded-xl border border-slate-200 bg-[#F7FAF9] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#172D3A]">{h.condition}</h3>
                    <span className="rounded-full bg-[#E8F5F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#167D61]">
                      {h.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">Recorded: {h.diagnosedAt}</p>
                  {h.notes && <p className="mt-2 text-xs text-slate-600">{h.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. AI Medical Report Analyzer */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#168365]" />
            <div>
              <h2 className="text-lg font-bold text-[#172D3A]">AI Medical Report Analyzer</h2>
              <p className="text-xs text-[#64748B]">
                Upload your medical report and understand your results easily.
              </p>
            </div>
          </div>

          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleSelectFile(e.dataTransfer.files?.[0] || null);
            }}
            className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-[#F7FAF9] p-6 text-center transition hover:border-[#168365]"
          >
            <Upload className="h-7 w-7 text-[#168365]" />
            <span className="mt-2 text-sm font-semibold text-[#172D3A]">
              Drag &amp; drop your report here, or Browse Files
            </span>
            <span className="mt-1 text-xs text-[#64748B]">PDF, JPG, JPEG, PNG • Max 10 MB</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
            />
          </label>

          {selectedFile && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F7FAF9] px-4 py-3">
              <div>
                <p className="text-xs font-bold text-[#172D3A]">{selectedFile.name}</p>
                <p className="text-[11px] text-[#64748B]">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const url = URL.createObjectURL(selectedFile);
                    window.open(url, "_blank", "noopener,noreferrer");
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#172D3A] hover:bg-slate-50"
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectFile(null)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Remove
                </button>
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={handleAnalyzeSelectedFile}
                  className="rounded-lg bg-[#168365] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#12664F] disabled:opacity-50"
                >
                  {analyzing ? "Analyzing..." : "Analyze Report"}
                </button>
              </div>
            </div>
          )}

          {analyzeError && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
              <AlertTriangle className="h-4 w-4" />
              {analyzeError}
            </div>
          )}

          {analyzedReport && (
            <div className="mt-5 space-y-4 rounded-2xl border border-slate-200 bg-[#F7FAF9] p-5">
              {/* Report Overview */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-base font-bold text-[#172D3A]">
                    Report Overview: {analyzedReport.fileName}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {analyzedReport.reportDate ? `Date: ${analyzedReport.reportDate} • ` : ""}
                    {analyzedReport.labResults?.length ?? 0} test(s) identified
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#168365] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Analysis Summary
                </button>
              </div>

              {/* Extracted Test Results */}
              {analyzedReport.labResults && analyzedReport.labResults.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#E8F5F1] text-[#172D3A]">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">Test Name</th>
                        <th className="px-3 py-2.5 font-semibold">Measured Value</th>
                        <th className="px-3 py-2.5 font-semibold">Reference Range</th>
                        <th className="px-3 py-2.5 font-semibold">Status</th>
                        <th className="px-3 py-2.5 font-semibold">Simple Explanation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analyzedReport.labResults.map((row, idx) => {
                        const st = (row.status || "Unknown").toLowerCase();
                        const badgeClass =
                          st === "high" || st === "low" || st.includes("above") || st.includes("below")
                            ? "bg-amber-100 text-amber-800"
                            : st === "normal" || st.includes("within")
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600";
                        return (
                          <tr key={idx}>
                            <td className="px-3 py-2.5 font-semibold text-[#172D3A]">{row.testName}</td>
                            <td className="px-3 py-2.5 text-[#172D3A]">
                              {row.value} {row.unit || ""}
                            </td>
                            <td className="px-3 py-2.5 text-[#64748B]">{row.referenceRange || "Not supplied"}</td>
                            <td className="px-3 py-2.5">
                              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}>
                                {row.status || "Not Enough Info"}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-slate-600">{row.explanation || "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Simple Explanation & Doctor Consultation Guidance */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#168365]">
                  Simple Explanation &amp; Doctor Consultation Guidance
                </h4>
                <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                  {analyzedReport.summary}
                </p>
              </div>

              <p className="text-[11px] font-medium text-[#64748B]">
                AI-generated explanations are informational and are not a medical diagnosis. Please consult a qualified doctor to interpret these results.
              </p>
            </div>
          )}
        </section>

        {/* 5. Search & Filter + Consultation Timeline */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#172D3A]">Consultation &amp; Medical Timeline</h2>
              <p className="text-xs text-[#64748B]">Chronological view of your documented records</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search records..."
                  className="rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-[#172D3A] focus:border-[#167D61] focus:outline-none"
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as typeof filterType)}
                aria-label="Filter record type"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#172D3A]"
              >
                <option value="ALL">All Records</option>
                <option value="REPORTS">Medical Reports</option>
                <option value="PRESCRIPTIONS">Prescriptions</option>
              </select>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
                aria-label="Sort order"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#172D3A]"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>

          {filterType !== "PRESCRIPTIONS" && (
            <div className="mt-5 space-y-3 border-l-2 border-[#E8F5F1] pl-4">
              {filteredRecords.length === 0 ? (
                <p className="text-xs text-[#64748B]">No medical records found.</p>
              ) : (
                filteredRecords.map((rec) => (
                  <div key={rec.id} className="relative rounded-xl border border-slate-200 bg-[#F7FAF9] p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-full bg-[#E8F5F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#167D61]">
                          {rec.recordType}
                        </span>
                        <h3 className="mt-1 text-sm font-bold text-[#172D3A]">{rec.title}</h3>
                        <p className="mt-0.5 text-xs text-[#64748B]">{rec.recordedAt}</p>
                      </div>
                      <div className="relative flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingRecord(rec)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#172D3A] hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#167D61]" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(openMenuId === rec.id ? null : rec.id)}
                          aria-label="More actions"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                        {openMenuId === rec.id && (
                          <div className="absolute right-0 top-8 z-20 w-32 rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRecord(rec);
                                setOpenMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-[#172D3A] hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5 text-[#167D61]" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                handleDeleteRecord(rec.id);
                              }}
                              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    {rec.summary && <p className="mt-2 line-clamp-2 text-xs text-slate-600">{rec.summary}</p>}
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        {/* 6. Medication History */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#172D3A]">Medication History</h2>
              <p className="text-xs text-[#64748B]">Documented prescriptions from your consultations</p>
            </div>
            <Link
              href="/patient/appointments"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#167D61] hover:bg-slate-50"
            >
              <Calendar className="h-3.5 w-3.5" />
              View Appointments
            </Link>
          </div>

          {!data || data.prescriptions.length === 0 ? (
            <p className="mt-4 text-xs text-[#64748B]">No documented prescriptions yet.</p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {data.prescriptions.map((p) => (
                <div key={p.id} className="rounded-xl border border-slate-200 bg-[#F7FAF9] p-4">
                  <div className="flex items-start justify-between">
                    <h3 className="text-sm font-bold text-[#172D3A]">{p.medication}</h3>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Active
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {p.dosage} • {p.frequency} • {p.durationDays} days
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Prescribed by {p.doctorName} ({p.departmentName}) on {p.prescribedAt}
                  </p>
                  {p.instructions && <p className="mt-2 text-xs text-slate-600">{p.instructions}</p>}
                </div>
              ))}
            </div>
          )}
        </section>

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

        {/* Edit Record Modal */}
        {editingRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form
              onSubmit={handleUpdateRecord}
              className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            >
              <h3 className="text-lg font-bold text-[#172D3A]">Edit Medical Record</h3>
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  required
                  value={editingRecord.title}
                  onChange={(e) => setEditingRecord({ ...editingRecord, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#172D3A]"
                />
                <input
                  type="date"
                  value={editingRecord.recordedAt}
                  onChange={(e) => setEditingRecord({ ...editingRecord, recordedAt: e.target.value })}
                  aria-label="Edit record date"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#172D3A]"
                />
                <textarea
                  rows={3}
                  value={editingRecord.summary}
                  onChange={(e) => setEditingRecord({ ...editingRecord, summary: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#172D3A]"
                />
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-[#172D3A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRecord}
                  className="rounded-xl bg-[#167D61] px-4 py-2 text-xs font-semibold text-white"
                >
                  {savingRecord ? "Saving..." : "Update"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
