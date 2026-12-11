"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HeartPulse, LogOut, Globe, Eye, Type, Menu, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { Language, t } from "@/lib/i18n";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

interface DashboardShellProps {
  roleLabel: string;
  userName?: string;
  navItems: NavItem[];
  children: React.ReactNode;
}

export function DashboardShell({ roleLabel, userName, navItems, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { language, setLanguage, highContrast, setHighContrast, largeText, setLargeText } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen bg-[#F5F5EC] text-[#24352C]">
      {/* Forest-Green Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-[#38845D]/30 bg-[#244C3B] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/15 px-5">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#38845D] text-white shadow-sm">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold text-white">SmartCare</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#A8C5A5]">
                {roleLabel}
              </span>
            </div>
          </Link>
          <button
            type="button"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#A8C5A5] text-[#24352C] font-semibold shadow-sm"
                    : "text-white/90 hover:bg-[#38845D]/50 hover:text-white"
                }`}
              >
                {item.icon}
                <span className="leading-snug">{t(language, item.label)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-teal-100 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            <span>{t(language, "logout")}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#DCE5DC] bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[#18313D] hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-semibold text-[#18313D]">
                {userName ? `${t(language, "welcomeBack")}, ${userName}` : roleLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
              aria-label={t(language, "highContrast")}
              aria-pressed={highContrast}
              title={t(language, "highContrast")}
              className={`rounded-lg border p-1.5 ${highContrast ? "border-[#087F8C] bg-[#087F8C] text-white" : "border-slate-200 text-slate-600"}`}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setLargeText(!largeText)}
              aria-label={t(language, "textSize")}
              aria-pressed={largeText}
              title={t(language, "textSize")}
              className={`rounded-lg border p-1.5 ${largeText ? "border-[#087F8C] bg-[#087F8C] text-white" : "border-slate-200 text-slate-600"}`}
            >
              <Type className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
