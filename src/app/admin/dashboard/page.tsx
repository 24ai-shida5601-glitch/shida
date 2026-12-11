"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { adminNav } from "@/components/layout/role-nav";
import { DEMO_DEPARTMENTS, DEMO_DOCTORS } from "@/lib/demo-store";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { BarChart3, ArrowRight, Loader2 } from "lucide-react";

const deptChartData = [
  { name: "Cardiology", appointments: 42 },
  { name: "Gen. Med", appointments: 68 },
  { name: "Pediatrics", appointments: 35 },
  { name: "Orthopedics", appointments: 29 },
  { name: "Neurology", appointments: 24 },
];

interface ClassificationMetrics {
  task: string;
  test_size: number;
  accuracy_percent: number;
  precision: number;
  recall_sensitivity: number;
  specificity: number;
  f1_score: number;
  roc_auc: number;
  confusion_matrix: { tp: number; fp: number; tn: number; fn: number };
  roc_curve: { threshold: number; fpr: number; tpr: number; random: number }[];
  evaluated_at?: string;
}

export default function AdminDashboardPage() {
  const [mlData, setMlData] = useState<ClassificationMetrics | null>(null);
  const [mlLoading, setMlLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/ml-metrics", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setMlData(d.classification || null))
      .catch(() => setMlData(null))
      .finally(() => setMlLoading(false));
  }, []);

  return (
    <DashboardShell roleLabel="Hospital Admin" userName="Dr. Meera Nair" navItems={adminNav}>
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5 shadow-sm">
            <p className="text-xs font-semibold text-[#94A3B8]">Total Doctors</p>
            <p className="mt-2 text-2xl font-bold text-white">{DEMO_DOCTORS.length}</p>
          </div>
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5 shadow-sm">
            <p className="text-xs font-semibold text-[#94A3B8]">Departments</p>
            <p className="mt-2 text-2xl font-bold text-white">{DEMO_DEPARTMENTS.length}</p>
          </div>
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5 shadow-sm">
            <p className="text-xs font-semibold text-[#94A3B8]">Avg. Waiting Time</p>
            <p className="mt-2 text-2xl font-bold text-[#22D3EE]">15 mins</p>
          </div>
          <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5 shadow-sm">
            <p className="text-xs font-semibold text-[#94A3B8]">No-Show Rate (Demo)</p>
            <p className="mt-2 text-2xl font-bold text-[#34D399]">4.2%</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-white">Department-wise Appointments</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#94A3B8" }} />
                <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} />
                <Tooltip />
                <Bar dataKey="appointments" fill="#06B6D4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Model Performance Overview */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-5 w-5 text-[#22D3EE]" />
              <div>
                <h2 className="text-lg font-bold text-white">AI Model Performance Overview</h2>
                <p className="text-xs text-[#94A3B8]">
                  {mlData ? `${mlData.task} • Test Set: ${mlData.test_size} records` : "Live evaluation metrics"}
                </p>
              </div>
            </div>
            <Link
              href="/admin/ml-evaluation"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#06B6D4] px-3.5 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#06B6D4]/10"
            >
              View Full Evaluation <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {mlLoading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-[#94A3B8]">
              <Loader2 className="h-4 w-4 animate-spin text-[#22D3EE]" /> Loading AI model metrics...
            </div>
          ) : !mlData ? (
            <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6 text-sm text-[#94A3B8]">
              Evaluation data unavailable.
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                  <p className="text-xs text-[#94A3B8]">Accuracy</p>
                  <p className="mt-1 text-2xl font-bold text-[#34D399]">{mlData.accuracy_percent}%</p>
                </div>
                <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                  <p className="text-xs text-[#94A3B8]">F1 Score</p>
                  <p className="mt-1 text-2xl font-bold text-[#22D3EE]">{mlData.f1_score}</p>
                </div>
                <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                  <p className="text-xs text-[#94A3B8]">Precision</p>
                  <p className="mt-1 text-2xl font-bold text-white">{mlData.precision}</p>
                </div>
                <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                  <p className="text-xs text-[#94A3B8]">Recall (Sensitivity)</p>
                  <p className="mt-1 text-2xl font-bold text-white">{mlData.recall_sensitivity}</p>
                </div>
                <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                  <p className="text-xs text-[#94A3B8]">Specificity</p>
                  <p className="mt-1 text-2xl font-bold text-white">{mlData.specificity}</p>
                </div>
                <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                  <p className="text-xs text-[#94A3B8]">ROC-AUC</p>
                  <p className="mt-1 text-2xl font-bold text-[#22D3EE]">{mlData.roc_auc}</p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5">
                  <h3 className="mb-3 text-sm font-bold text-white">ROC Curve (AUC = {mlData.roc_auc})</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={mlData.roc_curve}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#26364C" />
                        <XAxis dataKey="fpr" type="number" domain={[0, 1]} tick={{ fontSize: 11, fill: "#94A3B8" }} />
                        <YAxis type="number" domain={[0, 1]} tick={{ fontSize: 11, fill: "#94A3B8" }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="tpr" stroke="#22D3EE" strokeWidth={2.5} dot={false} name="Model ROC" />
                        <Line type="linear" dataKey="random" stroke="#64748B" strokeDasharray="4 4" dot={false} name="Random Baseline" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-5">
                  <h3 className="mb-3 text-sm font-bold text-white">Confusion Matrix (Test Set = {mlData.test_size})</h3>
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="rounded-xl border border-[#34D399]/30 bg-[#0F172A] p-4">
                      <p className="text-xs text-[#94A3B8]">True Positive (TP)</p>
                      <p className="mt-1 text-xl font-bold text-[#34D399]">{mlData.confusion_matrix.tp}</p>
                    </div>
                    <div className="rounded-xl border border-[#FB7185]/30 bg-[#0F172A] p-4">
                      <p className="text-xs text-[#94A3B8]">False Positive (FP)</p>
                      <p className="mt-1 text-xl font-bold text-[#FB7185]">{mlData.confusion_matrix.fp}</p>
                    </div>
                    <div className="rounded-xl border border-[#FBBF24]/30 bg-[#0F172A] p-4">
                      <p className="text-xs text-[#94A3B8]">False Negative (FN)</p>
                      <p className="mt-1 text-xl font-bold text-[#FBBF24]">{mlData.confusion_matrix.fn}</p>
                    </div>
                    <div className="rounded-xl border border-[#22D3EE]/30 bg-[#0F172A] p-4">
                      <p className="text-xs text-[#94A3B8]">True Negative (TN)</p>
                      <p className="mt-1 text-xl font-bold text-[#22D3EE]">{mlData.confusion_matrix.tn}</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
