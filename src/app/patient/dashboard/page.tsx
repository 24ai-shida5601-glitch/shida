"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { useApp } from "@/components/providers/AppProvider";
import { t } from "@/lib/i18n";
import { CalendarCheck, Clock, Bot, Pill, ArrowRight, Bell } from "lucide-react";
import { DemoAppointment } from "@/lib/demo-store";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";

const waitTrendData = [
  { day: "Mon", mins: 18 },
  { day: "Tue", mins: 14 },
  { day: "Wed", mins: 22 },
  { day: "Thu", mins: 12 },
  { day: "Fri", mins: 15 },
];

export default function PatientDashboardPage() {
  const { language } = useApp();
  const [appointments, setAppointments] = useState<DemoAppointment[]>([]);

  useEffect(() => {
    fetch("/api/appointments")
      .then((r) => r.json())
      .then((d) => setAppointments(d.appointments || []))
      .catch(() => {});
  }, []);

  const upcoming = appointments.filter((a) => a.status !== "COMPLETED" && a.status !== "CANCELLED");

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{t(language, "upcomingVisits")}</span>
              <CalendarCheck className="h-5 w-5 text-[#087F8C]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18313D]">{upcoming.length}</p>
            <p className="mt-1 text-xs text-emerald-600">Confirmed & Checked-in</p>
          </div>

          <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{t(language, "estimatedWait")}</span>
              <Clock className="h-5 w-5 text-[#087F8C]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18313D]">15 mins</p>
            <p className="mt-1 text-xs text-emerald-600">Short Wait • Token #104</p>
          </div>

          <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{t(language, "activeMedications")}</span>
              <Pill className="h-5 w-5 text-[#087F8C]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#18313D]">1 Due</p>
            <p className="mt-1 text-xs text-amber-600">Amlodipine 5mg • 08:30 AM</p>
          </div>

          <Link
            href="/patient/ai-assistant"
            className="flex flex-col justify-between rounded-2xl bg-[#087F8C] p-5 text-white shadow-sm hover:bg-[#066570]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#DDF4EF]">AI Health Assistant</span>
              <Bot className="h-5 w-5" />
            </div>
            <p className="mt-2 text-base font-bold">Ask Symptoms or Triage</p>
            <span className="mt-1 inline-flex items-center gap-1 text-xs text-[#DDF4EF]">
              Start chat <ArrowRight className="h-3 w-3" />
            </span>
          </Link>
        </div>

        {/* Upcoming Appointments + Chart */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#18313D]">{t(language, "upcomingAppointments")}</h2>
              <Link href="/patient/book-appointment" className="text-xs font-semibold text-[#087F8C] hover:underline">
                {t(language, "bookNew")}
              </Link>
            </div>
            <div className="space-y-3">
              {upcoming.map((app) => (
                <div key={app.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-[#F7FAFA] p-4">
                  <div>
                    <span className="text-xs font-bold text-[#087F8C]">{app.appointmentCode}</span>
                    <p className="text-sm font-bold text-[#18313D]">{app.doctorName} • {app.departmentName}</p>
                    <p className="text-xs text-slate-500">{app.appointmentDate} at {app.timeSlot} • {app.symptoms}</p>
                  </div>
                  <span className="rounded-full bg-[#DDF4EF] px-3 py-1 text-xs font-semibold text-[#087F8C]">
                    {app.status}
                  </span>
                </div>
              ))}
              {upcoming.length === 0 && (
                <p className="text-sm text-slate-500">No upcoming appointments. Book one anytime!</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-[#18313D]">{t(language, "avgWaitTrend")}</h2>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={waitTrendData}>
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="mins" stroke="#087F8C" fill="#DDF4EF" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#EAF3FA] p-3 text-xs text-[#18313D]">
              <Bell className="h-4 w-4 text-[#087F8C]" />
              <span>Follow-up with Dr. Arjun Menon tomorrow at 10:00 AM.</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
