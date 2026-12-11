"use client";

import { useState, useRef, useEffect } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { useApp } from "@/components/providers/AppProvider";
import { Bot, Send, Loader2, Copy, Check, RotateCcw, PlusCircle, ExternalLink, Mic, Volume2, Paperclip } from "lucide-react";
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

interface ReportAnalysis {
  fileName: string;
  conditions: string[];
  labResults: { testName: string; value: string; referenceRange: string; status: string; explanation: string }[];
  medications: { name: string; dosage: string; frequency: string; instructions: string }[];
  doctorName?: string;
  consultationDate?: string;
  summary: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  sources?: SourceLink[];
  followUps?: string[];
  isEmergency?: boolean;
  recommendedBooking?: RecommendedBooking;
  reportAnalysis?: ReportAnalysis;
}

const AI_UI: Record<
  "en" | "kn" | "ml",
  {
    title: string;
    subtitle: string;
    welcome: string;
    regenerate: string;
    newChat: string;
    placeholder: string;
    thinking: string;
    copy: string;
    copied: string;
    listen: string;
    followUps: string[];
  }
> = {
  en: {
    title: "SmartCare AI Medical Assistant",
    subtitle: "RAG-grounded medical guidance • Live hospital schedule",
    welcome:
      "Hello! I am the SmartCare AI Medical Assistant. Ask me about symptoms, diseases, precautions, SmartCare doctors and fees, or today's schedule. Note: I provide general educational guidance, not a clinical diagnosis.",
    regenerate: "Regenerate",
    newChat: "New Chat",
    placeholder: "Ask about symptoms, diseases, doctors, or today's date (Shift+Enter for new line)...",
    thinking: "SmartCare AI is thinking...",
    copy: "Copy",
    copied: "Copied",
    listen: "Listen",
    followUps: [
      "What is today's date?",
      "What are the symptoms of diabetes?",
      "Which doctors are available today?",
      "Precautions for dengue",
    ],
  },
  kn: {
    title: "ಸ್ಮಾರ್ಟ್‌ಕೇರ್ AI ವೈದ್ಯಕೀಯ ಸಹಾಯಕ",
    subtitle: "ವೈದ್ಯಕೀಯ ಮಾರ್ಗದರ್ಶನ • ಆಸ್ಪತ್ರೆ ವೇಳಾಪಟ್ಟಿ",
    welcome:
      "ನಮಸ್ಕಾರ! ನಾನು ಸ್ಮಾರ್ಟ್‌ಕೇರ್ AI ವೈದ್ಯಕೀಯ ಸಹಾಯಕ. ಲಕ್ಷಣಗಳು, ರೋಗಗಳು, ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು, ವೈದ್ಯರು ಅಥವಾ ಇಂದಿನ ದಿನಾಂಕದ ಬಗ್ಗೆ ಕೇಳಿ. ಗಮನಿಸಿ: ಇದು ಸಾಮಾನ್ಯ ಮಾಹಿತಿ ಮಾತ್ರ, ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯವಲ್ಲ.",
    regenerate: "ಮತ್ತೆ ರಚಿಸಿ",
    newChat: "ಹೊಸ ಚಾಟ್",
    placeholder: "ಲಕ್ಷಣಗಳು, ರೋಗಗಳು, ವೈದ್ಯರು ಅಥವಾ ಇಂದಿನ ದಿನಾಂಕದ ಬಗ್ಗೆ ಕೇಳಿ...",
    thinking: "ಸ್ಮಾರ್ಟ್‌ಕೇರ್ AI ಯೋಚಿಸುತ್ತಿದೆ...",
    copy: "ನಕಲಿಸಿ",
    copied: "ನಕಲಿಸಲಾಗಿದೆ",
    listen: "ಕೇಳಿ",
    followUps: [
      "ಇಂದಿನ ದಿನಾಂಕ ಏನು?",
      "ಮಧುಮೇಹದ ಲಕ್ಷಣಗಳು ಯಾವುವು?",
      "ಇಂದು ಯಾವ ವೈದ್ಯರು ಲಭ್ಯವಿದ್ದಾರೆ?",
      "ಡೆಂಗ್ಯೂಗೆ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು",
    ],
  },
  ml: {
    title: "സ്മാർട്ട്കെയർ AI മെഡിക്കൽ അസിസ്റ്റന്റ്",
    subtitle: "ആരോഗ്യ മാർഗ്ഗനിർദ്ദേശം • ആശുപത്രി ഷെഡ്യൂൾ",
    welcome:
      "നമസ്കാരം! ഞാൻ സ്മാർട്ട്കെയർ AI മെഡിക്കൽ അസിസ്റ്റന്റാണ്. രോഗലക്ഷണങ്ങൾ, രോഗങ്ങൾ, മുൻകരുതലുകൾ, ഡോക്ടർമാർ, അല്ലെങ്കിൽ ഇന്നത്തെ തീയതി എന്നിവയെക്കുറിച്ച് ചോദിക്കാം. ശ്രദ്ധിക്കുക: ഇത് പൊതുവായ ആരോഗ്യ വിവരങ്ങൾ മാത്രമാണ്, ക്ലിനിക്കൽ രോഗനിർണ്ണയമല്ല.",
    regenerate: "വീണ്ടും നൽകുക",
    newChat: "പുതിയ ചാറ്റ്",
    placeholder: "രോഗലക്ഷണങ്ങൾ, രോഗങ്ങൾ, ഡോക്ടർമാർ, ഇന്നത്തെ തീയതി എന്നിവ ചോദിക്കൂ...",
    thinking: "സ്മാർട്ട്കെയർ AI ചിന്തിക്കുന്നു...",
    copy: "പകർത്തുക",
    copied: "പകർത്തി",
    listen: "കേൾക്കുക",
    followUps: [
      "ഇന്നത്തെ തീയതി എന്താണ്?",
      "പ്രമേഹത്തിന്റെ ലക്ഷണങ്ങൾ എന്തൊക്കെയാണ്?",
      "ഇന്ന് ഏത് ഡോക്ടർമാർ ലഭ്യമാണ്?",
      "ഡെങ്കിപ്പനിക്കുള്ള മുൻകരുതലുകൾ",
    ],
  },
};

const INITIAL_MESSAGE: ChatMessage = {
  role: "assistant",
  text: AI_UI.en.welcome,
  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  followUps: AI_UI.en.followUps,
};

export default function AIAssistantPage() {
  const { language } = useApp();
  const ui = AI_UI[language] || AI_UI.en;
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [lastFailedText, setLastFailedText] = useState("");
  const [bookingSlot, setBookingSlot] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  function startVoiceInput() {
    const w = window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError("Voice input is not supported in this browser.");
      return;
    }
    const rec = new SpeechRec() as {
      lang: string;
      start: () => void;
      onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
      onerror: () => void;
      onend: () => void;
    };
    rec.lang = language === "kn" ? "kn-IN" : language === "ml" ? "ml-IN" : "en-IN";
    setListening(true);
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  function speakText(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/[*#]/g, ""));
    utter.lang = language === "kn" ? "kn-IN" : language === "ml" ? "ml-IN" : "en-IN";
    window.speechSynthesis.speak(utter);
  }

  async function handleReportAttach(file: File | null) {
    if (!file || loading) return;
    setLoading(true);
    setError("");
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMessages((prev) => [...prev, { role: "user", text: `Uploaded medical report: ${file.name}`, timestamp: nowTime }]);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/ai/analyze-report", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to analyze report.");
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `**Medical Report Analysis (${file.name})**\n\n${data.analysis?.summary || "Report analyzed."}`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          reportAnalysis: data.analysis ? { fileName: file.name, ...data.analysis } : undefined,
          followUps: [
            "Explain my abnormal results",
            "Which doctor should I consult?",
          ],
        },
      ]);
    } catch {
      setError("Network error while analyzing report.");
    } finally {
      setLoading(false);
    }
  }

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
              <h1 className="text-base font-bold text-[#18313D]">{ui.title}</h1>
              <p className="text-xs text-slate-500">{ui.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={loading || messages.length < 2}
              title={ui.regenerate}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {ui.regenerate}
            </button>
            <button
              type="button"
              onClick={handleNewConversation}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-lg border border-[#087F8C] px-2.5 py-1.5 text-xs font-semibold text-[#087F8C] hover:bg-[#DDF4EF]"
            >
              <PlusCircle className="h-3.5 w-3.5" /> {ui.newChat}
            </button>
          </div>
        </div>

        <div aria-live="polite" className="flex-1 space-y-4 overflow-y-auto bg-[#F7F7EF]/40 p-5">
          {messages.length === 1 && messages[0].role === "assistant" && (
            <div className="mx-auto my-6 max-w-xl rounded-2xl border border-[#DCE5DC] bg-white p-6 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#245B48] text-white shadow-sm">
                <Bot className="h-7 w-7" />
              </div>
              <h2 className="mt-3 text-xl font-bold text-[#24352C]">Hello! I&apos;m SmartCare AI</h2>
              <p className="mt-1 text-xs font-semibold text-[#245B48]">Your intelligent healthcare companion.</p>
              <p className="mt-2 text-xs text-[#667B6C]">
                Ask me about symptoms, health conditions, preventive care, doctors, appointments, and general health information.
              </p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {ui.followUps.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => submitMessage(prompt)}
                    className="rounded-xl border border-[#DCE5DC] bg-[#F7F7EF] px-3 py-2.5 text-left text-xs font-medium text-[#24352C] transition hover:border-[#245B48] hover:bg-[#EAF2EB]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, idx) => (
            <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-[#DCEBE0] text-[#24352C] border border-[#A9C7AA]"
                    : m.isEmergency
                    ? "border border-red-300 bg-red-50 text-red-900"
                    : "border border-[#DCE5DC] bg-[#EAF2EB] text-[#24352C]"
                }`}
              >
                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap">{m.text}</p>
                ) : (
                  <MarkdownMessage content={m.text} />
                )}
                {m.reportAnalysis && (
                  <div className="mt-3 space-y-3 rounded-xl border border-[#DCE5DC] bg-white p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#24352C]">
                        Extracted Parameters ({m.reportAnalysis.labResults?.length || 0})
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/patient/medical-history", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                diagnosis: m.reportAnalysis?.conditions?.[0] || `Report: ${m.reportAnalysis?.fileName}`,
                                doctorName: m.reportAnalysis?.doctorName,
                                consultationDate: m.reportAnalysis?.consultationDate,
                                notes: m.reportAnalysis?.summary,
                              }),
                            });
                            setMessages((prev) => [
                              ...prev,
                              {
                                role: "assistant",
                                text: `✅ Saved **${m.reportAnalysis?.fileName}** to your **Medical History**.`,
                                timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                              },
                            ]);
                          }}
                          className="rounded-lg bg-[#38845D] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#244C3B]"
                        >
                          Save to Medical History
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="rounded-lg border border-[#DCE5DC] px-2.5 py-1 text-[11px] font-semibold text-[#24352C]"
                        >
                          Print / PDF
                        </button>
                      </div>
                    </div>

                    {m.reportAnalysis.labResults?.length > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[11px]">
                          <thead>
                            <tr className="border-b border-[#DCE5DC] text-[#667B6C]">
                              <th scope="col" className="py-1.5 pr-2">Test Name</th>
                              <th scope="col" className="py-1.5 pr-2">Result</th>
                              <th scope="col" className="py-1.5 pr-2">Reference Range</th>
                              <th scope="col" className="py-1.5">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {m.reportAnalysis.labResults.map((lab, idx2) => (
                              <tr key={idx2} className="border-b border-[#DCE5DC]/50">
                                <td className="py-1.5 pr-2 font-semibold text-[#24352C]">{lab.testName}</td>
                                <td className="py-1.5 pr-2">{lab.value}</td>
                                <td className="py-1.5 pr-2 text-[#667B6C]">{lab.referenceRange || "N/A"}</td>
                                <td className="py-1.5">
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                      lab.status === "Normal"
                                        ? "bg-emerald-100 text-emerald-800"
                                        : lab.status === "High" || lab.status === "Low"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    {lab.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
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
                  <>
                    <button
                      type="button"
                      onClick={() => handleCopy(m.text, idx)}
                      className="inline-flex items-center gap-0.5 hover:text-[#087F8C]"
                    >
                      {copiedIdx === idx ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                      {copiedIdx === idx ? "Copied" : "Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={() => speakText(m.text)}
                      title="Read aloud"
                      className="inline-flex items-center gap-0.5 hover:text-[#087F8C]"
                    >
                      <Volume2 className="h-3 w-3" /> Listen
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#087F8C]" /> {ui.thinking}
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
          <label
            title="Attach Medical Report (PDF, JPG, PNG)"
            className="cursor-pointer rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
          >
            <Paperclip className="h-4 w-4" />
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => handleReportAttach(e.target.files?.[0] || null)}
            />
          </label>
          <button
            type="button"
            onClick={startVoiceInput}
            title="Voice input"
            className={`rounded-xl border p-2.5 ${listening ? "border-red-400 bg-red-50 text-red-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
          >
            <Mic className="h-4 w-4" />
          </button>
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={ui.placeholder}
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
