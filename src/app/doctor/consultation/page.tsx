"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { doctorNav } from "@/components/layout/role-nav";
import { CheckCircle2 } from "lucide-react";

export default function DoctorConsultationPage() {
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [prescription, setPrescription] = useState("");
  const [saved, setSaved] = useState(false);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(true);
  }

  return (
    <DashboardShell roleLabel="Doctor Portal" navItems={doctorNav}>
      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-2xl font-bold text-[#18313D]">Consultation & Visit Summary</h1>

        {saved && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            Visit summary, consultation notes, and prescription saved!
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold">Diagnosis</label>
            <input
              type="text"
              required
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g., Acute Viral Upper Respiratory Infection"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Consultation Notes</label>
            <textarea
              rows={3}
              required
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Clinical observations, vitals, and treatment plan..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Prescription & Medication Instructions</label>
            <textarea
              rows={2}
              value={prescription}
              onChange={(e) => setPrescription(e.target.value)}
              placeholder="e.g., Paracetamol 500mg SOS, Hydration..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#087F8C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#066570]"
          >
            Complete Consultation & Publish Visit Summary
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
