"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { doctorNav } from "@/components/layout/role-nav";
import { CheckCircle2, Loader2 } from "lucide-react";

interface DoctorApp {
  id: string;
  appointmentCode: string;
  patientName: string;
  appointmentDate: string;
  timeSlot: string;
  status: string;
}

export default function DoctorConsultationPage() {
  const [appointments, setAppointments] = useState<DoctorApp[]>([]);
  const [appointmentId, setAppointmentId] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [medication, setMedication] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/appointments", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const active = (d.appointments || []).filter(
          (a: DoctorApp) => a.status !== "COMPLETED" && a.status !== "CANCELLED"
        );
        setAppointments(active);
        if (active.length > 0) setAppointmentId(active[0].id);
      })
      .catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      const res = await fetch("/api/doctor/consultation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId, diagnosis, notes, medication, followUpDate }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save consultation.");
        return;
      }
      setSaved(true);
      setDiagnosis("");
      setNotes("");
      setMedication("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell roleLabel="Doctor Portal" navItems={doctorNav}>
      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-2xl font-bold text-[#24352C]">Consultation &amp; Visit Summary</h1>

        {saved && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            Consultation completed! Digital Visit Summary, Medical History, and Follow-up saved to PostgreSQL.
          </div>
        )}
        {error && <div className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>}

        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-[#DCE5DC] bg-white p-6 shadow-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold">Select Active Appointment</label>
            <select
              value={appointmentId}
              onChange={(e) => setAppointmentId(e.target.value)}
              className="w-full rounded-xl border border-[#DCE5DC] px-3 py-2 text-sm"
            >
              {appointments.length === 0 ? (
                <option value="">No active appointments</option>
              ) : (
                appointments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.appointmentCode} — {a.patientName} ({a.appointmentDate} {a.timeSlot})
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Diagnosis</label>
            <input
              type="text"
              required
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g., Acute Viral Upper Respiratory Infection"
              className="w-full rounded-xl border border-[#DCE5DC] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Consultation Notes &amp; Treatment Plan</label>
            <textarea
              rows={3}
              required
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Clinical observations, vitals, and treatment plan..."
              className="w-full rounded-xl border border-[#DCE5DC] p-3 text-sm"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Prescribed Medication (Optional)</label>
              <input
                type="text"
                value={medication}
                onChange={(e) => setMedication(e.target.value)}
                placeholder="e.g., Paracetamol 500mg"
                className="w-full rounded-xl border border-[#DCE5DC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Recommended Follow-up Date (Optional)</label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5DC] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving || !appointmentId}
            className="inline-flex items-center gap-2 rounded-xl bg-[#38845D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#244C3B] disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Complete Consultation &amp; Publish Visit Summary
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
