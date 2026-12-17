"use client";

import { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { MarkdownMessage } from "@/components/ai/MarkdownMessage";
import { Activity, AlertTriangle, Loader2, ExternalLink, Search, X } from "lucide-react";

const SYMPTOM_LIBRARY: Record<string, string[]> = {
  GENERAL: ["Fever", "Fatigue", "Weakness", "Chills", "Sweating", "Loss of appetite", "Weight changes"],
  DIGESTIVE: ["Vomiting", "Nausea", "Diarrhoea", "Constipation", "Stomach pain", "Bloating", "Heartburn", "Abdominal cramps"],
  RESPIRATORY: ["Cough", "Dry cough", "Sore throat", "Runny nose", "Sneezing", "Wheezing", "Breathing difficulty", "Chest discomfort"],
  NEUROLOGICAL: ["Headache", "Migraine symptoms", "Dizziness", "Vertigo", "Numbness", "Tingling", "Blurred vision", "Sensitivity to light"],
  MUSCULOSKELETAL: ["Joint pain", "Muscle pain", "Back pain", "Neck pain", "Stiffness", "Swelling", "Cramps"],
  SKIN: ["Rashes", "Itching", "Redness", "Dryness", "Blisters", "Skin irritation"],
  URINARY: ["Burning urination", "Frequent urination", "Urgency", "Lower abdominal discomfort", "Blood in urine"],
  "EYE AND EAR": ["Eye redness", "Eye pain", "Earache", "Ringing ears", "Hearing changes"],
  ALLERGY: ["Watery eyes", "Hives", "Facial swelling"],
};

interface InteractiveQuestion {
  id: string;
  question: string;
  options: string[];
}

interface TriageResult {
  urgency: "ROUTINE" | "SOON" | "URGENT" | "EMERGENCY";
  suggestedDepartment: string;
  summary: string;
  interactiveQuestions?: InteractiveQuestion[];
  possibleConditions?: {
    name: string;
    summary: string;
    precautions?: string;
    sourceName: string;
    sourceUrl: string;
  }[];
  recommendedBooking?: {
    departmentId: string;
    departmentName: string;
    doctorId: string;
    doctorName: string;
    qualification: string;
    consultationFee: number;
    date: string;
    availableSlots: string[];
  } | null;
  warningSigns: string;
  nextSteps: string;
  disclaimer: string;
}

const SYMPTOM_CHIPS = [
  "Fever",
  "Headache",
  "Cough",
  "Cold",
  "Stomach pain",
  "Dizziness",
  "Vomiting",
  "Fatigue",
  "Joint pain",
  "Skin irritation",
  "Chest discomfort",
  "Breathing difficulty",
];

export default function SymptomTriagePage() {
  const [symptoms, setSymptoms] = useState("");
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomSearch, setSymptomSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("GENERAL");
  const [pregnancyOption, setPregnancyOption] = useState<string>("");
  const [keepingFluids, setKeepingFluids] = useState<string>("");
  const [duration, setDuration] = useState("1–2 days");
  const [severity, setSeverity] = useState<"Mild" | "Moderate" | "Severe">("Mild");
  const [ageGroup, setAgeGroup] = useState("Adult (18–60)");
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [customFollowUp, setCustomFollowUp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TriageResult | null>(null);

  function addSymptomChip(chip: string) {
    setSymptoms((prev) => {
      const lower = prev.toLowerCase();
      if (lower.includes(chip.toLowerCase())) return prev;
      return prev.trim() ? `${prev.trim()}, ${chip}` : chip;
    });
  }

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

  function handleRefine() {
    const formatted = Object.entries(answers)
      .map(([k, v]) => `${k}: ${v}`)
      .concat(customFollowUp.trim() ? [customFollowUp.trim()] : [])
      .join("; ");
    if (formatted) runTriage(formatted);
  }

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F0E8] text-[#244C3B]">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#24352C]">AI Symptom Triage</h1>
            <p className="text-xs text-[#667B6C]">Preliminary symptom assessment and department recommendation.</p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAnswers({});
            runTriage("");
          }}
          className="space-y-4 rounded-2xl border border-[#DCE5DC] bg-white p-6 shadow-sm"
        >
          {error && <div className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#24352C]">
              Quick Symptom Suggestions (click to add)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SYMPTOM_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => addSymptomChip(chip)}
                  className="rounded-full border border-[#DCE5DC] bg-[#F5F5EC] px-3 py-1 text-xs font-medium text-[#24352C] hover:bg-[#E8F0E8]"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#24352C]">Describe your symptoms</label>
            <textarea
              required
              rows={3}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="e.g., Fever and headache since yesterday..."
              className="w-full rounded-xl border border-[#DCE5DC] bg-white p-3 text-sm text-[#24352C] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#24352C]">Duration</label>
              <select value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full rounded-xl border border-[#DCE5DC] px-3 py-2 text-sm">
                <option>Less than 24 hours</option>
                <option>1–2 days</option>
                <option>3–7 days</option>
                <option>1–4 weeks</option>
                <option>More than one month</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#24352C]">Severity</label>
              <select value={severity} onChange={(e) => setSeverity(e.target.value as typeof severity)} className="w-full rounded-xl border border-[#DCE5DC] px-3 py-2 text-sm">
                <option value="Mild">Mild</option>
                <option value="Moderate">Moderate</option>
                <option value="Severe">Severe</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#24352C]">Age Group</label>
              <select value={ageGroup} onChange={(e) => setAgeGroup(e.target.value)} className="w-full rounded-xl border border-[#DCE5DC] px-3 py-2 text-sm">
                <option>Child (0–12)</option>
                <option>Adolescent (13–17)</option>
                <option>Adult (18–60)</option>
                <option>Senior (60+)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#24352C]">Additional medical info (optional)</label>
            <input
              type="text"
              value={additionalInfo}
              onChange={(e) => setAdditionalInfo(e.target.value)}
              placeholder="e.g., Existing medical conditions or current medications (optional)"
              className="w-full rounded-xl border border-[#DCE5DC] px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-[#38845D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#244C3B] disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Run Preliminary Triage
          </button>
        </form>

        {result && (
          <div className="space-y-4">
            {/* Summary & Urgency */}
            <div className="space-y-4 rounded-2xl border border-[#DCE5DC] bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[#E8F0E8] px-3 py-1 text-xs font-bold text-[#244C3B]">
                  Recommended Department: {result.suggestedDepartment}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    result.urgency === "EMERGENCY"
                      ? "bg-red-100 text-red-800"
                      : result.urgency === "URGENT" || result.urgency === "SOON"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  Urgency: {result.urgency}
                </span>
              </div>

              <MarkdownMessage content={result.summary} />

              <div className="rounded-xl bg-red-50 p-3 text-xs text-red-800">
                <strong>Warning Signs:</strong> {result.warningSigns}
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{result.disclaimer}</span>
              </div>
            </div>

            {/* Interactive Follow-up Questionnaire */}
            {result.interactiveQuestions && result.interactiveQuestions.length > 0 && (
              <div className="space-y-4 rounded-2xl border border-[#DCE5DC] bg-white p-6 shadow-sm">
                <div>
                  <h2 className="text-base font-bold text-[#24352C]">Let&apos;s Understand Your Health Better</h2>
                  <p className="text-xs text-[#667B6C]">Click your answers below to refine your preliminary assessment.</p>
                </div>
                <div className="space-y-3">
                  {result.interactiveQuestions.map((q) => (
                    <div key={q.id} className="rounded-xl bg-[#F5F5EC] p-3">
                      <p className="text-xs font-semibold text-[#24352C]">{q.question}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.question]: opt }))}
                            className={`rounded-lg border px-3 py-1 text-xs font-medium ${
                              answers[q.question] === opt
                                ? "border-[#38845D] bg-[#38845D] text-white"
                                : "border-[#DCE5DC] bg-white text-[#24352C]"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customFollowUp}
                    onChange={(e) => setCustomFollowUp(e.target.value)}
                    placeholder="Ask your own question or add details..."
                    className="flex-1 rounded-xl border border-[#DCE5DC] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleRefine}
                    className="rounded-xl bg-[#38845D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#244C3B]"
                  >
                    Refine Assessment
                  </button>
                </div>
              </div>
            )}

            {/* Recommended Doctor & Live Slots */}
            {result.recommendedBooking && result.urgency !== "EMERGENCY" && (
              <div className="rounded-2xl border border-[#DCE5DC] bg-white p-6 shadow-sm space-y-3">
                <h2 className="text-base font-bold text-[#24352C]">Recommended Doctor &amp; Available Slots</h2>
                <p className="text-sm font-semibold text-[#38845D]">
                  {result.recommendedBooking.doctorName} ({result.recommendedBooking.qualification}) — ₹{result.recommendedBooking.consultationFee}
                </p>
                <p className="text-xs text-[#667B6C]">
                  {result.recommendedBooking.departmentName} • Next Date: {result.recommendedBooking.date}
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.recommendedBooking.availableSlots.map((slot) => (
                    <span key={slot} className="rounded-lg border border-[#DCE5DC] bg-[#E8F0E8] px-3 py-1 text-xs font-semibold text-[#244C3B]">
                      {slot}
                    </span>
                  ))}
                </div>
                <Link
                  href="/patient/book-appointment"
                  className="inline-block rounded-xl bg-[#38845D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#244C3B]"
                >
                  Proceed to Book Appointment
                </Link>
              </div>
            )}

            {/* Medical References */}
            {result.possibleConditions && result.possibleConditions.length > 0 && (
              <div className="rounded-2xl border border-[#DCE5DC] bg-white p-6 shadow-sm space-y-2">
                <h2 className="text-sm font-bold text-[#24352C]">Trusted Medical References</h2>
                <div className="flex flex-wrap gap-2">
                  {result.possibleConditions.map((c) => (
                    <a
                      key={c.sourceUrl}
                      href={c.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5DC] bg-[#F5F5EC] px-3 py-1 text-xs font-medium text-[#38845D] underline"
                    >
                      {c.name} — {c.sourceName} <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
