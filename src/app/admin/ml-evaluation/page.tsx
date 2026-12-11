"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { adminNav } from "@/components/layout/role-nav";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { BarChart3, Loader2 } from "lucide-react";

interface ClassificationMetrics {
  task: string;
  train_size: number;
  test_size: number;
  accuracy_percent: number;
  precision: number;
  recall_sensitivity: number;
  specificity: number;
  f1_score: number;
  roc_auc: number;
  confusion_matrix: { tp: number; fp: number; tn: number; fn: number };
  roc_curve: { threshold: number; fpr: number; tpr: number; random: number }[];
}

export default function MLEvaluationPage() {
  const [data, setData] = useState<ClassificationMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/ml-metrics", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d.classification || null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell roleLabel="Hospital Admin" navItems={adminNav}>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#164E63] text-[#22D3EE]">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">ML Model Performance Evaluation</h1>
            <p className="text-xs text-[#94A3B8]">
              {data ? `${data.task} • Held-out Test Set: ${data.test_size} records` : "Loading evaluation metrics..."}
            </p>
          </div>
        </div>

        {loading || !data ? (
          <div className="flex items-center gap-2 py-12 text-sm text-[#94A3B8]">
            <Loader2 className="h-5 w-5 animate-spin text-[#22D3EE]" /> Loading model metrics...
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
              <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                <p className="text-xs text-[#94A3B8]">Accuracy</p>
                <p className="mt-1 text-2xl font-bold text-[#34D399]">{data.accuracy_percent}%</p>
              </div>
              <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                <p className="text-xs text-[#94A3B8]">F1 Score</p>
                <p className="mt-1 text-2xl font-bold text-[#22D3EE]">{data.f1_score}</p>
              </div>
              <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                <p className="text-xs text-[#94A3B8]">Precision</p>
                <p className="mt-1 text-2xl font-bold text-white">{data.precision}</p>
              </div>
              <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                <p className="text-xs text-[#94A3B8]">Recall (Sensitivity)</p>
                <p className="mt-1 text-2xl font-bold text-white">{data.recall_sensitivity}</p>
              </div>
              <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                <p className="text-xs text-[#94A3B8]">Specificity</p>
                <p className="mt-1 text-2xl font-bold text-white">{data.specificity}</p>
              </div>
              <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-4">
                <p className="text-xs text-[#94A3B8]">ROC-AUC</p>
                <p className="mt-1 text-2xl font-bold text-[#22D3EE]">{data.roc_auc}</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6">
                <h2 className="mb-4 text-base font-bold text-white">ROC Curve (AUC = {data.roc_auc})</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.roc_curve}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#26364C" />
                      <XAxis dataKey="fpr" type="number" domain={[0, 1]} tick={{ fontSize: 11, fill: "#94A3B8" }} label={{ value: "False Positive Rate", position: "insideBottom", offset: -4, fill: "#94A3B8", fontSize: 11 }} />
                      <YAxis type="number" domain={[0, 1]} tick={{ fontSize: 11, fill: "#94A3B8" }} label={{ value: "True Positive Rate", angle: -90, position: "insideLeft", fill: "#94A3B8", fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="tpr" stroke="#22D3EE" strokeWidth={2.5} dot={false} name="Model ROC" />
                      <Line type="linear" dataKey="random" stroke="#64748B" strokeDasharray="4 4" dot={false} name="Random Baseline" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-[#26364C] bg-[#16243A] p-6">
                <h2 className="mb-4 text-base font-bold text-white">Confusion Matrix (Test Set = {data.test_size})</h2>
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="rounded-xl border border-[#34D399]/30 bg-[#0F172A] p-5">
                    <p className="text-xs text-[#94A3B8]">True Positive (TP)</p>
                    <p className="mt-1 text-2xl font-bold text-[#34D399]">{data.confusion_matrix.tp}</p>
                  </div>
                  <div className="rounded-xl border border-[#FB7185]/30 bg-[#0F172A] p-5">
                    <p className="text-xs text-[#94A3B8]">False Positive (FP)</p>
                    <p className="mt-1 text-2xl font-bold text-[#FB7185]">{data.confusion_matrix.fp}</p>
                  </div>
                  <div className="rounded-xl border border-[#FBBF24]/30 bg-[#0F172A] p-5">
                    <p className="text-xs text-[#94A3B8]">False Negative (FN)</p>
                    <p className="mt-1 text-2xl font-bold text-[#FBBF24]">{data.confusion_matrix.fn}</p>
                  </div>
                  <div className="rounded-xl border border-[#22D3EE]/30 bg-[#0F172A] p-5">
                    <p className="text-xs text-[#94A3B8]">True Negative (TN)</p>
                    <p className="mt-1 text-2xl font-bold text-[#22D3EE]">{data.confusion_matrix.tn}</p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
