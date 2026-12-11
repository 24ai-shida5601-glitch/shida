import { Navbar } from "@/components/layout/Navbar";
import { ShieldCheck, Bot, Users, Activity } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#F7FAFA]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-bold text-[#18313D]">About SmartCare</h1>
        <p className="mt-3 text-base text-slate-600">
          SmartCare is an AI-Based Smart Doctor Appointment and Patient Management System designed to
          streamline hospital operations, reduce patient waiting times, and support continuity of care.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {[
            { icon: Bot, title: "Responsible AI Assistance", desc: "Preliminary symptom triage, waiting-time prediction, and medical bill explanations powered by Gemini API." },
            { icon: Users, title: "Connected Care Teams", desc: "Unified portals for Patients, Doctors, Receptionists, and Hospital Administrators." },
            { icon: ShieldCheck, title: "Healthcare Data Protection", desc: "Role-based access control, encrypted sessions, and strict patient record privacy." },
            { icon: Activity, title: "Continuity-of-Care", desc: "Digital visit summaries, medication reminders, and automated follow-up tracking." },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
              <item.icon className="h-6 w-6 text-[#087F8C]" />
              <h2 className="mt-3 text-lg font-bold text-[#18313D]">{item.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
