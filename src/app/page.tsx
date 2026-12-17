"use client";

import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { useApp } from "@/components/providers/AppProvider";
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
  Users,
  UserCheck,
  ClipboardList,
  LayoutDashboard,
  RefreshCw,
} from "lucide-react";

const HOME_COPY = {
  en: {
    badge: "AI-Powered Smart Healthcare Platform",
    heroTitle: "Smarter Healthcare. Faster Care. Better Outcomes.",
    heroDesc:
      "Book verified specialists across 18 departments, get preliminary AI symptom triage, track live queue waiting times, and manage your family's health in one connected platform.",
    ctaBook: "Book an Appointment",
    ctaAi: "AI Health Assistant",
    statDepts: "18",
    statDeptsLabel: "Medical Departments",
    statDocs: "80+",
    statDocsLabel: "Specialist Profiles",
    statLangs: "3",
    statLangsLabel: "Languages (EN / KN / ML)",
    featuresTitle: "Intelligent Healthcare Features",
    featuresSub: "Designed for patients, doctors, receptionists, and hospital administrators.",
    rolesTitle: "Built for Every Hospital Role",
    rolesSub: "Dedicated portals with role-based access control and real-time PostgreSQL sync.",
    howTitle: "How SmartCare Works",
    whyTitle: "Why Choose SmartCare",
    contactTitle: "Need Help or Emergency Care?",
    contactDesc: "For medical emergencies in India, call 112 immediately or visit the Emergency Department.",
    disclaimer:
      "AI Symptom Triage and AI Health Assistant provide preliminary informational guidance only and do not replace a qualified doctor.",
  },
  kn: {
    badge: "AI-ಚಾಲಿತ ಸ್ಮಾರ್ಟ್ ಆರೋಗ್ಯ ವೇದಿಕೆ",
    heroTitle: "ಸ್ಮಾರ್ಟ್ ಆರೋಗ್ಯ ಸೇವೆ. ವೇಗದ ಚಿಕಿತ್ಸೆ. ಉತ್ತಮ ಫಲಿತಾಂಶ.",
    heroDesc:
      "18 ವಿಭಾಗಗಳಲ್ಲಿ ತಜ್ಞ ವೈದ್ಯರನ್ನು ಬುಕ್ ಮಾಡಿ, ಪ್ರಾಥಮಿಕ AI ರೋಗಲಕ್ಷಣ ವಿಶ್ಲೇಷಣೆ ಪಡೆಯಿರಿ, ಲೈವ್ ಕ್ಯೂ ಸಮಯವನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.",
    ctaBook: "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ",
    ctaAi: "AI ಆರೋಗ್ಯ ಸಹಾಯಕ",
    statDepts: "18",
    statDeptsLabel: "ವೈದ್ಯಕೀಯ ವಿಭಾಗಗಳು",
    statDocs: "80+",
    statDocsLabel: "ತಜ್ಞ ವೈದ್ಯರು",
    statLangs: "3",
    statLangsLabel: "ಭಾಷೆಗಳು (EN / KN / ML)",
    featuresTitle: "ಬುದ್ಧಿವಂತ ಆರೋಗ್ಯ ವೈಶಿಷ್ಟ್ಯಗಳು",
    featuresSub: "ರೋಗಿಗಳು, ವೈದ್ಯರು, ರಿಸೆಪ್ಷನಿಸ್ಟ್ ಮತ್ತು ಆಡಳಿತಗಾರರಿಗಾಗಿ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ.",
    rolesTitle: "ಪ್ರತಿ ಆಸ್ಪತ್ರೆ ಪಾತ್ರಕ್ಕೂ ಪ್ರತ್ಯೇಕ ಪೋರ್ಟಲ್",
    rolesSub: "ಸುರಕ್ಷಿತ ಪಾತ್ರ-ಆಧಾರಿತ ಪ್ರವೇಶ ಮತ್ತು ನೈಜ-ಸಮಯದ ಡೇಟಾಬೇಸ್ ಸಂಪರ್ಕ.",
    howTitle: "SmartCare ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    whyTitle: "SmartCare ಏಕೆ ಆರಿಸಬೇಕು",
    contactTitle: "ಸಹಾಯ ಅಥವಾ ತುರ್ತು ಸೇವೆ ಬೇಕೇ?",
    contactDesc: "ಭಾರತದಲ್ಲಿ ವೈದ್ಯಕೀಯ ತುರ್ತು ಪರಿಸ್ಥಿತಿಗಾಗಿ ತಕ್ಷಣ 112 ಗೆ ಕರೆ ಮಾಡಿ.",
    disclaimer:
      "AI ರೋಗಲಕ್ಷಣ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು AI ಆರೋಗ್ಯ ಸಹಾಯಕವು ಪ್ರಾಥಮಿಕ ಮಾಹಿತಿಗಾಗಿ ಮಾತ್ರ; ಇದು ವೈದ್ಯರ ಸಲಹೆಗೆ ಪರ್ಯಾಯವಲ್ಲ.",
  },
  ml: {
    badge: "AI-അധിഷ്ഠിത സ്മാർട്ട് ഹെൽത്ത്‌കെയർ പ്ലാറ്റ്‌ഫോം",
    heroTitle: "മികച്ച ആരോഗ്യ സംരക്ഷണം. വേഗത്തിലുള്ള സേവനം.",
    heroDesc:
      "18 വിഭാഗങ്ങളിലായി വിദഗ്ധ ഡോക്ടർമാരെ ബുക്ക് ചെയ്യുക, പ്രാഥമിക AI രോഗലക്ഷണ പരിശോധന നടത്തുക, തത്സമയ ക്യൂ സമയം അറിയുക.",
    ctaBook: "അപ്പോയിന്റ്മെന്റ് ബുക്ക് ചെയ്യുക",
    ctaAi: "AI ഹെൽത്ത് അസിസ്റ്റന്റ്",
    statDepts: "18",
    statDeptsLabel: "മെഡിക്കൽ വിഭാഗങ്ങൾ",
    statDocs: "80+",
    statDocsLabel: "സ്പെഷ്യലിസ്റ്റ് ഡോക്ടർമാർ",
    statLangs: "3",
    statLangsLabel: "ഭാഷകൾ (EN / KN / ML)",
    featuresTitle: "സ്മാർട്ട് ഹെൽത്ത്‌കെയർ സവിശേഷതകൾ",
    featuresSub: "രോഗികൾക്കും ഡോക്ടർമാർക്കും റിസപ്ഷനിസ്റ്റുകൾക്കും അഡ്മിനുകൾക്കുമായി നിർമ്മിച്ചത്.",
    rolesTitle: "നാല് ഉപയോക്തൃ റോളുകൾ",
    rolesSub: "സുരക്ഷിതമായ റോൾ-അധിഷ്ഠിത പോർട്ടലുകളും തത്സമയ ഡാറ്റാബേസ് സിങ്കും.",
    howTitle: "SmartCare എങ്ങനെ പ്രവർത്തിക്കുന്നു",
    whyTitle: "എന്തുകൊണ്ട് SmartCare തിരഞ്ഞെടുക്കണം",
    contactTitle: "സഹായമോ അടിയന്തര സേവനമോ ആവശ്യമുണ്ടോ?",
    contactDesc: "അടിയന്തര വൈദ്യസഹായത്തിനായി ഉടൻ 112-ൽ വിളിക്കുക.",
    disclaimer:
      "AI രോഗലക്ഷണ പരിശോധനയും AI അസിസ്റ്റന്റും പ്രാഥമിക വിവരങ്ങൾക്ക് മാത്രമാണ്; ഇത് ഡോക്ടറുടെ നിർദ്ദേശത്തിന് പകരമല്ല.",
  },
};

export default function HomePage() {
  const { language } = useApp();
  const c = HOME_COPY[language as keyof typeof HOME_COPY] || HOME_COPY.en;

  const features = [
    {
      title: "AI Symptom Triage",
      desc: "Preliminary symptom analysis with emergency red-flag detection (112) and department guidance.",
      href: "/patient/symptom-triage",
      icon: Activity,
    },
    {
      title: "Live Queue Prediction",
      desc: "Track real-time queue token, patients ahead, and estimated waiting time.",
      href: "/patient/waiting-time",
      icon: Clock,
    },
    {
      title: "Waitlist Auto-Match",
      desc: "Automatically find earlier available appointment slots when cancellations occur.",
      href: "/patient/my-appointments",
      icon: RefreshCw,
    },
    {
      title: "Smart Appointment Booking",
      desc: "Book verified specialists across 18 departments with live slot availability.",
      href: "/patient/book-appointment",
      icon: CalendarCheck,
    },
  ];

  const roles = [
    {
      title: "Patient",
      desc: "Book appointments, track waiting time, view medical history, and chat with AI.",
      href: "/login",
      icon: Users,
    },
    {
      title: "Doctor",
      desc: "Manage daily consultations, patient queue, prescriptions, and visit summaries.",
      href: "/login",
      icon: Stethoscope,
    },
    {
      title: "Receptionist",
      desc: "Check in patients, manage walk-ins, and coordinate live doctor queues.",
      href: "/login",
      icon: ClipboardList,
    },
    {
      title: "Admin",
      desc: "Monitor hospital operations, doctor schedules, and ML model performance.",
      href: "/login",
      icon: LayoutDashboard,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#172D3A]">
      <Navbar />

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-white to-[#F7FAF9]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-20">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#E8F5F1] px-3.5 py-1 text-xs font-semibold text-[#167D61]">
              <Sparkles className="h-3.5 w-3.5" />
              {c.badge}
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight text-[#172D3A] sm:text-5xl">
              {c.heroTitle}
            </h1>
            <p className="text-base leading-relaxed text-[#64748B] sm:text-lg">{c.heroDesc}</p>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/patient/book-appointment"
                className="inline-flex items-center gap-2 rounded-xl bg-[#167D61] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#12664F]"
              >
                <CalendarCheck className="h-4 w-4" />
                {c.ctaBook}
              </Link>
              <Link
                href="/patient/ai-assistant"
                className="inline-flex items-center gap-2 rounded-xl border border-[#167D61] bg-[#E8F5F1] px-6 py-3.5 text-sm font-semibold text-[#167D61] transition hover:bg-[#d7efe8]"
              >
                <Bot className="h-4 w-4" />
                {c.ctaAi}
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-5">
              <div>
                <p className="text-2xl font-bold text-[#167D61]">{c.statDepts}</p>
                <p className="text-xs text-[#64748B]">{c.statDeptsLabel}</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#167D61]">{c.statDocs}</p>
                <p className="text-xs text-[#64748B]">{c.statDocsLabel}</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#167D61]">{c.statLangs}</p>
                <p className="text-xs text-[#64748B]">{c.statLangsLabel}</p>
              </div>
            </div>
          </div>

          {/* Dashboard Preview Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold text-[#167D61]">SmartCare Live Portal</p>
                <h2 className="text-lg font-bold text-[#172D3A]">Connected Care Overview</h2>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                PostgreSQL Live
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#F7FAF9] p-4">
                <p className="text-xs text-[#64748B]">Specialist Directory</p>
                <p className="mt-1 text-sm font-bold text-[#172D3A]">18 Hospital Departments</p>
              </div>
              <div className="rounded-2xl bg-[#F7FAF9] p-4">
                <p className="text-xs text-[#64748B]">Emergency Safety</p>
                <p className="mt-1 text-sm font-bold text-[#172D3A]">Instant 112 Detection</p>
              </div>
              <div className="rounded-2xl bg-[#F7FAF9] p-4">
                <p className="text-xs text-[#64748B]">Multilingual AI</p>
                <p className="mt-1 text-sm font-bold text-[#172D3A]">English • ಕನ್ನಡ • മലയാളം</p>
              </div>
              <div className="rounded-2xl bg-[#F7FAF9] p-4">
                <p className="text-xs text-[#64748B]">Queue Navigator</p>
                <p className="mt-1 text-sm font-bold text-[#172D3A]">Real-Time Wait Estimates</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#172D3A] sm:text-3xl">{c.featuresTitle}</h2>
          <p className="mt-2 text-sm text-[#64748B]">{c.featuresSub}</p>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <Link
                key={f.title}
                href={f.href}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-[#20A58A] hover:shadow-md"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5F1] text-[#167D61]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#172D3A]">{f.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{f.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#167D61] group-hover:underline">
                  Explore <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Four User Roles */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-[#172D3A] sm:text-3xl">{c.rolesTitle}</h2>
            <p className="mt-2 text-sm text-[#64748B]">{c.rolesSub}</p>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map((r) => {
              const Icon = r.icon;
              return (
                <Link
                  key={r.title}
                  href={r.href}
                  className="rounded-2xl border border-slate-200 bg-[#F7FAF9] p-6 transition hover:border-[#167D61] hover:bg-white hover:shadow-sm"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#167D61] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#172D3A]">{r.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">{r.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* How SmartCare Works & Why Choose SmartCare */}
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#172D3A]">{c.howTitle}</h2>
          <ol className="mt-4 space-y-3 text-sm text-[#64748B]">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E8F5F1] text-xs font-bold text-[#167D61]">1</span>
              Describe symptoms in AI Triage or browse 18 hospital departments.
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E8F5F1] text-xs font-bold text-[#167D61]">2</span>
              Select a verified doctor and real-time available slot.
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E8F5F1] text-xs font-bold text-[#167D61]">3</span>
              Track live queue waiting time and receive digital visit summaries.
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#172D3A]">{c.whyTitle}</h2>
          <ul className="mt-4 space-y-3 text-sm text-[#64748B]">
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#167D61]" />
              Safety-first emergency red-flag detection (India 112).
            </li>
            <li className="flex items-center gap-2.5">
              <UserCheck className="h-4 w-4 shrink-0 text-[#167D61]" />
              Real PostgreSQL doctor schedules and concurrency-safe booking.
            </li>
            <li className="flex items-center gap-2.5">
              <Bot className="h-4 w-4 shrink-0 text-[#167D61]" />
              Multilingual AI support in English, Kannada, and Malayalam.
            </li>
          </ul>
        </div>
      </section>

      {/* Contact & Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-4 rounded-2xl bg-[#E8F5F1] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-[#172D3A]">{c.contactTitle}</h3>
              <p className="mt-1 text-xs text-[#64748B]">{c.contactDesc}</p>
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#167D61]">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4" /> Emergency: 112
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> SmartCare Multispecialty Hospital
              </span>
            </div>
          </div>
          <p className="mt-6 text-center text-xs text-[#64748B]">{c.disclaimer}</p>
          <p className="mt-2 text-center text-xs text-slate-400">
            © 2026 SmartCare — AI-Based Smart Doctor Appointment &amp; Patient Management System
          </p>
        </div>
      </footer>
    </div>
  );
}
