"use client";

import { useState, useRef, useEffect } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { useApp } from "@/components/providers/AppProvider";
import { Bot, Send, Loader2, Copy, Check, RotateCcw, PlusCircle, ExternalLink } from "lucide-react";
import { MarkdownMessage } from "@/components/ai/MarkdownMessage";

interface SourceLink {
  name: string;
  url: string;
  year: string;
}

interface RecommendedBooking {
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  consultationFee: number;
  date: string;
  availableSlots: string[];
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  sources?: SourceLink[];
  followUps?: string[];
  isEmergency?: boolean;
  recommendedBooking?: RecommendedBooking;
}

const INITIAL_MESSAGE: ChatMessage = {
  role: "assistant",
  text: "Hello! I am the SmartCare AI Medical Assistant. Ask me about symptoms, diseases, precautions, SmartCare doctors and fees, or today's schedule. Note: I provide general educational guidance, not a clinical diagnosis.",
  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  followUps: [
    "What is today's date?",
    "What are the symptoms of diabetes?",
    "Which doctors are available today?",
    "Precautions for dengue",
  ],
};

export default function AIAssistantPage() {
  const { language } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [lastFailedText, setLastFailedText] = useState("");
  const [bookingSlot, setBookingSlot] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function handleQuickBook(rec: RecommendedBooking, slot: string) {
    setBookingSlot(slot);
    setError("");
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId: rec.departmentId,
          doctorId: rec.doctorId,
          appointmentDate: rec.date,
          timeSlot: slot,
          type: "GENERAL",
          symptoms: "Booked via SmartCare AI Medical Assistant",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(res.status === 401 ? "Please sign in first to book an appointment." : data.error || "Booking failed.");
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `✅ **Appointment Confirmed!**\nReference: **${data.appointmentCode}**\nPatient: ${data.appointment?.patientName || "Authenticated Patient"}\nDoctor: ${rec.doctorName} (${rec.departmentName})\nDate & Time: ${rec.date} at ${slot}\nFee: ₹${data.appointment?.consultationFee ?? rec.consultationFee}\n\nYou can view or manage it in **My Appointments**.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch {
      setError("Network error while booking slot.");
    } finally {
      setBookingSlot(null);
    }
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function submitMessage(textToSend: string, baseMessages = messages) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError("");
    setLastFailedText("");
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const updatedHistory = [...baseMessages, { role: "user" as const, text: trimmed, timestamp: nowTime }];
    setMessages(updatedHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: baseMessages.map((m) => ({ role: m.role, text: m.text })),
          language,
          timezone: "Asia/Kolkata",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "AI service returned an error.");
        setLastFailedText(trimmed);
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "Unable to respond right now.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          sources: data.sources || [],
          followUps: data.followUps || [],
          isEmergency: data.isEmergency || false,
          recommendedBooking: data.recommendedBooking,
        },
      ]);
    } catch {
      setError("Network error while contacting SmartCare AI.");
      setLastFailedText(trimmed);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitMessage(input);
    }
  }

  function handleCopy(text: string, idx: number) {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  }

  function handleRegenerate() {
    const lastUserIdx = [...messages].reverse().findIndex((m) => m.role === "user");
    if (lastUserIdx === -1) return;
    const actualIdx = messages.length - 1 - lastUserIdx;
    const lastUserText = messages[actualIdx].text;
    const prior = messages.slice(0, actualIdx);
    submitMessage(lastUserText, prior);
  }

  function handleNewConversation() {
    setMessages([INITIAL_MESSAGE]);
    setError("");
    setInput("");
  }

  const latestFollowUps =
    [...messages].reverse().find((m) => m.role === "assistant" && m.followUps?.length)?.followUps || [];

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto flex h-[calc(100vh-9rem)] max-w-3xl flex-col rounded-2xl border border-teal-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-teal-100 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#087F8C] text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-[#18313D]">SmartCare AI Medical Assistant</h1>
              <p className="text-xs text-slate-500">RAG-grounded medical guidance • Live hospital schedule</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={loading || messages.length < 2}
              title="Regenerate last response"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Regenerate
            </button>
            <button
              type="button"
              onClick={handleNewConversation}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-lg border border-[#087F8C] px-2.5 py-1.5 text-xs font-semibold text-[#087F8C] hover:bg-[#DDF4EF]"
            >
              <PlusCircle className="h-3.5 w-3.5" /> New Chat
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-[#087F8C] text-white"
                    : m.isEmergency
                    ? "border border-red-300 bg-red-50 text-red-900"
                    : "border border-teal-100 bg-[#F7FAFA] text-[#18313D]"
                }`}
              >
                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap">{m.text}</p>
                ) : (
                  <MarkdownMessage content={m.text} />
                )}
                {m.recommendedBooking && m.recommendedBooking.availableSlots.length > 0 && (
                  <div className="mt-3 rounded-xl border border-teal-200 bg-white p-3">
                    <p className="text-xs font-bold text-[#18313D]">
                      Recommended: {m.recommendedBooking.doctorName} ({m.recommendedBooking.departmentName})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {m.recommendedBooking.specialty} • Fee: ₹{m.recommendedBooking.consultationFee} • {m.recommendedBooking.date}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.recommendedBooking.availableSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          disabled={bookingSlot === slot}
                          onClick={() => handleQuickBook(m.recommendedBooking!, slot)}
                          className="rounded-lg border border-[#087F8C] bg-[#DDF4EF]/40 px-2.5 py-1 text-[11px] font-semibold text-[#087F8C] hover:bg-[#087F8C] hover:text-white disabled:opacity-50"
                        >
                          {bookingSlot === slot ? "Booking..." : `Book ${slot}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-3 border-t border-teal-100 pt-2">
                    <p className="text-[11px] font-semibold text-slate-500">Trusted Sources:</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {m.sources.map((s) => (
                        <a
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#087F8C] underline"
                        >
                          {s.name} ({s.year}) <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-slate-400">
                <span>{m.timestamp}</span>
                {m.role === "assistant" && (
                  <button
                    type="button"
                    onClick={() => handleCopy(m.text, idx)}
                    className="inline-flex items-center gap-0.5 hover:text-[#087F8C]"
                  >
                    {copiedIdx === idx ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    {copiedIdx === idx ? "Copied" : "Copy"}
                  </button>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#087F8C]" /> SmartCare AI is thinking...
            </div>
          )}

          {error && (
            <div className="flex items-center justify-between rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
              <span>{error}</span>
              {lastFailedText && (
                <button
                  type="button"
                  onClick={() => submitMessage(lastFailedText)}
                  className="rounded-lg bg-red-600 px-3 py-1 font-semibold text-white"
                >
                  Retry
                </button>
              )}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {latestFollowUps.length > 0 && !loading && (
          <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-[#F7FAFA] px-4 py-2">
            {latestFollowUps.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => submitMessage(prompt)}
                className="rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-medium text-[#087F8C] hover:bg-[#DDF4EF]"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMessage(input);
          }}
          className="flex items-end gap-2 border-t border-teal-100 p-4"
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about symptoms, diseases, doctors, or today's date (Shift+Enter for new line)..."
            disabled={loading}
            className="flex-1 resize-none rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#087F8C] focus:outline-none disabled:bg-slate-50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#087F8C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#066570] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
