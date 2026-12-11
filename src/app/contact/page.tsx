import { Navbar } from "@/components/layout/Navbar";
import { MapPin, Phone, Mail, Clock } from "lucide-react";

const DIRECTORY = [
  { area: "Reception & Registration Desk", location: "Ground Floor, Main Lobby", hours: "24/7" },
  { area: "Emergency Department", location: "Ground Floor, North Entrance", hours: "24/7" },
  { area: "Pharmacy & Laboratory", location: "Ground Floor, East Wing", hours: "7:00 AM - 10:00 PM" },
  { area: "General Medicine & Pediatrics", location: "1st Floor, Main & West Wing", hours: "8:00 AM - 8:00 PM" },
  { area: "Cardiology & Dermatology", location: "2nd Floor, East & West Wing", hours: "9:00 AM - 6:00 PM" },
  { area: "Orthopedics & Neurology", location: "3rd Floor, East & Main Wing", hours: "9:00 AM - 6:00 PM" },
];

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#F7FAFA]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-bold text-[#18313D]">Contact & Hospital Navigation</h1>
        <p className="mt-2 text-sm text-slate-600">Find our hospital location, contact details, and indoor floor directory.</p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[#18313D]">SmartCare Multispecialty Hospital</h2>
            <p className="flex items-center gap-2 text-sm text-slate-600"><MapPin className="h-4 w-4 text-[#087F8C]" /> 100 Health Avenue, Indiranagar, Bengaluru 560038</p>
            <p className="flex items-center gap-2 text-sm text-slate-600"><Phone className="h-4 w-4 text-[#087F8C]" /> +91 80 4123 9000 (Emergency: 108)</p>
            <p className="flex items-center gap-2 text-sm text-slate-600"><Mail className="h-4 w-4 text-[#087F8C]" /> care@smartcare.health</p>
            <p className="flex items-center gap-2 text-sm text-slate-600"><Clock className="h-4 w-4 text-[#087F8C]" /> OPD Hours: Mon – Sat, 8:00 AM – 8:00 PM</p>
          </div>

          <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#18313D]">Hospital Floor & Department Directory</h2>
            <div className="mt-4 space-y-3">
              {DIRECTORY.map((d) => (
                <div key={d.area} className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#18313D]">{d.area}</p>
                    <p className="text-slate-500">{d.location}</p>
                  </div>
                  <span className="rounded-full bg-[#DDF4EF] px-2.5 py-0.5 font-medium text-[#087F8C]">{d.hours}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
