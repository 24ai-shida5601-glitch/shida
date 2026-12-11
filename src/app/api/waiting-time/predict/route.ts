import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import fs from "fs";
import path from "path";

const predictSchema = z.object({
  department: z.string().min(1),
  queue_position: z.number().int().min(1),
  patients_ahead: z.number().int().min(0),
  average_consultation_duration: z.number().min(5).max(120),
  appointment_hour: z.number().int().min(0).max(23).optional(),
  doctor_availability: z.enum(["available", "delayed", "unavailable"]).default("available"),
  department_workload: z.number().min(0).default(10),
  previous_consultation_delay: z.number().min(0).default(0),
  emergency_priority: z.number().int().min(0).max(1).default(0),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = predictSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid prediction input." },
        { status: 400 }
      );
    }

    const modelPath = path.join(process.cwd(), "models", "waiting_time_model.json");
    if (!fs.existsSync(modelPath)) {
      return NextResponse.json({ error: "Trained waiting time model not found." }, { status: 503 });
    }

    const model = JSON.parse(fs.readFileSync(modelPath, "utf-8"));
    const w = model.weights;
    const d = parsed.data;

    let pred =
      w.intercept +
      w.patients_ahead * d.patients_ahead +
      w.average_consultation_duration * d.average_consultation_duration +
      w.department_workload * d.department_workload +
      w.previous_consultation_delay * d.previous_consultation_delay +
      w.emergency_priority * d.emergency_priority;

    if (d.doctor_availability === "delayed") pred += 15;
    if (d.doctor_availability === "unavailable") pred += 30;

    const predictedWaitingTime = Math.max(0, Math.round(pred));

    return NextResponse.json({
      predicted_waiting_time: predictedWaitingTime,
      unit: "minutes",
      model_version: model.model_version,
      prediction_type: "experimental",
      trained_at: model.trained_at,
    });
  } catch (err) {
    console.error("Prediction error:", err);
    return NextResponse.json({ error: "Failed to run waiting time prediction." }, { status: 500 });
  }
}
