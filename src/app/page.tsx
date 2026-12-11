"use client";

import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { useApp } from "@/components/providers/AppProvider";
import { t } from "@/lib/i18n";
import { DEMO_DEPARTMENTS, DEMO_DOCTORS } from "@/lib/demo-store";
import {
  CalendarCheck,
  Bot,
  Clock,
  ShieldCheck,
  Stethoscope,
  Activity,
  Sparkles,
  ArrowRight,
  Phone,
  MapPin,
  CheckCircle2,
} from "lucide-react";

export default function HomePage() {
  const { language } = useApp();

  return (
    <div className="min-h-screen bg-[#F7FAFA] text-[#18313D]">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-teal-100 bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-24">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#DDF4EF] px-3.5 py-1 text-xs font-semibold text-[#087F8C]">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Healthcare Platform
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight text-[#18313D] sm:text-5xl">
              Smart Doctor Appointments & Intelligent Patient Care
            </h1>
            <p className="text-lg text-slate-600">
              {t(language, "tagline")}. Book verified specialists, get preliminary AI symptom triage,
              track live waiting times, and manage your family&apos;s health in one connected platform.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/patient/book-appointment"
                className="inline-flex items-center gap-2 rounded-xl bg-[#087F8C] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#066570]"
              >
                <CalendarCheck className="h-4 w-4" />
                {t(language, "bookAppointment")}
              </Link>
              <Link
                href="/patient/ai-assistant"
                className="inline-flex items-center gap-2 rounded-xl border border-[#087F8C] bg-[#DDF4EF]/50 px-6 py-3.5 text-sm font-semibold text-[#087F8C] hover:bg-[#DDF4EF]"
              >
                <Bot className="h-4 w-4" />
                {t(language, "aiAssistant")}
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
              <div>
                <p className="text-2xl font-bold text-[#087F8C]">4 Roles</p>
                <p className="text-xs text-slate-500">Patient, Doctor, Reception, Admin</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#087F8C]">3 Languages</p>
                <p className="text-xs text-slate-500">English, ಕನ್ನಡ, മലയാളം</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#087F8C]">24/7 AI</p>
                <p className="text-xs text-slate-500">Triage & Wait Prediction</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-teal-100 bg-[#EAF3FA]/60 p-6 shadow-sm">
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#DDF4EF] p-2.5 text-[#087F8C]">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Live Queue Prediction</p>
                    <p className="text-sm font-bold text-[#18313D]">Estimated Wait: 15 mins (Short Wait)</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">Live</span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#DDF4EF] p-2.5 text-[#087F8C]">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">AI Symptom Triage</p>
                    <p className="text-sm font-bold text-[#18313D]">Instant Department & Urgency Guidance</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#087F8C]" />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#DDF4EF] p-2.5 text-[#087F8C]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Waitlist Auto-Match</p>
                    <p className="text-sm font-bold text-[#18313D]">Automatic Earlier Slot Recovery</p>
                  </div>
                </div>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Departments */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#18313D] sm:text-3xl">Hospital Departments</h2>
            <p className="mt-1 text-sm text-slate-600">Specialized care across 6 core medical departments.</p>
          </div>
          <Link href="/departments" className="text-sm font-semibold text-[#087F8C] hover:underline">
            View all departments →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DEMO_DEPARTMENTS.map((dept) => (
            <div key={dept.id} className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm transition hover:shadow-md">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#DDF4EF] text-[#087F8C]">
                <Stethoscope className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-[#18313D]">{dept.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{dept.description}</p>
              <p className="mt-3 text-xs font-medium text-[#087F8C]">
                {dept.floor} • {dept.wing}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Doctors */}
      <section className="border-y border-teal-100 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-[#18313D] sm:text-3xl">Featured Specialists</h2>
              <p className="mt-1 text-sm text-slate-600">Experienced doctors available for real-time booking.</p>
            </div>
            <Link href="/doctors" className="text-sm font-semibold text-[#087F8C] hover:underline">
              All doctors →
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_DOCTORS.map((doc) => (
              <div key={doc.id} className="flex flex-col justify-between rounded-2xl border border-teal-100 bg-[#F7FAFA] p-5">
                <div>
                  <span className="inline-block rounded-full bg-[#DDF4EF] px-2.5 py-0.5 text-xs font-semibold text-[#087F8C]">
                    {doc.departmentName}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-[#18313D]">{doc.name}</h3>
                  <p className="text-xs font-medium text-slate-500">{doc.specialty}</p>
                  <p className="mt-2 text-xs text-slate-600">{doc.qualification} • {doc.experienceYears} yrs exp</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
                  <span className="text-sm font-bold text-[#18313D]">₹{doc.consultationFee}</span>
                  <Link
                    href="/patient/book-appointment"
                    className="rounded-lg bg-[#087F8C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#066570]"
                  >
                    Book
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works & Testimonials (Demo) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-bold text-[#18313D] sm:text-3xl">How SmartCare Works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-4">
          {[
            { step: "01", title: "AI Symptom Check", desc: "Describe symptoms to get preliminary department & urgency guidance." },
            { step: "02", title: "Book Real-Time Slot", desc: "Pick a doctor, date, and verified available time slot." },
            { step: "03", title: "Track Live Queue", desc: "Check in at reception and view real-time waiting predictions." },
            { step: "04", title: "Continuity of Care", desc: "Access digital visit summaries, prescriptions, and reminders." },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-teal-100 bg-white p-6">
              <span className="text-2xl font-extrabold text-[#087F8C]">{item.step}</span>
              <h3 className="mt-2 text-base font-bold text-[#18313D]">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-2xl border border-teal-100 bg-[#EAF3FA]/60 p-8">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-[#18313D]">Patient Stories</h3>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500">Demo Testimonials</span>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {[
              { name: "Aarav G. (Demo)", quote: "The AI triage guided me to General Medicine in seconds, and I tracked my 15-minute wait from home." },
              { name: "Lakshmi R. (Demo)", quote: "Booking follow-ups for my parents and getting Kannada language support made everything effortless." },
              { name: "Vikram S. (Demo)", quote: "When an earlier slot opened up, SmartCare notified me immediately. Saved me 3 days of waiting!" },
            ].map((item) => (
              <div key={item.name} className="rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-600">&ldquo;{item.quote}&rdquo;</p>
                <p className="mt-3 text-xs font-bold text-[#087F8C]">{item.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-teal-100 bg-[#18313D] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#DDF4EF]" />
              <span className="text-lg font-bold">SmartCare</span>
            </div>
            <p className="mt-2 text-sm text-slate-300">
              AI-Based Smart Doctor Appointment & Patient Management System.
            </p>
          </div>
          <div className="space-y-2 text-sm text-slate-300">
            <p className="font-semibold text-white">Hospital Contact</p>
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4" /> 100 Health Avenue, Indiranagar, Bengaluru</p>
            <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> +91 80 4123 9000</p>
          </div>
          <div className="space-y-2 text-sm text-slate-300">
            <p className="font-semibold text-white">Quick Portals</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/login" className="hover:text-[#DDF4EF]">Sign In</Link>
              <Link href="/register" className="hover:text-[#DDF4EF]">Register</Link>
              <Link href="/doctors" className="hover:text-[#DDF4EF]">Doctors</Link>
              <Link href="/departments" className="hover:text-[#DDF4EF]">Departments</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
