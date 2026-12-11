"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { useApp } from "@/components/providers/AppProvider";
import { t } from "@/lib/i18n";
import { CheckCircle2, Loader2, HeartPulse, Printer, CalendarCheck, LayoutDashboard, AlertCircle } from "lucide-react";

interface Department {
  id: string;
  name: string;
  code: string;
}

interface Doctor {
  id: string;
  name: string;
  departmentId: string;
  departmentName: string;
  specialty: string;
  qualification: string;
  experienceYears: number;
  consultationFee: number;
  consultationMins: number;
  roomNumber: string;
  isAvailable: boolean;
}

interface SlotOption {
  time: string;
  available: boolean;
  reason?: string;
}

interface ConfirmedBooking {
  appointmentCode: string;
  patientName: string;
  relationship?: string | null;
  doctorName: string;
  departmentName: string;
  appointmentDate: string;
  timeSlot: string;
  type: string;
  consultationFee: number;
  status: string;
  roomNumber: string;
}

const TYPE_MULTIPLIER: Record<string, number> = {
  GENERAL: 1.0,
  FOLLOW_UP: 0.7,
  SPECIALIST: 1.25,
  EMERGENCY: 1.5,
};

export default function BookAppointmentPage() {
  const { language } = useApp();
  const [todayStr, setTodayStr] = useState("");

  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [departmentId, setDepartmentId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotMessage, setSlotMessage] = useState("");
  const [nextAvailableDate, setNextAvailableDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");

  const [type, setType] = useState<"GENERAL" | "FOLLOW_UP" | "EMERGENCY" | "SPECIALIST">("GENERAL");
  const [symptoms, setSymptoms] = useState("");
  const [familyMembers, setFamilyMembers] = useState<{ id: string; name: string; relationship: string }[]>([]);
  const [familyMemberId, setFamilyMemberId] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);

  useEffect(() => {
    const now = new Date();
    setTodayStr(now.toISOString().split("T")[0]);
    const tmr = new Date(now.getTime() + 86400000);
    setAppointmentDate(tmr.toISOString().split("T")[0]);

    const params = new URLSearchParams(window.location.search);
    const famIdParam = params.get("familyMemberId");
    if (famIdParam) setFamilyMemberId(famIdParam);

    async function loadInitial() {
      setLoadingInit(true);
      try {
        const [deptRes, docRes, famRes] = await Promise.all([
          fetch("/api/departments"),
          fetch("/api/doctors"),
          fetch("/api/patient/family"),
        ]);
        const deptData = await deptRes.json();
        const docData = await docRes.json();
        const famData = famRes.ok ? await famRes.json() : { familyMembers: [] };
        setFamilyMembers(famData.familyMembers || []);
        const depts: Department[] = deptData.departments || [];
        const docs: Doctor[] = (docData.doctors || []).filter((d: Doctor) => d.isAvailable);
        setDepartments(depts);
        setDoctors(docs);
        if (depts.length > 0) {
          setDepartmentId(depts[0].id);
          const firstDoc = docs.find((d) => d.departmentId === depts[0].id);
          if (firstDoc) setDoctorId(firstDoc.id);
        }
      } catch {
        setError("Failed to load hospital departments and doctors.");
      } finally {
        setLoadingInit(false);
      }
    }
    loadInitial();
  }, []);

  const fetchSlots = useCallback(async (docId: string, date: string) => {
    if (!docId || !date) {
      setSlots([]);
      return;
    }
    setLoadingSlots(true);
    setSlotMessage("");
    setNextAvailableDate("");
    setTimeSlot("");
    try {
      const res = await fetch(`/api/doctors/${docId}/slots?date=${date}`);
      const data = await res.json();
      if (!res.ok) {
        setSlotMessage(data.error || "Unable to load slots.");
        setSlots([]);
        return;
      }
      if (data.isHoliday) {
        setSlotMessage(`Hospital Holiday: ${data.holidayName || "Closed"}. Please select another date.`);
      } else if (!data.isWorkingDay) {
        setSlotMessage(data.message || "Doctor is not scheduled on this day. Please choose another date.");
        if (data.nextAvailableDate) setNextAvailableDate(data.nextAvailableDate);
      }
      const loadedSlots: SlotOption[] = data.slots || [];
      setSlots(loadedSlots);
      const firstAvail = loadedSlots.find((s) => s.available);
      if (firstAvail) setTimeSlot(firstAvail.time);
    } catch {
      setSlotMessage("Network error while loading time slots.");
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    if (doctorId && appointmentDate) {
      fetchSlots(doctorId, appointmentDate);
    }
  }, [doctorId, appointmentDate, fetchSlots]);

  const filteredDoctors = doctors.filter((d) => d.departmentId === departmentId);
  const selectedDoctor = doctors.find((d) => d.id === doctorId);
  const estimatedFee = selectedDoctor
    ? Math.round(selectedDoctor.consultationFee * (TYPE_MULTIPLIER[type] || 1))
    : 0;

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!departmentId) return setError("Please select a hospital department.");
    if (!doctorId) return setError("Please select a doctor.");
    if (!appointmentDate) return setError("Please select a valid appointment date.");
    if (!timeSlot) return setError("Please select an available time slot.");

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId,
          doctorId,
          appointmentDate,
          timeSlot,
          type,
          symptoms: symptoms.trim(),
          familyMemberId: familyMemberId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setError("Session expired. Please sign in first to book an appointment.");
        } else {
          setError(data.error || "Booking failed. Please try again.");
          if (res.status === 409) {
            fetchSlots(doctorId, appointmentDate);
          }
        }
        return;
      }
      setConfirmed(data.appointment);
    } catch {
      setError("Network error while booking. Your selections have been preserved — please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-2xl font-bold text-[#18313D]">{t(language, "smartBookingTitle")}</h1>

        {confirmed ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#087F8C] text-white">
                <HeartPulse className="h-6 w-6" />
              </div>
              <CheckCircle2 className="mt-4 h-10 w-10 text-emerald-600" />
              <h2 className="mt-2 text-xl font-bold text-[#18313D]">Appointment Confirmed</h2>
              <p className="mt-1 text-xs text-slate-500">Reference Number</p>
              <p className="mt-1 rounded-xl bg-[#DDF4EF] px-4 py-1.5 text-lg font-extrabold text-[#087F8C]">
                {confirmed.appointmentCode}
              </p>
            </div>

            <div className="mt-6 grid gap-3 rounded-xl bg-[#F7FAFA] p-4 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs text-slate-400">Patient</span>
                <p className="font-semibold">
                  {confirmed.patientName}
                  {confirmed.relationship ? ` (${confirmed.relationship})` : ""}
                </p>
              </div>
              <div><span className="text-xs text-slate-400">Doctor</span><p className="font-semibold">{confirmed.doctorName}</p></div>
              <div><span className="text-xs text-slate-400">Department</span><p className="font-semibold">{confirmed.departmentName}</p></div>
              <div><span className="text-xs text-slate-400">Date &amp; Time</span><p className="font-semibold">{confirmed.appointmentDate} at {confirmed.timeSlot}</p></div>
              <div><span className="text-xs text-slate-400">Type</span><p className="font-semibold">{confirmed.type}</p></div>
              <div><span className="text-xs text-slate-400">Consultation Fee</span><p className="font-semibold">₹{confirmed.consultationFee}</p></div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/patient/my-appointments"
                className="inline-flex items-center gap-2 rounded-xl bg-[#087F8C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#066570]"
              >
                <CalendarCheck className="h-4 w-4" /> View My Appointments
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-[#087F8C] px-4 py-2.5 text-xs font-semibold text-[#087F8C] hover:bg-[#DDF4EF]"
              >
                <Printer className="h-4 w-4" /> Download / Print
              </button>
              <Link
                href="/patient/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-[#18313D] hover:bg-slate-50"
              >
                <LayoutDashboard className="h-4 w-4" /> Return to Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleBook} className="space-y-5 rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
            {error && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
                <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /> {error}</span>
                {error.toLowerCase().includes("sign in") && (
                  <Link href="/login" className="rounded-lg bg-[#087F8C] px-3 py-1 font-semibold text-white">
                    Sign In
                  </Link>
                )}
              </div>
            )}

            {loadingInit ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#087F8C]" /> Loading departments and doctors...
              </div>
            ) : (
              <>
                {familyMembers.length > 0 && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#18313D]">{t(language, "bookingFor")}</label>
                    <select
                      value={familyMemberId}
                      onChange={(e) => setFamilyMemberId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#087F8C] focus:outline-none"
                    >
                      <option value="">Myself (Primary Patient)</option>
                      {familyMembers.map((fm) => (
                        <option key={fm.id} value={fm.id}>
                          {fm.name} ({fm.relationship})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#18313D]">{t(language, "hospitalDepartment")}</label>
                    <select
                      value={departmentId}
                      onChange={(e) => {
                        const newDept = e.target.value;
                        setDepartmentId(newDept);
                        setDoctorId("");
                        setSlots([]);
                        setTimeSlot("");
                        const firstDoc = doctors.find((d) => d.departmentId === newDept);
                        if (firstDoc) setDoctorId(firstDoc.id);
                      }}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#087F8C] focus:outline-none"
                    >
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#18313D]">{t(language, "selectDoctor")}</label>
                    <select
                      value={doctorId}
                      onChange={(e) => setDoctorId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#087F8C] focus:outline-none"
                    >
                      {filteredDoctors.length === 0 ? (
                        <option value="">No active doctors in this department</option>
                      ) : (
                        filteredDoctors.map((doc) => (
                          <option key={doc.id} value={doc.id}>
                            {doc.name} (₹{doc.consultationFee})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                {selectedDoctor && (
                  <div className="rounded-xl bg-[#EAF3FA]/60 p-4 text-xs text-[#18313D]">
                    <p className="font-bold">{selectedDoctor.name} — {selectedDoctor.specialty}</p>
                    <p className="mt-1 text-slate-600">
                      {selectedDoctor.qualification} • {selectedDoctor.experienceYears} yrs exp • {selectedDoctor.roomNumber} • {selectedDoctor.consultationMins} min consultation
                    </p>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#18313D]">{t(language, "appointmentDate")}</label>
                    <input
                      type="date"
                      required
                      min={todayStr}
                      value={appointmentDate}
                      onChange={(e) => setAppointmentDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#087F8C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#18313D]">
                      {t(language, "appointmentType")} {estimatedFee > 0 && <span className="text-[#087F8C]">(Fee: ₹{estimatedFee})</span>}
                    </label>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value as typeof type)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#087F8C] focus:outline-none"
                    >
                      <option value="GENERAL">General Consultation</option>
                      <option value="FOLLOW_UP">Follow-up Consultation (30% off)</option>
                      <option value="SPECIALIST">Specialist Consultation (+25%)</option>
                      <option value="EMERGENCY">Emergency Assistance (+50%)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#18313D]">{t(language, "availableSlots")}</label>
                  {loadingSlots ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#087F8C]" /> Checking real-time availability...
                    </div>
                  ) : slotMessage ? (
                    <div className="space-y-2 rounded-lg bg-amber-50 p-3 text-xs font-medium text-amber-800">
                      <p>{slotMessage}</p>
                      {nextAvailableDate && (
                        <button
                          type="button"
                          onClick={() => setAppointmentDate(nextAvailableDate)}
                          className="rounded-lg bg-[#38845D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#244C3B]"
                        >
                          Next Available Appointment: {nextAvailableDate}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {slots.map((slot) => (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setTimeSlot(slot.time)}
                          title={slot.reason || "Available"}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            !slot.available
                              ? "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through"
                              : timeSlot === slot.time
                              ? "border-[#087F8C] bg-[#087F8C] text-white"
                              : "border-slate-200 bg-white text-[#18313D] hover:bg-[#DDF4EF]/50"
                          }`}
                        >
                          {slot.time}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#18313D]">{t(language, "symptomsOptional")}</label>
                    <span className="text-[11px] text-slate-400">{symptoms.length}/500</span>
                  </div>
                  <textarea
                    maxLength={500}
                    rows={3}
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    placeholder="Optional: describe your symptoms, duration, or reason for visit..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#087F8C] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !timeSlot}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F8C] py-3 text-sm font-semibold text-white hover:bg-[#066570] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? t(language, "processingAppointment") : t(language, "confirmAppointment")}
                </button>
              </>
            )}
          </form>
        )}
      </div>
    </DashboardShell>
  );
}
