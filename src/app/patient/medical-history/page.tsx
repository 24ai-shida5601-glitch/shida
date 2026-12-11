"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { formatDate } from "@/lib/utils";
import { FileText, Pill, AlertCircle, Plus, Search, Pencil, Loader2 } from "lucide-react";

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
