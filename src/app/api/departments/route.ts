import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEMO_DEPARTMENTS } from "@/lib/demo-store";

export async function GET() {
  try {
    const departments = await prisma.department.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ departments, mode: "database" });
  } catch {
    return NextResponse.json({ departments: DEMO_DEPARTMENTS, mode: "demo" });
  }
}
