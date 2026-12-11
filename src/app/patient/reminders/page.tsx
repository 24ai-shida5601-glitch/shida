"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { Bell, CheckCircle2, Circle, Plus, Trash2, Clock, Pill, Loader2, Bot, Send, AlertTriangle } from "lucide-react";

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
        ? "Snoozed for 10 minutes."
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
          <button
            type="button"
            onClick={() => setShowAdd(!showAdd)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#06B6D4] px-4 py-2.5 text-xs font-semibold text-[#0B1220] hover:bg-[#0891B2]"
          >
            <Plus className="h-4 w-4" /> Add Reminder
          </button>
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
                        <button type="button" onClick={() => handleAction(r.id, "TAKE")} className="inline-flex items-center gap-1.5 rounded-xl border border-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-[#22D3EE] hover:bg-[#06B6D4]/10">
                          <Circle className="h-3.5 w-3.5" /> Mark as Taken
                        </button>
                        <button type="button" onClick={() => handleAction(r.id, "SNOOZE")} className="rounded-xl border border-[#26364C] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:bg-[#22334D]">
                          Snooze +10m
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
      </div>
    </DashboardShell>
  );
}
