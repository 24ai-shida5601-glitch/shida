"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { receptionistNav } from "@/components/layout/role-nav";
import { DemoAppointment } from "@/lib/demo-store";
import { UserCheck } from "lucide-react";

export default function ReceptionistDashboardPage() {
  const [appointments, setAppointments] = useState<DemoAppointment[]>([]);

  async function load() {
    const res = await fetch("/api/appointments");
    const data = await res.json();
    setAppointments(data.appointments || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function checkIn(id: string) {
    await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CHECKED_IN" }),
    });
    load();
  }

  return (
    <DashboardShell roleLabel="Receptionist Desk" userName="Kavya Rao" navItems={receptionistNav}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#18313D]">Receptionist Operations & Quick Check-In</h1>

        <div className="space-y-3">
          {appointments.map((app) => (
            <div key={app.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
              <div>
                <span className="text-xs font-bold text-[#087F8C]">{app.appointmentCode} • {app.appointmentDate} {app.timeSlot}</span>
                <p className="text-base font-bold text-[#18313D]">{app.patientName}</p>
                <p className="text-xs text-slate-500">{app.doctorName} ({app.departmentName})</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[#DDF4EF] px-3 py-1 text-xs font-semibold text-[#087F8C]">
                  {app.status}
                </span>
                {app.status === "CONFIRMED" && (
                  <button
                    type="button"
                    onClick={() => checkIn(app.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F8C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066570]"
                  >
                    <UserCheck className="h-4 w-4" />
                    Check In Patient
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
