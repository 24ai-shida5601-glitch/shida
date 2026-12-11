import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  try {
    const classPath = path.join(process.cwd(), "models", "classification_metrics.json");
    const regPath = path.join(process.cwd(), "models", "model_metrics.json");

    const classification = fs.existsSync(classPath)
      ? JSON.parse(fs.readFileSync(classPath, "utf-8"))
      : null;
    const regression = fs.existsSync(regPath)
      ? JSON.parse(fs.readFileSync(regPath, "utf-8"))
      : null;

    return NextResponse.json({ classification, regression });
  } catch (err) {
    console.error("ML metrics fetch error:", err);
    return NextResponse.json({ error: "Failed to load ML evaluation metrics." }, { status: 500 });
  }
}
