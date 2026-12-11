"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { formatDate } from "@/lib/utils";
import { Printer, Search, FileText, Loader2 } from "lucide-react";

interface SummaryItem {
  id: string;
  appointmentCode: string;
  consultationDate: string;
  doctorName: string;
  departmentName: string;
  diagnosis: string;
  treatmentPlan: string;
  instructions: string;
  followUpDate: string | null;
}

export default function VisitSummariesPage() {
  const [summaries, setSummaries] = useState<SummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/patient/visit-summaries", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setSummaries(data.summaries || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const departments = ["ALL", ...Array.from(new Set(summaries.map((s) => s.departmentName)))];
  const q = search.trim().toLowerCase();
  const filtered = summaries.filter((s) => {
    if (deptFilter !== "ALL" && s.departmentName !== deptFilter) return false;
    if (!q) return true;
    return (
      s.doctorName.toLowerCase().includes(q) ||
      s.departmentName.toLowerCase().includes(q) ||
      s.diagnosis.toLowerCase().includes(q) ||
      s.appointmentCode.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">Digital Visit Summaries</h1>
          <Link
            href="/patient/medical-history"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#26364C] bg-[#16243A] px-3.5 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22334D]"
          >
            <FileText className="h-4 w-4" /> View Medical History
          </Link>
        </div>

        {/* Search & Department Filter */}
        <div className="flex flex-wrap gap-3 rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by doctor, diagnosis, or appointment ID..."
              className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] py-2 pl-9 pr-3 text-sm text-white"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-xs text-white"
          >
            {departments.map((d) => (
              <option key={d} value={d}>{d === "ALL" ? "All Departments" : d}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-[#94A3B8]">
            <Loader2 className="h-5 w-5 animate-spin text-[#22D3EE]" /> Loading visit summaries...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-8 text-center text-sm text-[#94A3B8]">
            No digital visit summaries found. Completed consultations will appear here automatically.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((s) => (
              <div key={s.id} className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#26364C] pb-4">
                  <div>
                    <span className="text-xs font-bold text-[#22D3EE]">
                      {s.appointmentCode} • {formatDate(s.consultationDate)}
                    </span>
                    <h2 className="text-lg font-bold text-white">
                      {s.doctorName} • {s.departmentName}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#06B6D4] px-3.5 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#06B6D4]/10"
                  >
                    <Printer className="h-4 w-4" />
                    Download / Print PDF
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-[#94A3B8]">Diagnosis</p>
                    <p className="font-medium text-white">{s.diagnosis}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#94A3B8]">Recommended Follow-up</p>
                    <p className="font-medium text-white">
                      {s.followUpDate ? formatDate(s.followUpDate) : "As needed"}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs font-semibold text-[#94A3B8]">Treatment Plan &amp; Instructions</p>
                    <p className="text-[#CBD5E1]">{s.treatmentPlan}</p>
                    {s.instructions && <p className="mt-1 text-xs text-[#94A3B8]">{s.instructions}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
