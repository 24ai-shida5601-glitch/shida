import { Navbar } from "@/components/layout/Navbar";
import { DEMO_DEPARTMENTS } from "@/lib/demo-store";
import Link from "next/link";

export default function DepartmentsPage() {
  return (
    <div className="min-h-screen bg-[#F7FAFA]">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-bold text-[#18313D]">Hospital Departments</h1>
        <p className="mt-2 text-sm text-slate-600">Explore our specialized medical departments and floor locations.</p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {DEMO_DEPARTMENTS.map((dept) => (
            <div key={dept.id} className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
              <span className="rounded-full bg-[#DDF4EF] px-2.5 py-0.5 text-xs font-semibold text-[#087F8C]">{dept.code}</span>
              <h2 className="mt-3 text-xl font-bold text-[#18313D]">{dept.name}</h2>
              <p className="mt-2 text-sm text-slate-600">{dept.description}</p>
              <p className="mt-3 text-xs font-medium text-slate-500">Location: {dept.floor}, {dept.wing}</p>
              <Link
                href="/patient/book-appointment"
                className="mt-4 inline-block rounded-lg bg-[#087F8C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066570]"
              >
                Book in {dept.name}
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
