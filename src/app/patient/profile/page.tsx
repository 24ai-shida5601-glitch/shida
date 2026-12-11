"use client";

import { useEffect, useState, useCallback } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { UserCircle, Pencil, Loader2, CheckCircle2 } from "lucide-react";

interface ProfileData {
  name: string;
  email: string;
  phone: string;
  avatarUrl: string;
  bloodGroup: string;
  emergencyContact: string;
  address: string;
  dateOfBirth: string;
  gender: string;
}

const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function PatientProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ProfileData>({
    name: "",
    email: "",
    phone: "",
    avatarUrl: "",
    bloodGroup: "",
    emergencyContact: "",
    address: "",
    dateOfBirth: "",
    gender: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/patient/profile", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setForm(data.profile);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setToast("");
    setSaving(true);
    try {
      const res = await fetch("/api/patient/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update profile.");
        return;
      }
      setEditing(false);
      setToast("Profile updated successfully.");
      load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#164E63] text-[#22D3EE]">
              <UserCircle className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold text-white">Patient Profile</h1>
          </div>
          {!loading && profile && !editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-[#0B1220] hover:bg-[#0891B2]"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit Profile
            </button>
          )}
        </div>

        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-[#34D399]/30 bg-[#16243A] p-3 text-xs font-semibold text-[#34D399]">
            <CheckCircle2 className="h-4 w-4" /> {toast}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-[#FB7185]/30 bg-[#16243A] p-3 text-xs font-semibold text-[#FB7185]">
            {error}
          </div>
        )}

        {loading || !profile ? (
          <div className="flex items-center gap-2 py-8 text-sm text-[#94A3B8]">
            <Loader2 className="h-5 w-5 animate-spin text-[#22D3EE]" /> Loading profile...
          </div>
        ) : editing ? (
          <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-[#26364C] bg-[#16243A] p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#94A3B8]">Full Name</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#94A3B8]">Email</label>
                <input type="email" disabled value={form.email} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A]/60 px-3 py-2 text-sm text-[#64748B]" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#94A3B8]">Phone Number</label>
                <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#94A3B8]">Blood Group</label>
                <select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white">
                  {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg || "Select"}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#94A3B8]">Date of Birth</label>
                <input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#94A3B8]">Gender</label>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white">
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#94A3B8]">Emergency Contact</label>
                <input type="text" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#94A3B8]">Profile Picture URL (optional)</label>
                <input type="url" value={form.avatarUrl} onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })} placeholder="https://..." className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#94A3B8]">Complete Address</label>
                <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(false)} className="rounded-xl border border-[#26364C] px-4 py-2 text-xs font-semibold text-[#CBD5E1]">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded-xl bg-[#06B6D4] px-5 py-2 text-xs font-semibold text-[#0B1220]">
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6 space-y-4 text-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><p className="text-xs text-[#94A3B8]">Full Name</p><p className="font-semibold text-white">{profile.name}</p></div>
              <div><p className="text-xs text-[#94A3B8]">Email</p><p className="font-semibold text-white">{profile.email}</p></div>
              <div><p className="text-xs text-[#94A3B8]">Phone</p><p className="font-semibold text-white">{profile.phone || "Not set"}</p></div>
              <div><p className="text-xs text-[#94A3B8]">Blood Group</p><p className="font-semibold text-[#22D3EE]">{profile.bloodGroup || "Not set"}</p></div>
              <div><p className="text-xs text-[#94A3B8]">Date of Birth</p><p className="font-semibold text-white">{profile.dateOfBirth || "Not set"}</p></div>
              <div><p className="text-xs text-[#94A3B8]">Gender</p><p className="font-semibold text-white">{profile.gender || "Not set"}</p></div>
              <div><p className="text-xs text-[#94A3B8]">Emergency Contact</p><p className="font-semibold text-white">{profile.emergencyContact || "Not set"}</p></div>
              <div className="sm:col-span-2"><p className="text-xs text-[#94A3B8]">Address</p><p className="font-semibold text-white">{profile.address || "Not set"}</p></div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
