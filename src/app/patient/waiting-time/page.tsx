"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { formatDate } from "@/lib/utils";
import { Clock, CheckCircle2, Circle, RefreshCw, Loader2, Bot, Send, AlertCircle } from "lucide-react";

interface JourneyStep {
  label: string;
  status: "COMPLETED" | "CURRENT" | "UPCOMING" | "NOT_REQUIRED";
}

interface QueueData {
  hasAppointment: boolean;
  selectedAppointmentId?: string;
  activeAppointments?: {
    id: string;
    appointmentCode: string;
    doctorName: string;
    appointmentDate: string;
    timeSlot: string;
  }[];
  appointmentCode?: string;
  status?: string;
  appointmentDate?: string;
  timeSlot?: string;
  doctorName?: string;
  departmentName?: string;
  roomNumber?: string;
  doctorAvailable?: boolean;
  tokenNumber?: string;
  patientsAhead?: number;
  avgConsultationMins?: number;
  estimatedWaitMins?: number;
  waitCategory?: string;
  explanation?: string;
  journey?: JourneyStep[];
  lastUpdated?: string;
}

export default function WaitingTimePage() {
  const [data, setData] = useState<QueueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedAppId, setSelectedAppId] = useState("");
  const [question, setQuestion] = useState("");
  const [aiReply, setAiReply] = useState("");
  const [asking, setAsking] = useState(false);

  const loadQueue = useCallback(async (appId?: string) => {
    setError("");
    try {
      const targetId = appId !== undefined ? appId : selectedAppId;
      const url = targetId ? `/api/patient/queue?appointmentId=${encodeURIComponent(targetId)}` : "/api/patient/queue";
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Waiting time currently unavailable.");
        return;
      }
      setData(json);
    } catch {
      setError("Waiting time currently unavailable. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue(selectedAppId);
    const interval = setInterval(() => loadQueue(selectedAppId), 30000);
    return () => clearInterval(interval);
  }, [loadQueue, selectedAppId]);

  async function askAssistant(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || asking) return;
    setAsking(true);
    try {
      const res = await fetch("/api/ai/waiting-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim(), queueContext: data }),
      });
      const json = await res.json();
      setAiReply(json.reply || json.error || "Unable to answer.");
    } finally {
      setAsking(false);
    }
  }

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#18313D]">AI Waiting Time &amp; Patient Flow Navigator</h1>
            {data?.lastUpdated && (
              <p className="text-xs text-slate-400">
                Last updated: {new Date(data.lastUpdated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {data?.activeAppointments && data.activeAppointments.length > 1 && (
              <select
                value={selectedAppId || data.selectedAppointmentId || ""}
                onChange={(e) => {
                  setSelectedAppId(e.target.value);
                  loadQueue(e.target.value);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
              >
                {data.activeAppointments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.appointmentCode} • {a.doctorName} ({a.timeSlot})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => loadQueue()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#18313D] hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#087F8C]" /> Loading live queue information...
          </div>
        ) : error ? (
          <div className="flex items-center justify-between rounded-2xl bg-red-50 p-4 text-xs font-medium text-red-700">
            <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {error}</span>
            {error.toLowerCase().includes("sign in") && (
              <Link href="/login" className="rounded-lg bg-[#087F8C] px-3 py-1.5 text-white">Sign In</Link>
            )}
          </div>
        ) : !data?.hasAppointment ? (
          <div className="rounded-2xl border border-teal-100 bg-white p-10 text-center">
            <p className="text-sm text-slate-600">You have no active or upcoming appointments in the queue.</p>
            <Link
              href="/patient/book-appointment"
              className="mt-4 inline-block rounded-xl bg-[#087F8C] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Book an Appointment
            </Link>
          </div>
        ) : (
          <>
            {/* Top Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Estimated Waiting Time</p>
                <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-[#087F8C]">
                  <Clock className="h-5 w-5" /> ~{data.estimatedWaitMins} mins
                </p>
                <span className="mt-2 inline-block rounded-full bg-[#DDF4EF] px-2.5 py-0.5 text-xs font-semibold text-[#087F8C]">
                  {data.waitCategory}
                </span>
              </div>

              <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Your Queue Token</p>
                <p className="mt-2 text-2xl font-bold text-[#18313D]">{data.tokenNumber}</p>
                <p className="mt-1 text-xs text-slate-500">{data.doctorName} • {data.roomNumber}</p>
              </div>

              <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Patients Ahead</p>
                <p className="mt-2 text-2xl font-bold text-[#18313D]">{data.patientsAhead}</p>
                <p className="mt-1 text-xs text-slate-500">Avg. {data.avgConsultationMins} mins/visit</p>
              </div>

              <div className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Appointment Status</p>
                <p className="mt-2 text-lg font-bold text-[#087F8C]">{data.status}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {data.appointmentDate ? formatDate(data.appointmentDate) : ""} at {data.timeSlot}
                </p>
              </div>
            </div>

            {/* Transparent Estimate Explanation */}
            <div className="rounded-2xl border border-teal-100 bg-[#EAF3FA]/60 p-4 text-xs text-[#18313D]">
              <p className="font-bold">How this estimate is calculated:</p>
              <p className="mt-1 text-slate-600">{data.explanation}</p>
            </div>

            {/* Dynamic Patient Journey */}
            <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-[#18313D]">Smart Patient Flow Navigator</h2>
              <div className="space-y-3">
                {data.journey?.map((step, i) => (
                  <div key={step.label} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {step.status === "COMPLETED" ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : step.status === "CURRENT" ? (
                        <Clock className="h-5 w-5 text-[#087F8C]" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-300" />
                      )}
                      <span
                        className={`text-sm ${
                          step.status === "CURRENT"
                            ? "font-bold text-[#087F8C]"
                            : step.status === "COMPLETED"
                            ? "text-[#18313D]"
                            : "text-slate-400"
                        }`}
                      >
                        {i + 1}. {step.label}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {step.status === "NOT_REQUIRED" ? "Not required" : step.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Waiting Time Assistant */}
            <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-[#087F8C]" />
                <h2 className="text-base font-bold text-[#18313D]">AI Waiting Time Assistant</h2>
              </div>
              <form onSubmit={askAssistant} className="flex gap-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., How many patients are ahead of me? Where should I wait?"
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#087F8C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F8C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066570] disabled:opacity-50"
                >
                  {asking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </form>
              {aiReply && (
                <div className="rounded-xl bg-[#F7FAFA] p-3 text-sm text-[#18313D] whitespace-pre-wrap">
                  {aiReply}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
