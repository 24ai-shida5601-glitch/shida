"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { formatDate } from "@/lib/utils";
import { Sparkles, XCircle, Loader2, RefreshCw, CalendarPlus, AlertCircle, Search } from "lucide-react";

interface AppointmentItem {
  id: string;
  appointmentCode: string;
  patientName?: string;
  relationship?: string | null;
  doctorName: string;
  departmentName: string;
  appointmentDate: string;
  timeSlot: string;
  type: string;
  status: string;
  symptoms: string;
  consultationFee?: number;
}

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [todayStr, setTodayStr] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "UPCOMING" | "CONFIRMED" | "COMPLETED" | "CANCELLED">("ALL");

  // Cancel modal state
  const [cancelTarget, setCancelTarget] = useState<AppointmentItem | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Earlier slot modal state
  const [earlierTarget, setEarlierTarget] = useState<AppointmentItem | null>(null);
  const [earlierSlots, setEarlierSlots] = useState<{ date: string; time: string }[]>([]);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/appointments", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load appointments.");
        setAppointments([]);
        return;
      }
      setAppointments(data.appointments || []);
    } catch {
      setError("Network error while loading appointments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setTodayStr(new Date().toISOString().split("T")[0]);
    load();
  }, [load]);

  async function confirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/appointments/${cancelTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "CANCELLED",
          cancellationReason: cancelReason.trim() || "Cancelled by patient",
        }),
      });
      if (res.ok) {
        setNotice(`Appointment ${cancelTarget.appointmentCode} cancelled.`);
        setCancelTarget(null);
        setCancelReason("");
        load();
      } else {
        const d = await res.json();
        setError(d.error || "Could not cancel appointment.");
      }
    } finally {
      setCancelling(false);
    }
  }

  async function openEarlierSlots(app: AppointmentItem) {
    setEarlierTarget(app);
    setLoadingEarlier(true);
    setEarlierSlots([]);
    try {
      const res = await fetch(`/api/appointments/${app.id}/earlier-slots`);
      const data = await res.json();
      setEarlierSlots(data.earlierSlots || []);
    } finally {
      setLoadingEarlier(false);
    }
  }

  async function selectEarlierSlot(date: string, time: string) {
    if (!earlierTarget) return;
    setRescheduling(true);
    try {
      const res = await fetch(`/api/appointments/${earlierTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentDate: date, timeSlot: time }),
      });
      if (res.ok) {
        setNotice(`Rescheduled ${earlierTarget.appointmentCode} to ${formatDate(date)} at ${time}.`);
        setEarlierTarget(null);
        load();
      } else {
        const d = await res.json();
        setError(d.error || "Could not reschedule.");
      }
    } finally {
      setRescheduling(false);
    }
  }

  const filteredAppointments = appointments.filter((a) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      a.doctorName.toLowerCase().includes(q) ||
      a.departmentName.toLowerCase().includes(q) ||
      a.appointmentCode.toLowerCase().includes(q) ||
      (a.patientName || "").toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (statusFilter === "UPCOMING") return a.status !== "CANCELLED" && a.status !== "COMPLETED" && (!todayStr || a.appointmentDate >= todayStr);
    if (statusFilter === "CONFIRMED") return a.status === "CONFIRMED";
    if (statusFilter === "COMPLETED") return a.status === "COMPLETED";
    if (statusFilter === "CANCELLED") return a.status === "CANCELLED";
    return true;
  });

  // Appointments arrive sorted by createdAt DESC, so the first active/upcoming one is the most recently booked
  const recentlyBooked =
    todayStr && statusFilter === "ALL" && !searchQuery.trim()
      ? filteredAppointments.find((a) => a.status === "CONFIRMED" && a.appointmentDate >= todayStr) || null
      : null;

  const remaining = recentlyBooked
    ? filteredAppointments.filter((a) => a.id !== recentlyBooked.id)
    : filteredAppointments;

  const cancelledApps = remaining.filter((a) => a.status === "CANCELLED");
  const todayApps = todayStr ? remaining.filter((a) => a.status !== "CANCELLED" && a.appointmentDate === todayStr) : [];
  const upcomingApps = todayStr ? remaining.filter((a) => a.status !== "CANCELLED" && a.appointmentDate > todayStr) : [];
  const pastApps = todayStr ? remaining.filter((a) => a.status !== "CANCELLED" && a.appointmentDate < todayStr) : [];

  function renderGroup(title: string, items: AppointmentItem[]) {
    if (items.length === 0) return null;
    return (
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">{title} ({items.length})</h2>
        {items.map((app) => (
          <div key={app.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#087F8C]">{app.appointmentCode}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    app.status === "CANCELLED"
                      ? "bg-red-50 text-red-700"
                      : app.status === "COMPLETED"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-[#DDF4EF] text-[#087F8C]"
                  }`}
                >
                  {app.status}
                </span>
              </div>
              <p className="mt-1 text-base font-bold text-[#18313D]">{app.doctorName} • {app.departmentName}</p>
              {app.patientName && (
                <p className="text-xs font-medium text-[#22D3EE]">
                  Patient: {app.patientName}{app.relationship ? ` (${app.relationship})` : ""}
                </p>
              )}
              <p className="text-xs text-slate-500">
                {formatDate(app.appointmentDate)} at {app.timeSlot} • {app.type}
                {app.consultationFee ? ` • ₹${app.consultationFee}` : ""}
              </p>
              {app.symptoms && <p className="mt-1 text-xs text-slate-600">Reason: {app.symptoms}</p>}
            </div>

            {app.status === "CONFIRMED" && app.appointmentDate >= todayStr && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEarlierSlots(app)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#087F8C] bg-[#DDF4EF]/50 px-3 py-1.5 text-xs font-semibold text-[#087F8C] hover:bg-[#DDF4EF]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Find Earlier Slot
                </button>
                <button
                  type="button"
                  onClick={() => setCancelTarget(app)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
      </section>
    );
  }

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#18313D]">My Appointments</h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#18313D] hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <Link
              href="/patient/book-appointment"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F8C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066570]"
            >
              <CalendarPlus className="h-3.5 w-3.5" /> Book New
            </Link>
          </div>
        </div>

        {notice && (
          <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">{notice}</div>
        )}

        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by doctor, department, reference #, or patient..."
              className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] py-2 pl-9 pr-3 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "UPCOMING", "CONFIRMED", "COMPLETED", "CANCELLED"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === tab
                    ? "bg-[#06B6D4] text-[#0B1220]"
                    : "border border-[#26364C] bg-[#0F172A] text-[#CBD5E1] hover:bg-[#22334D]"
                }`}
              >
                {tab === "ALL" ? "All" : tab.charAt(0) + tab.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center justify-between rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
            <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {error}</span>
            <button type="button" onClick={load} className="rounded-lg bg-red-600 px-3 py-1 text-white">Retry</button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#087F8C]" /> Loading your appointments...
          </div>
        ) : appointments.length === 0 ? (
          <div className="rounded-2xl border border-teal-100 bg-white p-10 text-center">
            <p className="text-sm text-slate-600">You have no appointments yet.</p>
            <Link
              href="/patient/book-appointment"
              className="mt-4 inline-block rounded-xl bg-[#087F8C] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Book Your First Appointment
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {recentlyBooked && renderGroup("Recently Booked (NEW)", [recentlyBooked])}
            {renderGroup("Today's Appointments", todayApps)}
            {renderGroup("Upcoming Appointments", upcomingApps)}
            {renderGroup("Past Appointments", pastApps)}
            {renderGroup("Cancelled Appointments", cancelledApps)}
          </div>
        )}

        {/* Cancel Confirmation Modal */}
        {cancelTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
              <h3 className="text-lg font-bold text-[#18313D]">Cancel Appointment {cancelTarget.appointmentCode}?</h3>
              <p className="text-xs text-slate-600">
                {cancelTarget.doctorName} on {formatDate(cancelTarget.appointmentDate)} at {cancelTarget.timeSlot}.
              </p>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason for cancellation (optional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
                >
                  Keep Appointment
                </button>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={confirmCancel}
                  className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {cancelling ? "Cancelling..." : "Confirm Cancel"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Earlier Slots Modal */}
        {earlierTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
              <h3 className="text-lg font-bold text-[#18313D]">Earlier Available Slots</h3>
              <p className="text-xs text-slate-500">{earlierTarget.doctorName}</p>
              {loadingEarlier ? (
                <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#087F8C]" /> Searching earlier availability...
                </div>
              ) : earlierSlots.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  No earlier available slots were found for this doctor.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {earlierSlots.map((s) => (
                    <button
                      key={`${s.date}-${s.time}`}
                      type="button"
                      disabled={rescheduling}
                      onClick={() => selectEarlierSlot(s.date, s.time)}
                      className="rounded-xl border border-teal-200 bg-[#F7FAFA] p-2.5 text-left text-xs hover:bg-[#DDF4EF]"
                    >
                      <p className="font-bold text-[#18313D]">{formatDate(s.date)}</p>
                      <p className="text-[#087F8C] font-semibold">{s.time}</p>
                    </button>
                  ))}
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setEarlierTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
