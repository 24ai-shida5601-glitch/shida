"use client";

import Link from "next/link";
import { HeartPulse, Globe, Eye, Type, Menu, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { Language, t } from "@/lib/i18n";

export function Navbar() {
  const { language, setLanguage, highContrast, setHighContrast, largeText, setLargeText } = useApp();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#DCE5DC] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#244C3B] text-white shadow-sm">
            <HeartPulse className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-[#24352C]">SmartCare</span>
            <span className="block text-[11px] font-medium text-[#38845D]">AI Healthcare Platform</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-sm font-medium text-[#18313D] hover:text-[#087F8C]">{t(language, "home")}</Link>
          <Link href="/about" className="text-sm font-medium text-[#18313D] hover:text-[#087F8C]">{t(language, "about")}</Link>
          <Link href="/services" className="text-sm font-medium text-[#18313D] hover:text-[#087F8C]">{t(language, "services")}</Link>
          <Link href="/departments" className="text-sm font-medium text-[#18313D] hover:text-[#087F8C]">{t(language, "departments")}</Link>
          <Link href="/doctors" className="text-sm font-medium text-[#18313D] hover:text-[#087F8C]">{t(language, "doctors")}</Link>
          <Link href="/contact" className="text-sm font-medium text-[#18313D] hover:text-[#087F8C]">{t(language, "contact")}</Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
            <Globe className="h-3.5 w-3.5 text-[#087F8C]" />
            <select
              aria-label={t(language, "languageLabel")}
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-transparent text-xs font-medium text-[#18313D] focus:outline-none"
            >
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ</option>
              <option value="ml">മലയാളം</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setHighContrast(!highContrast)}
            title={t(language, "highContrast")}
            className={`rounded-lg border p-1.5 text-xs ${highContrast ? "border-[#087F8C] bg-[#087F8C] text-white" : "border-slate-200 text-slate-600 hover:bg-slate-100"}`}
          >
            <Eye className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setLargeText(!largeText)}
            title={t(language, "textSize")}
            className={`rounded-lg border p-1.5 text-xs ${largeText ? "border-[#087F8C] bg-[#087F8C] text-white" : "border-slate-200 text-slate-600 hover:bg-slate-100"}`}
          >
            <Type className="h-4 w-4" />
          </button>

          <Link
            href="/login"
            className="rounded-lg border border-[#087F8C] px-3.5 py-1.5 text-sm font-semibold text-[#087F8C] hover:bg-[#DDF4EF]"
          >
            {t(language, "login")}
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-[#087F8C] px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-[#066570]"
          >
            {t(language, "register")}
          </Link>
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-[#18313D] md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link href="/" onClick={() => setOpen(false)} className="text-sm font-medium">{t(language, "home")}</Link>
            <Link href="/departments" onClick={() => setOpen(false)} className="text-sm font-medium">{t(language, "departments")}</Link>
            <Link href="/doctors" onClick={() => setOpen(false)} className="text-sm font-medium">{t(language, "doctors")}</Link>
            <Link href="/services" onClick={() => setOpen(false)} className="text-sm font-medium">{t(language, "services")}</Link>
            <Link href="/contact" onClick={() => setOpen(false)} className="text-sm font-medium">{t(language, "contact")}</Link>
            <div className="flex gap-2 pt-2">
              <Link href="/login" className="flex-1 rounded-lg border border-[#087F8C] py-2 text-center text-sm font-semibold text-[#087F8C]">
                {t(language, "login")}
              </Link>
              <Link href="/register" className="flex-1 rounded-lg bg-[#087F8C] py-2 text-center text-sm font-semibold text-white">
                {t(language, "register")}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
