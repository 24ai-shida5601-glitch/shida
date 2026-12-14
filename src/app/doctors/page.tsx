"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Search, Filter, Stethoscope, Clock, MapPin, Award, ChevronLeft, ChevronRight } from "lucide-react";

interface Doctor {
  id: string;
  userId: string;
  name: string;
  email: string;
  departmentId: string;
  departmentName: string;
  specialty: string;
  qualification: string;
  experienceYears: number;
  consultationFee: number;
  consultationMins: number;
  roomNumber: string;
  isAvailable: boolean;
  bio?: string | null;
}

interface Department {
  id: string;
  name: string;
  code: string;
}

const PAGE_SIZE = 12;

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<"exp" | "fee_asc" | "fee_desc" | "name">("exp");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetch("/api/doctors")
      .then((r) => r.json())
      .then((data) => {
        if (data.doctors) setDoctors(data.doctors);
        if (data.departments) setDepartments(data.departments);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = doctors.filter((doc) => {
      if (selectedDept !== "ALL" && doc.departmentName !== selectedDept) return false;
      if (onlyAvailable && !doc.isAvailable) return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.departmentName.toLowerCase().includes(q) ||
        doc.qualification.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === "exp") return b.experienceYears - a.experienceYears;
      if (sortBy === "fee_asc") return a.consultationFee - b.consultationFee;
      if (sortBy === "fee_desc") return b.consultationFee - a.consultationFee;
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [doctors, search, selectedDept, onlyAvailable, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, selectedDept, onlyAvailable, sortBy]);

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#172D3A]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5F1] px-3 py-1 text-xs font-semibold text-[#167D61]">
              <Stethoscope className="h-3.5 w-3.5" />
              SmartCare Specialist Directory
            </span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#172D3A]">
              Our Medical Specialists
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Browse {doctors.length} specialists across {departments.length} departments, view profiles, and book appointments.
            </p>
          </div>
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
            Sample/demo doctor profiles for development &amp; testing.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by doctor name, specialty, or qualification..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-[#172D3A] placeholder:text-slate-400 focus:border-[#167D61] focus:outline-none"
            />
          </div>

          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              aria-label="Filter by department"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-[#172D3A] focus:border-[#167D61] focus:outline-none"
            >
              <option value="ALL">All Departments ({departments.length})</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort doctors"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#172D3A] focus:border-[#167D61] focus:outline-none"
            >
              <option value="exp">Experience: High–Low</option>
              <option value="fee_asc">Fee: Low–High</option>
              <option value="fee_desc">Fee: High–Low</option>
              <option value="name">Name: A–Z</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F7FAF9] px-3 py-2 text-xs font-medium text-[#172D3A] md:col-span-2">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 accent-[#167D61]"
            />
            Available Only
          </label>
        </div>

        {/* Results count */}
        <div className="mt-4 flex items-center justify-between text-xs text-[#64748B]">
          <span>
            Showing {paginated.length} of {filtered.length} doctors
          </span>
          {totalPages > 1 && (
            <span>
              Page {currentPage} of {totalPages}
            </span>
          )}
        </div>

        {/* Doctor Grid */}
        {loading ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
            ))}
          </div>
        ) : paginated.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <p className="text-base font-semibold text-[#172D3A]">No doctors match your filters</p>
            <p className="mt-1 text-sm text-[#64748B]">Try clearing your search or selecting another department.</p>
            <button
              onClick={() => {
                setSearch("");
                setSelectedDept("ALL");
                setOnlyAvailable(false);
              }}
              className="mt-4 rounded-xl bg-[#167D61] px-4 py-2 text-xs font-semibold text-white hover:bg-[#12664F]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {paginated.map((doc) => {
              const initials = doc.name
                .replace(/^Dr\.\s*/i, "")
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-[#20A58A] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8F5F1] text-sm font-bold text-[#167D61]">
                          {initials}
                        </div>
                        <div>
                          <span className="inline-block rounded-full bg-[#E8F5F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#167D61]">
                            {doc.departmentName}
                          </span>
                          <h2 className="mt-1 text-lg font-bold text-[#172D3A]">{doc.name}</h2>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          doc.isAvailable
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {doc.isAvailable ? "Available" : "Unavailable"}
                      </span>
                    </div>

                    <p className="mt-2 text-xs font-medium text-[#64748B]">
                      {doc.specialty} • {doc.qualification}
                    </p>
                    <p className="mt-3 line-clamp-2 text-sm text-slate-600">
                      {doc.bio || `Specialist in ${doc.departmentName} providing evidence-based patient care.`}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Award className="h-3.5 w-3.5 text-[#167D61]" />
                        {doc.experienceYears} yrs exp
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#167D61]" />
                        {doc.roomNumber}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#167D61]" />
                        {doc.consultationMins} min
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <div>
                      <span className="text-[11px] text-[#64748B]">Consultation</span>
                      <p className="text-base font-bold text-[#172D3A]">₹{doc.consultationFee}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/doctors/${doc.id}`}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#172D3A] hover:bg-slate-50"
                      >
                        View Profile
                      </Link>
                      <Link
                        href="/patient/book-appointment"
                        className="rounded-xl bg-[#167D61] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#12664F]"
                      >
                        Book
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#172D3A] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>
            <span className="px-3 text-xs font-medium text-[#64748B]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#172D3A] disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
