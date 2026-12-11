"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { receptionistNav } from "@/components/layout/role-nav";
import { DEMO_DEPARTMENTS, DEMO_DOCTORS } from "@/lib/demo-store";
import { Plus, Play, CheckCircle2, UserCheck, XCircle, RefreshCw } from "lucide-react";

interface QueueRow {
  id: string;
  appointmentCode: string;
  tokenNumber: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  departmentName: string;
  timeSlot: string;
  status: string;
  estimatedWaitMins: number;
}

export default function ReceptionistQueuePage() {
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const [doctorFilter, setDoctorFilter] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [departmentId, setDepartmentId] = useState(DEMO_DEPARTMENTS[0].id);
  const [doctorId, setDoctorId] = useState(DEMO_DOCTORS[0].id);
  const [symptoms, setSymptoms] = useState("");

  const load = useCallback(async () => {
    const url = doctorFilter ? `/api/receptionist/queue?doctorId=${doctorFilter}` : "/api/receptionist/queue";
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setQueue(data.queue || []);
    }
  }, [doctorFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function addWalkIn(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/receptionist/queue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ patientName, phone, doctorId, departmentId, symptoms }),
    });
    if (res.ok) {
      setPatientName("");
      setPhone("");
      setSymptoms("");
      setShowAdd(false);
      load();
    }
  }

  return (
    <DashboardShell roleLabel="Receptionist Desk" navItems={receptionistNav}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">Doctor-Wise Live Queue Management</h1>
          <div className="flex items-center gap-2">
            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-xs text-white"
            >
              <option value="">All Doctors</option>
              {DEMO_DOCTORS.map((d) => (
                <option key={d.id} value={d.id}>{d.name} ({d.departmentName})</option>
              ))}
            </select>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1 rounded-xl border border-[#26364C] bg-[#16243A] px-3 py-2 text-xs font-semibold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(!showAdd)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-[#0B1220]"
            >
              <Plus className="h-4 w-4" /> Add Walk-In Patient
            </button>
          </div>
        </div>

        {showAdd && (
          <form onSubmit={addWalkIn} className="grid gap-3 rounded-2xl border border-[#26364C] bg-[#16243A] p-5 sm:grid-cols-5">
            <input type="text" required value={patientName} onChange={(e) => setPatientName(e.target.value)} placeholder="Patient Full Name" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Contact Number" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white">
              {DEMO_DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white">
              {DEMO_DOCTORS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <button type="submit" className="rounded-xl bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-[#0B1220]">
              Register &amp; Queue
            </button>
          </form>
        )}

        <div className="space-y-3">
          {queue.map((row) => (
            <div key={row.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-[#164E63] px-2.5 py-0.5 text-xs font-bold text-[#67E8F9]">{row.tokenNumber}</span>
                  <span className="text-xs font-semibold text-[#22D3EE]">{row.status}</span>
                  <span className="text-xs text-[#94A3B8]">Est. Wait: {row.estimatedWaitMins} min</span>
                </div>
                <p className="mt-1 text-base font-bold text-white">{row.patientName}</p>
                <p className="text-xs text-[#94A3B8]">{row.doctorName} • {row.departmentName} • Slot: {row.timeSlot}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {row.status === "CONFIRMED" && (
                  <button type="button" onClick={() => updateStatus(row.id, "CHECKED_IN")} className="inline-flex items-center gap-1 rounded-lg bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-[#0B1220]">
                    <UserCheck className="h-3.5 w-3.5" /> Check In
                  </button>
                )}
                {row.status === "CHECKED_IN" && (
                  <button type="button" onClick={() => updateStatus(row.id, "IN_CONSULTATION")} className="inline-flex items-center gap-1 rounded-lg bg-[#22D3EE] px-3 py-1.5 text-xs font-semibold text-[#0B1220]">
                    <Play className="h-3.5 w-3.5" /> Start Consultation
                  </button>
                )}
                {row.status === "IN_CONSULTATION" && (
                  <button type="button" onClick={() => updateStatus(row.id, "COMPLETED")} className="inline-flex items-center gap-1 rounded-lg bg-[#34D399] px-3 py-1.5 text-xs font-semibold text-[#0B1220]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                  </button>
                )}
                <button type="button" onClick={() => updateStatus(row.id, "CANCELLED")} className="inline-flex items-center gap-1 rounded-lg border border-[#FB7185]/40 px-3 py-1.5 text-xs font-semibold text-[#FB7185]">
                  <XCircle className="h-3.5 w-3.5" /> Cancel
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
