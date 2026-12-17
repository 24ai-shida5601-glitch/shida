"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { Bell, CheckCircle2, Circle, Plus, Trash2, Clock, Pill, Loader2, Bot, Send, AlertTriangle, Upload, FileText } from "lucide-react";

interface ScannedMedicine {
  medicineName: string;
  strength: string;
  dosage: string;
  frequency: string;
  reminderTime: string;
  foodInstruction: string;
  durationDays: number;
  specialInstructions: string;
  needsVerification?: boolean;
}

interface Reminder {
  id: string;
  medication: string;
  category: string;
  dosage: string;
  unitsPerDose: number;
  frequency: string;
  timing: string;
  foodInstruction: string;
  totalQuantity: number;
  remainingStock: number;
  lowStockThreshold: number;
  prescribingDoctor: string;
  instructions: string;
  isCompleted: boolean;
}

interface Stats {
  total: number;
  takenCount: number;
  upcomingCount: number;
  adherencePercent: number;
  lowStockCount: number;
}

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, takenCount: 0, upcomingCount: 0, adherencePercent: 0, lowStockCount: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "UPCOMING" | "TAKEN" | "LOW_STOCK">("ALL");
  const [showAdd, setShowAdd] = useState(false);

  // Prescription Scanner state
  const [showRxModal, setShowRxModal] = useState(false);
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [rxPreviewUrl, setRxPreviewUrl] = useState<string | null>(null);
  const [rxZoom, setRxZoom] = useState(1);
  const [rxRotate, setRxRotate] = useState(0);
  const [rxScanning, setRxScanning] = useState(false);
  const [rxError, setRxError] = useState("");
  const [rxDoctor, setRxDoctor] = useState("");
  const [rxFlags, setRxFlags] = useState<string[]>([]);
  const [rxMedicines, setRxMedicines] = useState<ScannedMedicine[]>([]);
  const [rxSaving, setRxSaving] = useState(false);

  const sentNotifsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const checkDueReminders = () => {
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();
      for (const r of reminders) {
        if (r.isCompleted || r.timing.includes("(Missed)") || r.timing.includes("Time not specified")) continue;
        const m = r.timing.match(/(\d{1,2}):(\d{2})/);
        if (!m) continue;
        const schedMins = Number(m[1]) * 60 + Number(m[2]);
        const diff = nowMins - schedMins;
        let stage = "";
        let msg = "";
        if (diff >= 0 && diff < 15) {
          stage = "due";
          msg = `SmartCare Reminder: Your scheduled medicine (${r.medication}) is due. Please check your prescription and confirm once taken.`;
        } else if (diff >= 15 && diff < 30) {
          stage = "followup15";
          msg = `Reminder: Your scheduled dose (${r.medication}) has not been confirmed. Have you taken it?`;
        } else if (diff >= 30 && diff < 120) {
          stage = "followup30";
          msg = `SmartCare Alert: This dose (${r.medication}) remains unconfirmed. Please review your medication schedule.`;
        }
        if (stage && !sentNotifsRef.current.has(`${r.id}:${stage}`)) {
          sentNotifsRef.current.add(`${r.id}:${stage}`);
          if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
            new Notification(`SmartCare: ${r.medication}`, { body: msg });
          }
        }
      }
    };
    checkDueReminders();
    const id = setInterval(checkDueReminders, 30_000);
    return () => clearInterval(id);
  }, [reminders]);

  // View Details modal state
  const [detailsReminder, setDetailsReminder] = useState<Reminder | null>(null);

  // Remind Me Again modal state
  const [remindModalReminder, setRemindModalReminder] = useState<Reminder | null>(null);
  const [remindMins, setRemindMins] = useState(15);
  const [canEnableBrowserNotif, setCanEnableBrowserNotif] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission !== "granted") {
      setCanEnableBrowserNotif(true);
    }
  }, []);

  async function scheduleRemindAgain(r: Reminder, mins: number) {
    await fetch("/api/patient/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: r.id, action: "SNOOZE", snoozeMins: mins }),
    });
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      setTimeout(() => {
        new Notification(`SmartCare Reminder: ${r.medication}`, {
          body: `Time for your scheduled dose (${r.dosage} • ${r.foodInstruction}).`,
        });
      }, mins * 60 * 1000);
    }
    setRemindModalReminder(null);
    load();
  }

  // Missed Dose Follow-up state
  const [followUpReminder, setFollowUpReminder] = useState<Reminder | null>(null);
  const [missedGuidanceMed, setMissedGuidanceMed] = useState<string | null>(null);
  const [concernReason, setConcernReason] = useState("Feeling unwell");

  async function handleMissedOrSkip(id: string, action: "MISSED" | "SKIPPED", medName: string, reason?: string) {
    await fetch("/api/patient/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, reason }),
    });
    setFollowUpReminder(null);
    if (action === "MISSED") {
      setMissedGuidanceMed(medName);
    }
    load();
  }

  async function handleScanPrescription() {
    if (!rxFile) return;
    setRxError("");
    setRxScanning(true);
    try {
      const fd = new FormData();
      fd.append("file", rxFile);
      const res = await fetch("/api/ai/scan-prescription", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setRxError(data.error || "Failed to scan prescription.");
      } else {
        setRxDoctor(data.doctorName || "");
        setRxFlags(Array.isArray(data.unclearFlags) ? data.unclearFlags : []);
        setRxMedicines(Array.isArray(data.medicines) ? data.medicines : []);
      }
    } catch {
      setRxError("Network error while scanning prescription.");
    } finally {
      setRxScanning(false);
    }
  }

  async function handleConfirmPrescription() {
    if (rxMedicines.length === 0) return;
    setRxSaving(true);
    setRxError("");
    try {
      for (const med of rxMedicines) {
        if (!med.medicineName.trim()) continue;
        await fetch("/api/patient/reminders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            medication: [med.medicineName.trim(), med.strength.trim()].filter(Boolean).join(" "),
            category: "Prescription",
            dosage: med.dosage || "1 tablet",
            unitsPerDose: 1,
            frequency: med.frequency || "Once daily",
            timing: med.reminderTime?.trim() || "Time not specified",
            foodInstruction: med.foodInstruction || "After Food",
            prescribingDoctor: rxDoctor,
            instructions: med.specialInstructions || "",
          }),
        });
      }
      setShowRxModal(false);
      setRxFile(null);
      setRxPreviewUrl(null);
      setRxMedicines([]);
      load();
    } catch {
      setRxError("Failed to save medication reminders.");
    } finally {
      setRxSaving(false);
    }
  }
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  // Add form state
  const [medication, setMedication] = useState("");
  const [category, setCategory] = useState("General");
  const [dosage, setDosage] = useState("");
  const [unitsPerDose, setUnitsPerDose] = useState(1);
  const [frequency, setFrequency] = useState("Once daily");
  const [timing, setTiming] = useState("08:30 AM");
  const [foodInstruction, setFoodInstruction] = useState("After Food");
  const [totalQuantity, setTotalQuantity] = useState(30);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [prescribingDoctor, setPrescribingDoctor] = useState("");
  const [instructions, setInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // AI Medication Assistant
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiReply, setAiReply] = useState("");
  const [askingAi, setAskingAi] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/patient/reminders", { cache: "no-store" });
      const data = await res.json();
      setReminders(data.reminders || []);
      if (data.stats) setStats(data.stats);
    } catch {
      setError("Failed to load reminders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/patient/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          medication,
          category,
          dosage,
          unitsPerDose,
          frequency,
          timing,
          foodInstruction,
          totalQuantity,
          lowStockThreshold,
          prescribingDoctor,
          instructions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add reminder.");
        return;
      }
      setMedication("");
      setDosage("");
      setInstructions("");
      setShowAdd(false);
      setToast("Medication reminder added.");
      load();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAction(id: string, action: "TAKE" | "SNOOZE" | "UNDO" | "REFILL", refillAmount = 30) {
    setError("");
    const res = await fetch("/api/patient/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, snoozeMins: 10, refillAmount }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to update reminder.");
      return;
    }

    setReminders((prev) => {
      const next = prev.map((r) => {
        if (r.id !== id) return r;
        if (action === "TAKE") {
          return {
            ...r,
            isCompleted: true,
            remainingStock: data.reminder?.remainingStock ?? Math.max(0, r.remainingStock - r.unitsPerDose),
          };
        }
        if (action === "REFILL") {
          return {
            ...r,
            remainingStock: data.reminder?.remainingStock ?? r.remainingStock + refillAmount,
            totalQuantity: data.reminder?.totalQuantity ?? r.totalQuantity,
          };
        }
        if (action === "UNDO") {
          return { ...r, isCompleted: false };
        }
        return { ...r, timing: data.reminder?.timing ?? r.timing };
      });
      const total = next.length;
      const takenCount = next.filter((r) => r.isCompleted).length;
      const upcomingCount = total - takenCount;
      const adherencePercent = total > 0 ? Math.round((takenCount / total) * 100) : 0;
      const lowStockCount = next.filter((r) => r.remainingStock <= r.lowStockThreshold).length;
      setStats({ total, takenCount, upcomingCount, adherencePercent, lowStockCount });
      return next;
    });

    setToast(
      action === "TAKE"
        ? "Dose marked as taken & stock updated."
        : action === "REFILL"
        ? `Refilled +${refillAmount} units.`
        : action === "SNOOZE"
        ? "Next reminder scheduled."
        : "Moved back to upcoming."
    );
  }

  async function deleteReminder(id: string) {
    await fetch(`/api/patient/reminders?id=${id}`, { method: "DELETE" });
    setToast("Reminder deleted.");
    load();
  }

  async function askMedicationAI(e: React.FormEvent) {
    e.preventDefault();
    if (!aiQuestion.trim() || askingAi) return;
    setAskingAi(true);
    try {
      const res = await fetch("/api/ai/medication-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: aiQuestion.trim(),
          medications: reminders.map((r) => ({ medication: r.medication, dosage: r.dosage, foodInstruction: r.foodInstruction })),
        }),
      });
      const data = await res.json();
      setAiReply(data.reply || data.error || "Unable to answer.");
    } finally {
      setAskingAi(false);
    }
  }

  const filtered = reminders.filter((r) => {
    if (filter === "UPCOMING") return !r.isCompleted;
    if (filter === "TAKEN") return r.isCompleted;
    if (filter === "LOW_STOCK") return r.remainingStock <= r.lowStockThreshold;
    return true;
  });

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#164E63] text-[#22D3EE]">
              <Bell className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Medication &amp; Health Reminders</h1>
              <p className="text-xs text-[#94A3B8]">
                Track doses, manage medicine stock, and get AI-powered medication guidance.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRxModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#167D61] bg-[#167D61] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#12664F]"
            >
              <Upload className="h-4 w-4" /> Upload Prescription
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(!showAdd)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#06B6D4] px-4 py-2.5 text-xs font-semibold text-[#0B1220] hover:bg-[#0891B2]"
            >
              <Plus className="h-4 w-4" /> Add Reminder
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
            <p className="text-xs text-[#94A3B8]">Total Medicines</p>
            <p className="mt-1 text-2xl font-bold text-white">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
            <p className="text-xs text-[#94A3B8]">Adherence</p>
            <p className="mt-1 text-2xl font-bold text-[#22D3EE]">{stats.adherencePercent}%</p>
          </div>
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
            <p className="text-xs text-[#94A3B8]">Taken Today</p>
            <p className="mt-1 text-2xl font-bold text-[#34D399]">{stats.takenCount}</p>
          </div>
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
            <p className="text-xs text-[#94A3B8]">Upcoming Doses</p>
            <p className="mt-1 text-2xl font-bold text-white">{stats.upcomingCount}</p>
          </div>
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
            <p className="text-xs text-[#94A3B8]">Low Stock Alerts</p>
            <p className="mt-1 text-2xl font-bold text-[#FBBF24]">{stats.lowStockCount}</p>
          </div>
        </div>

        {stats.lowStockCount > 0 && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Low Stock Refill Alert ({stats.lowStockCount})
            </p>
            <p className="mt-1">
              {reminders
                .filter((r) => r.remainingStock <= r.lowStockThreshold)
                .map((r) => `${r.medication} (${r.remainingStock} left)`)
                .join(" • ")}{" "}
              — Please arrange a refill soon.
            </p>
          </div>
        )}

        {toast && <div className="rounded-xl border border-[#34D399]/30 bg-[#16243A] p-3 text-xs font-semibold text-[#34D399]">{toast}</div>}
        {error && <div className="rounded-xl border border-[#FB7185]/30 bg-[#16243A] p-3 text-xs font-semibold text-[#FB7185]">{error}</div>}

        {showAdd && (
          <form onSubmit={handleAdd} className="space-y-3 rounded-2xl border border-[#26364C] bg-[#16243A] p-5">
            <h2 className="text-sm font-bold text-white">Add Medication Reminder</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input type="text" required value={medication} onChange={(e) => setMedication(e.target.value)} placeholder="Medicine Name (e.g., Amlodipine 5mg)" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="text" required value={dosage} onChange={(e) => setDosage(e.target.value)} placeholder="Dosage (e.g., 5mg / 1 tablet)" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="text" required value={timing} onChange={(e) => setTiming(e.target.value)} placeholder="Reminder Time (e.g., 08:30 AM)" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white">
                <option>General</option><option>Cardiology</option><option>Diabetes</option><option>Supplement</option>
              </select>
              <select value={frequency} onChange={(e) => setFrequency(e.target.value)} className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white">
                <option>Once daily</option><option>Twice daily</option><option>Three times daily</option><option>Weekly</option>
              </select>
              <select value={foodInstruction} onChange={(e) => setFoodInstruction(e.target.value)} className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white">
                <option>After Food</option><option>Before Food</option><option>With Food</option>
              </select>
              <input type="number" min={1} value={unitsPerDose} onChange={(e) => setUnitsPerDose(Number(e.target.value))} placeholder="Units per dose" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="number" min={1} value={totalQuantity} onChange={(e) => setTotalQuantity(Number(e.target.value))} placeholder="Total Stock Quantity" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="number" min={1} value={lowStockThreshold} onChange={(e) => setLowStockThreshold(Number(e.target.value))} placeholder="Low Stock Alert Threshold" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              <input type="text" value={prescribingDoctor} onChange={(e) => setPrescribingDoctor(e.target.value)} placeholder="Prescribing Doctor (optional)" className="rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            </div>
            <input type="text" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Additional instructions (optional)" className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
            <button type="submit" disabled={submitting} className="rounded-xl bg-[#06B6D4] px-5 py-2 text-xs font-semibold text-[#0B1220]">
              {submitting ? "Saving..." : "Save Reminder"}
            </button>
          </form>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          {(["ALL", "UPCOMING", "TAKEN", "LOW_STOCK"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
                filter === tab ? "bg-[#06B6D4] text-[#0B1220]" : "border border-[#26364C] bg-[#16243A] text-[#CBD5E1]"
              }`}
            >
              {tab === "ALL" ? "All" : tab === "UPCOMING" ? "Upcoming" : tab === "TAKEN" ? "Taken" : "Low Stock"}
            </button>
          ))}
        </div>

        {/* Reminders List */}
        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-[#94A3B8]">
            <Loader2 className="h-5 w-5 animate-spin text-[#22D3EE]" /> Loading reminders...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-8 text-center text-sm text-[#94A3B8]">
            No medication reminders in this category.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => {
              const lowStock = r.remainingStock <= r.lowStockThreshold;
              return (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#26364C] bg-[#16243A] p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E293B] text-[#22D3EE]">
                      <Pill className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-base font-bold ${r.isCompleted ? "line-through text-[#64748B]" : "text-white"}`}>
                          {r.medication} ({r.dosage})
                        </p>
                        <span className="rounded-full bg-[#1E293B] px-2 py-0.5 text-[10px] font-semibold text-[#22D3EE]">
                          {r.foodInstruction}
                        </span>
                        {lowStock && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FBBF24]/20 px-2 py-0.5 text-[10px] font-semibold text-[#FBBF24]">
                            <AlertTriangle className="h-3 w-3" /> Low Stock: {r.remainingStock} left
                          </span>
                        )}
                      </div>
                      <p className="flex items-center gap-2 text-xs text-[#94A3B8]">
                        <Clock className="h-3.5 w-3.5 text-[#22D3EE]" /> {r.timing} • {r.frequency} • Stock: {r.remainingStock}/{r.totalQuantity}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!r.isCompleted ? (
                      <>
                        <button type="button" onClick={() => handleAction(r.id, "TAKE")} className="inline-flex items-center gap-1.5 rounded-xl bg-[#167D61] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#12664F]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> YES, I HAVE TAKEN IT
                        </button>
                        <button type="button" onClick={() => handleMissedOrSkip(r.id, "MISSED", r.medication)} className="rounded-xl border border-amber-500/40 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/10">
                          I HAVE NOT TAKEN IT
                        </button>
                        <button type="button" onClick={() => setDetailsReminder(r)} className="rounded-xl border border-[#26364C] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:bg-[#22334D]">
                          VIEW PRESCRIPTION
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => handleAction(r.id, "UNDO")} className="inline-flex items-center gap-1.5 rounded-xl bg-[#34D399]/15 px-3 py-1.5 text-xs font-semibold text-[#34D399]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Taken
                      </button>
                    )}
                    {lowStock && (
                      <button type="button" onClick={() => handleAction(r.id, "REFILL", 30)} className="rounded-xl border border-amber-400 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50">
                        Refill +30
                      </button>
                    )}
                    <button type="button" onClick={() => deleteReminder(r.id)} className="rounded-xl p-2 text-[#94A3B8] hover:text-[#FB7185]">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* AI Medication Assistant */}
        <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-[#22D3EE]" />
            <h2 className="text-base font-bold text-white">AI Medication Assistant</h2>
          </div>
          <form onSubmit={askMedicationAI} className="flex gap-2">
            <input
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="Ask about medicine purpose, food instructions, or precautions..."
              className="flex-1 rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white"
            />
            <button type="submit" disabled={askingAi || !aiQuestion.trim()} className="rounded-xl bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-[#0B1220]">
              {askingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
          {aiReply && <div className="rounded-xl bg-[#0F172A] p-3 text-sm text-[#CBD5E1] whitespace-pre-wrap">{aiReply}</div>}
        </div>

        {/* Next Reminder */}
        {(() => {
          const nextDose = reminders.find((r) => !r.isCompleted && !r.timing.includes("(Missed)") && !r.timing.includes("Schedule needs confirmation"));
          return (
            <div className="rounded-2xl border border-[#167D61]/40 bg-[#16243A] p-4 text-xs text-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#22D3EE]">Next Confirmed Reminder</p>
                <p className="mt-0.5 text-sm font-bold">
                  {nextDose ? `${nextDose.medication} — ${nextDose.timing}` : "No confirmed upcoming reminder"}
                </p>
              </div>
              {nextDose && (
                <button
                  type="button"
                  onClick={() => handleAction(nextDose.id, "TAKE")}
                  className="rounded-xl bg-[#167D61] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#12664F]"
                >
                  Mark as Taken
                </button>
              )}
            </div>
          );
        })()}

        {/* Schedule by Time of Day */}
        {reminders.length > 0 && (
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">Daily Schedule by Time of Day</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(["Morning", "Afternoon", "Evening", "Night"] as const).map((slot) => {
                const items = reminders.filter((r) => {
                  const m = r.timing.match(/(\d{1,2}):(\d{2})/);
                  if (!m) return false;
                  const hr = Number(m[1]);
                  if (slot === "Morning") return hr >= 5 && hr < 12;
                  if (slot === "Afternoon") return hr >= 12 && hr < 17;
                  if (slot === "Evening") return hr >= 17 && hr < 21;
                  return hr >= 21 || hr < 5;
                });
                return (
                  <div key={slot} className="rounded-xl border border-[#26364C] bg-[#0F172A] p-3">
                    <p className="text-xs font-bold text-[#22D3EE]">{slot}</p>
                    {items.length === 0 ? (
                      <p className="mt-1 text-[11px] text-[#94A3B8]">No doses</p>
                    ) : (
                      <ul className="mt-1.5 space-y-1 text-xs text-slate-200">
                        {items.map((it) => (
                          <li key={it.id} className="flex justify-between gap-1">
                            <span className="truncate">{it.medication}</span>
                            <span className="text-[#94A3B8]">{it.timing.split(" ")[0]}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Weekly Medication Calendar */}
        <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Weekly Medication Calendar</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => {
              const taken = reminders.filter((r) => r.isCompleted).length;
              const missed = reminders.filter((r) => r.timing.includes("(Missed)")).length;
              const unconfirmed = Math.max(0, reminders.length - taken - missed);
              return (
                <div key={day} className="rounded-xl border border-[#26364C] bg-[#0F172A] p-3 text-xs">
                  <p className="font-bold text-[#22D3EE]">{day}</p>
                  <p className="mt-1 text-[11px] text-emerald-300">Taken: {taken}</p>
                  <p className="text-[11px] text-amber-300">Pending: {unconfirmed}</p>
                  <p className="text-[11px] text-rose-300">Missed: {missed}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Notification Center */}
        <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#22D3EE]" />
              <h2 className="text-sm font-bold text-white">Your Reminders</h2>
            </div>
            {canEnableBrowserNotif && (
              <button
                type="button"
                onClick={async () => {
                  const perm = await Notification.requestPermission();
                  if (perm === "granted") setCanEnableBrowserNotif(false);
                }}
                className="rounded-lg border border-[#22D3EE]/40 px-3 py-1 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/10"
              >
                Enable Browser Notifications
              </button>
            )}
          </div>
          {reminders.length === 0 ? (
            <p className="text-xs text-[#94A3B8]">No medication notifications scheduled yet.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {reminders.map((r) => {
                const statusLabel = r.isCompleted
                  ? "CONFIRMED TAKEN"
                  : r.timing.includes("(Missed)")
                  ? "REPORTED NOT TAKEN"
                  : r.timing.includes("(Skipped")
                  ? "WAITING FOR CONFIRMATION"
                  : "COMING UP";
                return (
                  <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold text-white">{r.medication}</p>
                      <p className="text-[11px] text-[#94A3B8]">Scheduled: {r.timing}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      statusLabel === "CONFIRMED TAKEN"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : statusLabel === "REPORTED NOT TAKEN"
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}>
                      {statusLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* View Details Modal */}
        {detailsReminder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md rounded-2xl border border-[#26364C] bg-[#16243A] p-6 text-white shadow-2xl">
              <h3 className="text-lg font-bold">{detailsReminder.medication}</h3>
              <div className="mt-3 space-y-2 text-xs text-slate-300">
                <p><span className="font-semibold text-white">Dosage:</span> {detailsReminder.dosage}</p>
                <p><span className="font-semibold text-white">Scheduled Time:</span> {detailsReminder.timing}</p>
                <p><span className="font-semibold text-white">Frequency:</span> {detailsReminder.frequency}</p>
                <p><span className="font-semibold text-white">Food Instructions:</span> {detailsReminder.foodInstruction}</p>
                <p><span className="font-semibold text-white">Status:</span> {detailsReminder.isCompleted ? "Taken" : detailsReminder.timing.includes("(Missed)") ? "Patient Reported Missed" : "Upcoming"}</p>
                {detailsReminder.instructions && (
                  <p><span className="font-semibold text-white">Instructions:</span> {detailsReminder.instructions}</p>
                )}
              </div>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setDetailsReminder(null)}
                  className="rounded-xl bg-[#167D61] px-4 py-2 text-xs font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Remind Me Again Modal */}
        {remindModalReminder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#26364C] bg-[#16243A] p-6 text-white shadow-2xl">
              <h3 className="text-base font-bold">Remind Me Again</h3>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Choose when to receive your next reminder for <span className="font-semibold text-white">{remindModalReminder.medication}</span>.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRemindMins(m)}
                    className={`rounded-xl border py-2 text-xs font-semibold ${
                      remindMins === m ? "border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]" : "border-[#26364C] bg-[#0F172A] text-slate-300"
                    }`}
                  >
                    +{m} min
                  </button>
                ))}
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRemindModalReminder(null)}
                  className="rounded-xl border border-[#26364C] px-4 py-2 text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => scheduleRemindAgain(remindModalReminder, remindMins)}
                  className="rounded-xl bg-[#167D61] px-4 py-2 text-xs font-semibold text-white hover:bg-[#12664F]"
                >
                  Schedule Reminder
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Supportive AI Health Companion */}
        <div className="rounded-2xl border border-[#167D61]/40 bg-[#16243A] p-4 text-xs text-slate-200">
          <p className="font-bold text-[#22D3EE]">Your Medication Health Assistant</p>
          <p className="mt-1">
            One missed reminder doesn&apos;t define your health journey. Let&apos;s help you stay consistent—never take a double dose without consulting your doctor or pharmacist.
          </p>
        </div>

        {missedGuidanceMed && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-100">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold text-amber-300">Missed Dose Recorded — {missedGuidanceMed}</p>
                <p className="mt-1">
                  Don&apos;t worry! We have recorded that you missed your scheduled dose of {missedGuidanceMed}. Please check your prescribed instructions or contact your doctor or pharmacist if unsure. Never take an extra or double dose to compensate unless specifically instructed.
                </p>
              </div>
              <button type="button" onClick={() => setMissedGuidanceMed(null)} className="text-amber-300 hover:underline">
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Missed Dose Follow-up Modal */}
        {followUpReminder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md rounded-2xl border border-[#26364C] bg-[#16243A] p-6 text-white shadow-2xl">
              <h3 className="text-lg font-bold">Did you take your medicine?</h3>
              <p className="mt-1 text-xs text-[#94A3B8]">
                It looks like you haven&apos;t confirmed <span className="font-semibold text-white">{followUpReminder.medication}</span> ({followUpReminder.timing}). Let&apos;s update your medication record.
              </p>
              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/patient/reminders", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: followUpReminder.id, action: "TAKEN" }),
                    });
                    setFollowUpReminder(null);
                    load();
                  }}
                  className="w-full rounded-xl bg-[#167D61] py-2.5 text-xs font-semibold text-white hover:bg-[#12664F]"
                >
                  A. I Took This Medicine
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/patient/reminders", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: followUpReminder.id, action: "SNOOZE", snoozeMins: 15 }),
                    });
                    setFollowUpReminder(null);
                    load();
                  }}
                  className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] py-2.5 text-xs font-semibold text-white hover:border-[#22D3EE]"
                >
                  B. I Forgot – Remind Me Later (+15m)
                </button>
                <button
                  type="button"
                  onClick={() => handleMissedOrSkip(followUpReminder.id, "MISSED", followUpReminder.medication)}
                  className="w-full rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                >
                  C. I Missed This Dose
                </button>
                <div className="rounded-xl border border-[#26364C] bg-[#0F172A] p-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-200">D. I Couldn&apos;t Take It / I Have a Concern</p>
                  <select
                    value={concernReason}
                    onChange={(e) => setConcernReason(e.target.value)}
                    aria-label="Reason for skipping dose"
                    className="w-full rounded-lg border border-[#26364C] bg-[#16243A] px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="Feeling unwell">Feeling unwell</option>
                    <option value="Side effects">Side effects</option>
                    <option value="Medicine unavailable">Medicine unavailable</option>
                    <option value="Forgot to refill">Forgot to refill</option>
                    <option value="Difficulty taking the medicine">Difficulty taking the medicine</option>
                    <option value="Other">Other</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleMissedOrSkip(followUpReminder.id, "SKIPPED", followUpReminder.medication, concernReason)}
                    className="w-full rounded-lg bg-rose-600/80 py-1.5 text-xs font-semibold text-white hover:bg-rose-600"
                  >
                    Record Reason
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFollowUpReminder(null)}
                className="mt-4 w-full text-center text-xs text-[#94A3B8] hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Upload Prescription & AI Review Modal */}
        {showRxModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
            <div className="w-full max-w-4xl rounded-2xl border border-[#26364C] bg-[#16243A] p-6 text-white shadow-2xl my-8">
              <div className="flex items-center justify-between border-b border-[#26364C] pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-[#22D3EE]" />
                  <h2 className="text-lg font-bold">Upload Prescription &amp; AI Schedule</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRxModal(false)}
                  className="text-xs text-[#94A3B8] hover:text-white"
                >
                  Close
                </button>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {/* Left: Upload & Preview */}
                <div className="space-y-3">
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#26364C] bg-[#0F172A] p-5 text-center hover:border-[#22D3EE]">
                    <Upload className="h-6 w-6 text-[#22D3EE]" />
                    <span className="mt-2 text-xs font-semibold">
                      Drop prescription (JPG, PNG, WEBP, PDF) or Browse / Camera
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setRxFile(f);
                        setRxMedicines([]);
                        setRxFlags([]);
                        setRxError("");
                        setRxZoom(1);
                        setRxRotate(0);
                        setRxPreviewUrl(f && f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
                      }}
                    />
                  </label>

                  {rxFile && (
                    <div className="space-y-2 rounded-xl border border-[#26364C] bg-[#0F172A] p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold">{rxFile.name}</span>
                        <div className="flex gap-2">
                          {rxPreviewUrl && (
                            <>
                              <button type="button" onClick={() => setRxZoom((z) => Math.min(2, z + 0.25))} className="text-[#22D3EE]">Zoom+</button>
                              <button type="button" onClick={() => setRxRotate((r) => (r + 90) % 360)} className="text-[#22D3EE]">Rotate</button>
                            </>
                          )}
                          <button type="button" onClick={() => { setRxFile(null); setRxPreviewUrl(null); }} className="text-rose-400">Remove</button>
                        </div>
                      </div>
                      {rxPreviewUrl && (
                        <div className="max-h-56 overflow-auto rounded-lg bg-black/30 p-2 text-center">
                          <img
                            src={rxPreviewUrl}
                            alt="Prescription preview"
                            style={{ transform: `scale(${rxZoom}) rotate(${rxRotate}deg)` }}
                            className="mx-auto max-h-48 object-contain transition"
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={rxScanning}
                        onClick={handleScanPrescription}
                        className="w-full rounded-xl bg-[#167D61] py-2 text-xs font-semibold text-white hover:bg-[#12664F] disabled:opacity-50"
                      >
                        {rxScanning ? "Scanning Prescription..." : "Analyze Prescription with AI"}
                      </button>
                    </div>
                  )}
                  {rxError && <p className="text-xs text-rose-400">{rxError}</p>}
                </div>

                {/* Right: Review Extracted Medicines */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#22D3EE]">Extracted Medicines (Review &amp; Confirm)</h3>
                  {rxFlags.length > 0 && (
                    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                      <p className="font-semibold">Manual Verification Needed:</p>
                      <ul className="mt-1 list-disc pl-4">
                        {rxFlags.map((flag, i) => <li key={i}>{flag}</li>)}
                      </ul>
                    </div>
                  )}
                  {rxMedicines.length === 0 ? (
                    <p className="rounded-xl border border-[#26364C] bg-[#0F172A] p-4 text-xs text-[#94A3B8]">
                      Upload and analyze a prescription to review extracted medicines before saving.
                    </p>
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                      {rxMedicines.map((m, idx) => (
                        <div key={idx} className={`rounded-xl border p-3 text-xs ${m.needsVerification ? "border-amber-500/60 bg-amber-500/10" : "border-[#26364C] bg-[#0F172A]"}`}>
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={m.medicineName}
                              onChange={(e) => {
                                const next = [...rxMedicines];
                                next[idx].medicineName = e.target.value;
                                setRxMedicines(next);
                              }}
                              className="w-full rounded border border-[#26364C] bg-[#16243A] px-2 py-1 font-semibold text-white"
                            />
                            <button
                              type="button"
                              onClick={() => setRxMedicines(rxMedicines.filter((_, i) => i !== idx))}
                              className="text-rose-400 hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                          <div className="mt-2 grid grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={m.dosage}
                              onChange={(e) => {
                                const next = [...rxMedicines];
                                next[idx].dosage = e.target.value;
                                setRxMedicines(next);
                              }}
                              placeholder="Dosage"
                              className="rounded border border-[#26364C] bg-[#16243A] px-2 py-1 text-white"
                            />
                            <input
                              type="time"
                              value={m.reminderTime}
                              onChange={(e) => {
                                const next = [...rxMedicines];
                                next[idx].reminderTime = e.target.value;
                                setRxMedicines(next);
                              }}
                              aria-label="Reminder time"
                              className="rounded border border-[#26364C] bg-[#16243A] px-2 py-1 text-white"
                            />
                            <select
                              value={m.foodInstruction}
                              onChange={(e) => {
                                const next = [...rxMedicines];
                                next[idx].foodInstruction = e.target.value;
                                setRxMedicines(next);
                              }}
                              aria-label="Food instruction"
                              className="rounded border border-[#26364C] bg-[#16243A] px-2 py-1 text-white"
                            >
                              <option value="Before Food">Before Food</option>
                              <option value="After Food">After Food</option>
                              <option value="With Food">With Food</option>
                              <option value="Anytime">Anytime</option>
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {rxMedicines.length > 0 && (
                    <button
                      type="button"
                      disabled={rxSaving}
                      onClick={handleConfirmPrescription}
                      className="w-full rounded-xl bg-[#06B6D4] py-2.5 text-xs font-bold text-[#0B1220] hover:bg-[#0891B2] disabled:opacity-50"
                    >
                      {rxSaving ? "Generating Reminders..." : `Confirm & Generate ${rxMedicines.length} Reminder(s)`}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
