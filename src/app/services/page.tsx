import { Navbar } from "@/components/layout/Navbar";
import Link from "next/link";

const SERVICES = [
  { title: "Smart Appointment Booking", desc: "Real-time doctor slot availability with double-booking prevention and instant confirmation IDs.", href: "/patient/book-appointment" },
  { title: "AI Medical Assistant", desc: "Natural language healthcare guidance, department suggestions, and terminology explanations.", href: "/patient/ai-assistant" },
  { title: "AI Symptom Triage", desc: "Structured symptom assessment with Routine, Priority, Urgent, and Emergency guidance.", href: "/patient/symptom-triage" },
  { title: "Waitlist & Earlier Slot Finder", desc: "Automatic matching when cancellations occur so patients can move to earlier slots.", href: "/patient/my-appointments" },
  { title: "AI Medical Bill Explainer", desc: "Clear breakdown of consultation, diagnostic, lab, and medicine charges in plain language.", href: "/patient/bill-explainer" },
  { title: "Family & Continuity Care", desc: "Manage dependent appointments, medication reminders, and follow-up schedules.", href: "/patient/family" },
];

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-[#F7FAFA]">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-bold text-[#18313D]">SmartCare Services</h1>
        <p className="mt-2 text-sm text-slate-600">Comprehensive digital healthcare services for patients and hospital teams.</p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <div key={s.title} className="flex flex-col justify-between rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-[#18313D]">{s.title}</h2>
                <p className="mt-2 text-sm text-slate-600">{s.desc}</p>
              </div>
              <Link href={s.href} className="mt-4 text-sm font-semibold text-[#087F8C] hover:underline">
                Open Service →
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
