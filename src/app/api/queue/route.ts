import { NextRequest, NextResponse } from "next/server";
import { demoQueue } from "@/lib/demo-store";
import { getSession } from "@/lib/auth";

export async function GET() {
  return NextResponse.json({ queue: demoQueue });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "RECEPTIONIST" && session.role !== "ADMIN" && session.role !== "DOCTOR")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, stage, estimatedWait } = await req.json();
  const item = demoQueue.find((q) => q.id === id);
  if (!item) {
    return NextResponse.json({ error: "Queue entry not found" }, { status: 404 });
  }
  if (stage) item.stage = stage;
  if (typeof estimatedWait === "number") item.estimatedWait = estimatedWait;

  return NextResponse.json({ queueItem: item });
}
