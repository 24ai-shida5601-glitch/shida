"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { patientNav } from "@/components/layout/role-nav";
import { Users, Plus, User, Heart, CalendarPlus, Pencil, Trash2, Loader2, Droplets } from "lucide-react";

interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  age: number | null;
  bloodGroup: string;
}

const RELATIONSHIPS = ["Mother", "Father", "Spouse", "Son", "Daughter", "Brother", "Sister", "Other"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function FamilyPage() {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  // Add form state
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("Mother");
  const [age, setAge] = useState("");
  const [bloodGroup, setBloodGroup] = useState("O+");

  // Edit & Delete modal state
  const [editTarget, setEditTarget] = useState<FamilyMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FamilyMember | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/patient/family");
      const data = await res.json();
      setMembers(data.familyMembers || []);
    } catch {
      setError("Failed to load family members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setToast("");
    if (name.trim().length < 2) {
      setError("Please enter a valid full name.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/patient/family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          relationship,
          age: age ? Number(age) : undefined,
          bloodGroup,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add family member.");
        return;
      }
      setName("");
      setAge("");
      setToast(`${data.familyMember.name} added to your family profile.`);
      load();
    } finally {
      setSubmitting(false);
    }
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    await fetch("/api/patient/family", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editTarget),
    });
    setToast(`Updated ${editTarget.name}.`);
    setEditTarget(null);
    load();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    await fetch(`/api/patient/family?id=${deleteTarget.id}`, { method: "DELETE" });
    setToast(`Removed ${deleteTarget.name}.`);
    setDeleteTarget(null);
    load();
  }

  return (
    <DashboardShell roleLabel="Patient Portal" navItems={patientNav}>
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#164E63] text-[#22D3EE]">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-white">Family Members</h1>
                <span className="rounded-full bg-[#164E63] px-2.5 py-0.5 text-xs font-semibold text-[#67E8F9]">
                  {members.length}
                </span>
              </div>
              <p className="text-xs text-[#94A3B8]">
                Manage your family members and their healthcare appointments.
              </p>
            </div>
          </div>
        </div>

        {toast && (
          <div className="rounded-xl border border-[#34D399]/30 bg-[#16243A] p-3 text-xs font-semibold text-[#34D399]">
            {toast}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-[#FB7185]/30 bg-[#16243A] p-3 text-xs font-semibold text-[#FB7185]">
            {error}
          </div>
        )}

        {/* Add Family Member Form Card */}
        <form
          onSubmit={addMember}
          className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6 shadow-sm space-y-4"
        >
          <h2 className="text-sm font-bold text-white">Add Family Member</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Lakshmi Gowda"
                  className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] py-2 pl-9 pr-3 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">Relationship</label>
              <div className="relative">
                <Heart className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] py-2 pl-9 pr-3 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
                >
                  {RELATIONSHIPS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">Age</label>
              <input
                type="number"
                min={0}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g., 58"
                className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">Blood Group</label>
              <div className="relative">
                <Droplets className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] py-2 pl-9 pr-3 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#06B6D4] px-4 py-2.5 text-sm font-semibold text-[#0B1220] hover:bg-[#0891B2] disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Member
              </button>
            </div>
          </div>
        </form>

        {/* Family Member Cards */}
        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-[#94A3B8]">
            <Loader2 className="h-5 w-5 animate-spin text-[#22D3EE]" /> Loading family members...
          </div>
        ) : members.length === 0 ? (
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-10 text-center">
            <Users className="mx-auto h-10 w-10 text-[#64748B]" />
            <p className="mt-3 text-sm text-[#CBD5E1]">No family members added yet.</p>
            <p className="mt-1 text-xs text-[#94A3B8]">Use the form above to add a dependent for quick appointment booking.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((m) => {
              const initials = m.name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <div
                  key={m.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#26364C] bg-[#16243A] p-5 shadow-sm transition hover:border-[#22D3EE]/50 hover:bg-[#22334D]/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#164E63] text-sm font-bold text-[#67E8F9]">
                        {initials}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">{m.name}</h3>
                        <span className="mt-0.5 inline-block rounded-full bg-[#1E293B] px-2.5 py-0.5 text-[11px] font-semibold text-[#22D3EE]">
                          {m.relationship}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setEditTarget(m)}
                        title="Edit"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#22D3EE]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(m)}
                        title="Delete"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#FB7185]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-4 border-t border-[#26364C] pt-3 text-xs text-[#CBD5E1]">
                    <span>Age: <strong>{m.age ?? "N/A"}</strong></span>
                    <span>Blood: <strong className="text-[#22D3EE]">{m.bloodGroup}</strong></span>
                  </div>

                  <Link
                    href={`/patient/book-appointment?familyMemberId=${encodeURIComponent(m.id)}`}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-[#0B1220] hover:bg-[#0891B2]"
                  >
                    <CalendarPlus className="h-4 w-4" /> Book Appointment
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        {/* Edit Modal */}
        {editTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <form onSubmit={saveEdit} className="w-full max-w-md rounded-2xl border border-[#26364C] bg-[#16243A] p-6 space-y-4">
              <h3 className="text-lg font-bold text-white">Edit Family Member</h3>
              <input
                type="text"
                required
                value={editTarget.name}
                onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
                className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white"
              />
              <select
                value={editTarget.relationship}
                onChange={(e) => setEditTarget({ ...editTarget, relationship: e.target.value })}
                className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white"
              >
                {RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <select
                value={editTarget.bloodGroup}
                onChange={(e) => setEditTarget({ ...editTarget, bloodGroup: e.target.value })}
                className="w-full rounded-xl border border-[#26364C] bg-[#0F172A] px-3 py-2 text-sm text-white"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditTarget(null)} className="rounded-xl border border-[#26364C] px-4 py-2 text-xs font-semibold text-[#CBD5E1]">
                  Cancel
                </button>
                <button type="submit" className="rounded-xl bg-[#06B6D4] px-4 py-2 text-xs font-semibold text-[#0B1220]">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md rounded-2xl border border-[#26364C] bg-[#16243A] p-6 space-y-4">
              <h3 className="text-lg font-bold text-white">Remove {deleteTarget.name}?</h3>
              <p className="text-xs text-[#94A3B8]">This will remove {deleteTarget.name} from your family member list.</p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDeleteTarget(null)} className="rounded-xl border border-[#26364C] px-4 py-2 text-xs font-semibold text-[#CBD5E1]">
                  Cancel
                </button>
                <button type="button" onClick={confirmDelete} className="rounded-xl bg-[#FB7185] px-4 py-2 text-xs font-semibold text-[#0B1220]">
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
