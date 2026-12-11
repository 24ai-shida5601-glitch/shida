"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { receptionistNav } from "@/components/layout/role-nav";
import { UserCheck, XCircle, RefreshCw } from "lucide-react";

interface AppRow {
  id: string;
  appointmentCode: string;
  patientName: string;
  doctorName: string;
  departmentName: string;
  appointmentDate: string;
  timeSlot: string;
  status: string;
}

export default function ReceptionistAppointmentsPage() {
  const [appointments, setAppointments] = useState<AppRow[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/appointments", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setAppointments(data.appointments || []);
    }
  }, []);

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

  return (
    <DashboardShell roleLabel="Receptionist Desk" navItems={receptionistNav}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">All Appointments</h1>
          <button type="button" onClick={load} className="inline-flex items-center gap-1.5 rounded-xl border border-[#26364C] bg-[#16243A] px-3 py-2 text-xs font-semibold text-white">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        <div className="space-y-3">
          {appointments.map((app) => (
            <div key={app.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
              <div>
                <span className="text-xs font-bold text-[#22D3EE]">{app.appointmentCode} • {app.appointmentDate} {app.timeSlot}</span>
                <p className="text-base font-bold text-white">{app.patientName}</p>
                <p className="text-xs text-[#94A3B8]">{app.doctorName} ({app.departmentName})</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#164E63] px-3 py-1 text-xs font-semibold text-[#67E8F9]">{app.status}</span>
                {app.status === "CONFIRMED" && (
                  <button type="button" onClick={() => updateStatus(app.id, "CHECKED_IN")} className="inline-flex items-center gap-1 rounded-lg bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-[#0B1220]">
                    <UserCheck className="h-3.5 w-3.5" /> Check In
                  </button>
                )}
                {app.status !== "CANCELLED" && app.status !== "COMPLETED" && (
                  <button type="button" onClick={() => updateStatus(app.id, "CANCELLED")} className="inline-flex items-center gap-1 rounded-lg border border-[#FB7185]/40 px-3 py-1.5 text-xs font-semibold text-[#FB7185]">
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
