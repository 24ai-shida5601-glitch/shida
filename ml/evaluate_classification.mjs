import fs from "fs";
import path from "path";

const csvPath = path.join(process.cwd(), "data", "synthetic_hospital_waiting_dataset.csv");
const lines = fs.readFileSync(csvPath, "utf-8").trim().split("\n").slice(1);

const records = lines.map((line) => {
  const cols = line.split(",");
  const patientsAhead = Number(cols[6]);
  const avgDur = Number(cols[7]);
  const docAvail = cols[8] === "available" ? 1 : 0;
  const emergency = Number(cols[9]);
  const workload = Number(cols[11]);
  const prevDelay = Number(cols[12]);
  const actualWait = Number(cols[13]);
  return {
    x: [patientsAhead / 10, avgDur / 30, docAvail, emergency, workload / 25, prevDelay / 15],
    y: actualWait >= 45 ? 1 : 0, // Binary classification: Long Wait (>= 45 mins)
  };
});

const split = Math.floor(records.length * 0.8);
const train = records.slice(0, split);
const test = records.slice(split);

// Train Logistic Regression via Gradient Descent
let b = 0;
const w = [0, 0, 0, 0, 0, 0];
const lr = 0.5;

function sigmoid(z) {
  return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, z))));
}

for (let epoch = 0; epoch < 400; epoch++) {
  let gb = 0;
  const gw = [0, 0, 0, 0, 0, 0];
  for (const r of train) {
    let z = b;
    for (let j = 0; j < w.length; j++) z += w[j] * r.x[j];
    const p = sigmoid(z);
    const err = p - r.y;
    gb += err;
    for (let j = 0; j < w.length; j++) gw[j] += err * r.x[j];
  }
  b -= (lr * gb) / train.length;
  for (let j = 0; j < w.length; j++) w[j] -= (lr * gw[j]) / train.length;
}

// Evaluate on held-out test set
const probs = test.map((r) => {
  let z = b;
  for (let j = 0; j < w.length; j++) z += w[j] * r.x[j];
  return { prob: sigmoid(z), y: r.y };
});

let tp = 0, fp = 0, tn = 0, fn = 0;
for (const p of probs) {
  const pred = p.prob >= 0.5 ? 1 : 0;
  if (pred === 1 && p.y === 1) tp++;
  else if (pred === 1 && p.y === 0) fp++;
  else if (pred === 0 && p.y === 0) tn++;
  else fn++;
}

const accuracy = Number((((tp + tn) / test.length) * 100).toFixed(2));
const precision = tp + fp > 0 ? Number((tp / (tp + fp)).toFixed(4)) : 0;
const recall = tp + fn > 0 ? Number((tp / (tp + fn)).toFixed(4)) : 0;
const specificity = tn + fp > 0 ? Number((tn / (tn + fp)).toFixed(4)) : 0;
const f1 = precision + recall > 0 ? Number(((2 * precision * recall) / (precision + recall)).toFixed(4)) : 0;

// Compute ROC Curve points across thresholds 0.0 -> 1.0
const rocPoints = [];
for (let t = 1.0; t >= 0.0; t -= 0.05) {
  let ctp = 0, cfp = 0, ctn = 0, cfn = 0;
  for (const p of probs) {
    const pred = p.prob >= t ? 1 : 0;
    if (pred === 1 && p.y === 1) ctp++;
    else if (pred === 1 && p.y === 0) cfp++;
    else if (pred === 0 && p.y === 0) ctn++;
    else cfn++;
  }
  const tpr = ctp + cfn > 0 ? Number((ctp / (ctp + cfn)).toFixed(4)) : 0;
  const fpr = cfp + ctn > 0 ? Number((cfp / (cfp + ctn)).toFixed(4)) : 0;
  rocPoints.push({ threshold: Number(t.toFixed(2)), fpr, tpr, random: fpr });
}

// Trapezoidal AUC
let auc = 0;
for (let i = 1; i < rocPoints.length; i++) {
  const dx = rocPoints[i].fpr - rocPoints[i - 1].fpr;
  const avgY = (rocPoints[i].tpr + rocPoints[i - 1].tpr) / 2;
  auc += dx * avgY;
}
auc = Number(Math.abs(auc).toFixed(4));

const output = {
  task: "Binary Classification: Long Wait (>= 45 mins) vs Standard Wait",
  train_size: train.length,
  test_size: test.length,
  accuracy_percent: accuracy,
  precision,
  recall_sensitivity: recall,
  specificity,
  f1_score: f1,
  roc_auc: auc,
  confusion_matrix: { tp, fp, tn, fn },
  roc_curve: rocPoints,
  evaluated_at: new Date().toISOString(),
};

fs.writeFileSync(path.join(process.cwd(), "models", "classification_metrics.json"), JSON.stringify(output, null, 2));
console.log("Classification Evaluation:", {
  test_size: output.test_size,
  accuracy_percent: output.accuracy_percent,
  f1_score: output.f1_score,
  roc_auc: output.roc_auc,
  confusion_matrix: output.confusion_matrix,
});
