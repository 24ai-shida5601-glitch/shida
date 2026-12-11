import { Navbar } from "@/components/layout/Navbar";
import { DEMO_DOCTORS } from "@/lib/demo-store";
import Link from "next/link";

export default function DoctorsPage() {
  return (
    <div className="min-h-screen bg-[#F7FAFA]">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-bold text-[#18313D]">Our Medical Specialists</h1>
        <p className="mt-2 text-sm text-slate-600">View doctor profiles, consultation fees, and real-time availability.</p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {DEMO_DOCTORS.map((doc) => (
            <div key={doc.id} className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-full bg-[#DDF4EF] px-2.5 py-0.5 text-xs font-semibold text-[#087F8C]">
                    {doc.departmentName}
                  </span>
                  <h2 className="mt-2 text-xl font-bold text-[#18313D]">{doc.name}</h2>
                  <p className="text-sm font-medium text-slate-500">{doc.specialty} • {doc.qualification}</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  Available
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-600">{doc.bio}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <span>{doc.experienceYears} yrs experience • {doc.roomNumber}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-[#18313D]">₹{doc.consultationFee}</span>
                  <Link
                    href="/patient/book-appointment"
                    className="rounded-lg bg-[#087F8C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066570]"
                  >
                    Book Appointment
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
