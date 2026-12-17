"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { ArrowLeft, Award, Calendar, Clock, MapPin, Stethoscope } from "lucide-react";

interface DoctorDetail {
  id: string;
  name: string;
  email: string;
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

function DoctorProfileContent() {
  const params = useParams<{ id: string }>();
  const [doctor, setDoctor] = useState<DoctorDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/doctors")
      .then((r) => r.json())
      .then((data) => {
        const found = (data.doctors || []).find((d: DoctorDetail) => d.id === params.id);
        setDoctor(found || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params.id]);

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#172D3A]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link
          href="/doctors"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#167D61] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Specialists
        </Link>

        {loading ? (
          <div className="mt-6 h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
        ) : !doctor ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <h1 className="text-xl font-bold text-[#172D3A]">Doctor Not Found</h1>
            <p className="mt-2 text-sm text-[#64748B]">The requested specialist profile could not be located.</p>
            <Link
              href="/doctors"
              className="mt-4 inline-block rounded-xl bg-[#167D61] px-4 py-2 text-xs font-semibold text-white"
            >
              Browse All Doctors
            </Link>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5F1] px-3 py-1 text-xs font-semibold text-[#167D61]">
                  <Stethoscope className="h-3.5 w-3.5" />
                  {doctor.departmentName}
                </span>
                <h1 className="mt-3 text-2xl font-bold text-[#172D3A]">{doctor.name}</h1>
                <p className="mt-1 text-sm font-medium text-[#64748B]">
                  {doctor.specialty} • {doctor.qualification}
                </p>
              </div>
              <span
                className={`self-start rounded-full px-3 py-1 text-xs font-semibold ${
                  doctor.isAvailable
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {doctor.isAvailable ? "Available for Booking" : "Currently Unavailable"}
              </span>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-slate-600">
              {doctor.bio || `Experienced specialist in ${doctor.departmentName} dedicated to personalized, evidence-based care.`}
            </p>

            <div className="mt-6 grid gap-4 rounded-xl border border-slate-100 bg-[#F7FAF9] p-5 sm:grid-cols-2 md:grid-cols-4">
              <div>
                <span className="flex items-center gap-1 text-xs text-[#64748B]">
                  <Award className="h-3.5 w-3.5 text-[#167D61]" /> Experience
                </span>
                <p className="mt-1 text-sm font-bold text-[#172D3A]">{doctor.experienceYears} Years</p>
              </div>
              <div>
                <span className="flex items-center gap-1 text-xs text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5 text-[#167D61]" /> Room
                </span>
                <p className="mt-1 text-sm font-bold text-[#172D3A]">{doctor.roomNumber}</p>
              </div>
              <div>
                <span className="flex items-center gap-1 text-xs text-[#64748B]">
                  <Clock className="h-3.5 w-3.5 text-[#167D61]" /> Consultation
                </span>
                <p className="mt-1 text-sm font-bold text-[#172D3A]">{doctor.consultationMins} mins</p>
              </div>
              <div>
                <span className="flex items-center gap-1 text-xs text-[#64748B]">
                  <Calendar className="h-3.5 w-3.5 text-[#167D61]" /> Schedule
                </span>
                <p className="mt-1 text-sm font-bold text-[#172D3A]">Mon–Sat (9 AM – 5 PM)</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
              <div>
                <span className="text-xs text-[#64748B]">Consultation Fee</span>
                <p className="text-2xl font-bold text-[#172D3A]">₹{doctor.consultationFee}</p>
              </div>
              <Link
                href="/patient/book-appointment"
                className="rounded-xl bg-[#167D61] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#12664F]"
              >
                Book Appointment
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function DoctorProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7FAF9]" />}>
      <DoctorProfileContent />
    </Suspense>
  );
}
