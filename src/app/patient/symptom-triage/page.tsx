"use client";

import { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { Activity, AlertTriangle, Loader2 } from "lucide-react";

interface TriageResult {
  urgency: "ROUTINE" | "URGENT" | "EMERGENCY";
  suggestedDepartment: string;
  summary: string;
  followUpQuestions: string[];
  warningSigns: string;
  nextSteps: string;
  disclaimer: string;
}

export default function SymptomTriagePage() {
  const [symptoms, setSymptoms] = useState("");
  const [duration, setDuration] = useState("1–2 days");
  const [severity, setSeverity] = useState<"Mild" | "Moderate" | "Severe">("Mild");
  const [ageGroup, setAgeGroup] = useState("Adult (18–60)");
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [followUpAnswers, setFollowUpAnswers] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TriageResult | null>(null);

  async function runTriage(extraAnswers = "") {
    setError("");
    if (symptoms.trim().length < 3) {
      setError("Please describe your symptoms (at least 3 characters).");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/ai/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symptoms: symptoms.trim(),
          duration,
          severity,
          ageGroup,
          additionalInfo: additionalInfo.trim(),
          followUpAnswers: extraAnswers.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Triage failed.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while running triage. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <Activity className="h-7 w-7 text-[#087F8C]" />
          <div>
            <h1 className="text-2xl font-bold text-[#18313D]">AI Symptom Triage</h1>
            <p className="text-xs text-slate-500">Preliminary symptom assessment and department recommendation.</p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runTriage("");
          }}
          className="space-y-4 rounded-2xl border border-teal-100 bg-white p-6 shadow-sm"
        >
          {error && <div className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#18313D]">Describe your symptoms</label>
            <textarea
              required
              rows={3}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="e.g., Fever and headache since yesterday..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-[#087F8C] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#18313D]">Duration</label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option>Less than 24 hours</option>
                <option>1–2 days</option>
                <option>3–7 days</option>
                <option>1–4 weeks</option>
                <option>More than one month</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#18313D]">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as typeof severity)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Mild">Mild</option>
                <option value="Moderate">Moderate</option>
                <option value="Severe">Severe</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#18313D]">Age Group</label>
              <select
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option>Child (0–12)</option>
                <option>Adolescent (13–17)</option>
                <option>Adult (18–60)</option>
                <option>Senior (60+)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#18313D]">
              Additional medical info (allergies, existing conditions — optional)
            </label>
            <input
              type="text"
              value={additionalInfo}
              onChange={(e) => setAdditionalInfo(e.target.value)}
              placeholder="e.g., Mild hypertension, taking Amlodipine"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-[#087F8C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#066570] disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Run Preliminary Triage
          </button>
        </form>

        {result && (
          <div className="space-y-4 rounded-2xl border border-teal-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-[#DDF4EF] px-3 py-1 text-xs font-bold text-[#087F8C]">
                Recommended Department: {result.suggestedDepartment}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  result.urgency === "EMERGENCY"
                    ? "bg-red-100 text-red-800"
                    : result.urgency === "URGENT"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                Urgency: {result.urgency}
              </span>
            </div>

            <p className="text-sm text-[#18313D] whitespace-pre-wrap">{result.summary}</p>

            {result.followUpQuestions.length > 0 && (
              <div className="space-y-2 rounded-xl bg-[#F7FAFA] p-4">
                <p className="text-xs font-bold text-[#18313D]">Helpful Follow-up Questions (Optional):</p>
                <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
                  {result.followUpQuestions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
                <div className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={followUpAnswers}
                    onChange={(e) => setFollowUpAnswers(e.target.value)}
                    placeholder="Add your answers to refine the assessment..."
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={loading || !followUpAnswers.trim()}
                    onClick={() => runTriage(followUpAnswers)}
                    className="rounded-xl bg-[#087F8C] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    Refine
                  </button>
                </div>
              </div>
            )}

            <div className="rounded-xl bg-red-50 p-3 text-xs text-red-800">
              <strong>Warning Signs:</strong> {result.warningSigns}
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{result.disclaimer}</span>
            </div>

            {result.urgency !== "EMERGENCY" && (
              <Link
                href="/patient/book-appointment"
                className="inline-block rounded-xl bg-[#087F8C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#066570]"
              >
                Book {result.suggestedDepartment} Appointment
              </Link>
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
