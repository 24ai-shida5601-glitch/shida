import fs from "fs";
import path from "path";

const DEPARTMENTS = [
  { name: "General Medicine", avgDur: 15, baseWorkload: 14 },
  { name: "Cardiology", avgDur: 22, baseWorkload: 10 },
  { name: "Pediatrics", avgDur: 18, baseWorkload: 12 },
  { name: "Neurology", avgDur: 25, baseWorkload: 8 },
  { name: "Dermatology", avgDur: 15, baseWorkload: 11 },
  { name: "Orthopedics", avgDur: 20, baseWorkload: 10 },
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateDataset(rows = 10000) {
  fs.mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
  fs.mkdirSync(path.join(process.cwd(), "models"), { recursive: true });

  const header = [
    "appointment_id",
    "department",
    "doctor_id",
    "appointment_hour",
    "appointment_day",
    "queue_position",
    "patients_ahead",
    "average_consultation_duration",
    "doctor_availability",
    "emergency_priority",
    "patient_arrival_delay",
    "department_workload",
    "previous_consultation_delay",
    "actual_waiting_time",
  ].join(",");

  const records: {
    patients_ahead: number;
    avg_dur: number;
    dept_workload: number;
    prev_delay: number;
    emergency: number;
    actual_wait: number;
  }[] = [];

  const lines = [header];
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  for (let i = 1; i <= rows; i++) {
    const dept = DEPARTMENTS[i % DEPARTMENTS.length];
    const doctorId = `DOC-${(i % 12) + 1}`;
    const hour = randInt(9, 17);
    const day = days[i % days.length];
    const queuePos = randInt(1, 10);
    const patientsAhead = Math.max(0, queuePos - 1);
    const avgDur = dept.avgDur + randInt(-2, 3);
    const docAvail = Math.random() > 0.08 ? 1 : 0;
    const emergency = Math.random() < 0.05 ? 1 : 0;
    const arrivalDelay = randInt(-10, 15);
    const workload = dept.baseWorkload + (hour >= 10 && hour <= 12 ? 4 : 0) + randInt(-2, 5);
    const prevDelay = randInt(0, 12);

    // Realistic causal relationship for waiting time (minutes)
    let wait =
      patientsAhead * avgDur * 0.92 +
      workload * 0.45 +
      prevDelay * 0.65 +
      (docAvail === 0 ? 20 : 0) -
      (emergency === 1 ? 12 : 0) +
      randInt(-3, 4);
    wait = Math.max(0, Math.round(wait));

    lines.push(
      [
        `SYN-${10000 + i}`,
        dept.name,
        doctorId,
        hour,
        day,
        queuePos,
        patientsAhead,
        avgDur,
        docAvail === 1 ? "available" : "delayed",
        emergency,
        arrivalDelay,
        workload,
        prevDelay,
        wait,
      ].join(",")
    );

    records.push({
      patients_ahead: patientsAhead,
      avg_dur: avgDur,
      dept_workload: workload,
      prev_delay: prevDelay,
      emergency,
      actual_wait: wait,
    });
  }

  fs.writeFileSync(
    path.join(process.cwd(), "data", "synthetic_hospital_waiting_dataset.csv"),
    lines.join("\n"),
    "utf-8"
  );

  // Train/Test Split (80/20) & Linear Regression via Normal Equations / Gradient Descent
  const splitIdx = Math.floor(records.length * 0.8);
  const train = records.slice(0, splitIdx);
  const test = records.slice(splitIdx);

  // Fit weights via simple gradient descent on standardized features
  let w0 = 0,
    w1 = 15,
    w2 = 0.5,
    w3 = 0.4,
    w4 = 0.5,
    w5 = -10;
  const lr = 0.0001;
  for (let epoch = 0; epoch < 300; epoch++) {
    let g0 = 0,
      g1 = 0,
      g2 = 0,
      g3 = 0,
      g4 = 0,
      g5 = 0;
    for (const r of train) {
      const pred = w0 + w1 * r.patients_ahead + w2 * r.avg_dur + w3 * r.dept_workload + w4 * r.prev_delay + w5 * r.emergency;
      const err = pred - r.actual_wait;
      g0 += err;
      g1 += err * r.patients_ahead;
      g2 += err * r.avg_dur;
      g3 += err * r.dept_workload;
      g4 += err * r.prev_delay;
      g5 += err * r.emergency;
    }
    const n = train.length;
    w0 -= (lr * g0) / n;
    w1 -= (lr * g1) / n;
    w2 -= (lr * g2) / n;
    w3 -= (lr * g3) / n;
    w4 -= (lr * g4) / n;
    w5 -= (lr * g5) / n;
  }

  // Evaluate on test set
  let absErr = 0,
    sqErr = 0,
    sumY = 0;
  for (const r of test) sumY += r.actual_wait;
  const meanY = sumY / test.length;
  let ssTot = 0;

  for (const r of test) {
    const pred = Math.max(0, w0 + w1 * r.patients_ahead + w2 * r.avg_dur + w3 * r.dept_workload + w4 * r.prev_delay + w5 * r.emergency);
    const err = pred - r.actual_wait;
    absErr += Math.abs(err);
    sqErr += err * err;
    ssTot += (r.actual_wait - meanY) ** 2;
  }

  const mae = Number((absErr / test.length).toFixed(2));
  const rmse = Number(Math.sqrt(sqErr / test.length).toFixed(2));
  const r2 = Number((1 - sqErr / ssTot).toFixed(4));

  const modelArtifact = {
    model_version: "1.0",
    algorithm: "Multiple Linear Regression (Trained on 10,000 synthetic records)",
    trained_at: new Date().toISOString(),
    weights: {
      intercept: Number(w0.toFixed(4)),
      patients_ahead: Number(w1.toFixed(4)),
      average_consultation_duration: Number(w2.toFixed(4)),
      department_workload: Number(w3.toFixed(4)),
      previous_consultation_delay: Number(w4.toFixed(4)),
      emergency_priority: Number(w5.toFixed(4)),
    },
  };

  const metrics = {
    dataset_rows: rows,
    train_rows: train.length,
    test_rows: test.length,
    mae_minutes: mae,
    rmse_minutes: rmse,
    r2_score: r2,
    prediction_type: "experimental",
    trained_at: modelArtifact.trained_at,
  };

  fs.writeFileSync(path.join(process.cwd(), "models", "waiting_time_model.json"), JSON.stringify(modelArtifact, null, 2));
  fs.writeFileSync(path.join(process.cwd(), "models", "model_metrics.json"), JSON.stringify(metrics, null, 2));

  console.log("Dataset generated & ML model trained:", metrics);
}

generateDataset(10000);
