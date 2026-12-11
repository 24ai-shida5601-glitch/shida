"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { doctorNav } from "@/components/layout/role-nav";
import { DemoAppointment } from "@/lib/demo-store";
import { CalendarCheck, Clock, CheckCircle2, Users } from "lucide-react";

export default function DoctorDashboardPage() {
  const [appointments, setAppointments] = useState<DemoAppointment[]>([]);

  useEffect(() => {
    fetch("/api/appointments")
      .then((r) => r.json())
      .then((d) => setAppointments(d.appointments || []))
      .catch(() => {});
  }, []);

  const completed = appointments.filter((a) => a.status === "COMPLETED").length;
  const waiting = appointments.filter((a) => a.status === "CHECKED_IN").length;

  return (
    <DashboardShell roleLabel="Doctor Portal" userName="Dr. Arjun Menon" navItems={doctorNav}>
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Total Appointments</span>
              <CalendarCheck className="h-5 w-5 text-[#087F8C]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18313D]">{appointments.length}</p>
          </div>
          <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Waiting Patients</span>
              <Clock className="h-5 w-5 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18313D]">{waiting}</p>
          </div>
          <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Completed</span>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18313D]">{completed}</p>
          </div>
          <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Availability</span>
              <Users className="h-5 w-5 text-[#087F8C]" />
            </div>
            <p className="mt-2 text-lg font-bold text-emerald-600">Active (Room 204)</p>
          </div>
        </div>

        <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#18313D]">Patient Queue & Daily Schedule</h2>
            <Link href="/doctor/consultation" className="rounded-xl bg-[#087F8C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066570]">
              Open Consultation Room
            </Link>
          </div>
          <div className="space-y-3">
            {appointments.map((app) => (
              <div key={app.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-[#F7FAFA] p-4">
                <div>
                  <span className="text-xs font-bold text-[#087F8C]">{app.appointmentCode} • {app.timeSlot}</span>
                  <p className="text-sm font-bold text-[#18313D]">{app.patientName}</p>
                  <p className="text-xs text-slate-500">Symptoms: {app.symptoms} • No-Show Risk: {app.noShowRisk}</p>
                </div>
                <span className="rounded-full bg-[#DDF4EF] px-3 py-1 text-xs font-semibold text-[#087F8C]">
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
