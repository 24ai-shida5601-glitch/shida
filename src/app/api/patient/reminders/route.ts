import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const createSchema = z.object({
  medication: z.string().trim().min(2, "Medication name is required.").max(120),
  category: z.string().default("General"),
  dosage: z.string().trim().min(1, "Dosage is required.").max(80),
  unitsPerDose: z.number().int().min(1).max(20).default(1),
  frequency: z.string().default("Once daily"),
  timing: z.string().trim().min(1, "Reminder time is required.").max(80),
  foodInstruction: z.string().default("After Food"),
  totalQuantity: z.number().int().min(1).max(500).default(30),
  lowStockThreshold: z.number().int().min(1).max(50).default(5),
  prescribingDoctor: z.string().max(100).optional(),
  instructions: z.string().max(300).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    if (!patient) {
      return NextResponse.json({
        reminders: [],
        stats: { total: 0, takenCount: 0, upcomingCount: 0, adherencePercent: 0, lowStockCount: 0 },
      });
    }

    const reminders = await prisma.medicationReminder.findMany({
      where: { patientId: patient.id },
      orderBy: [{ isCompleted: "asc" }, { createdAt: "desc" }],
    });

    const total = reminders.length;
    const takenCount = reminders.filter((r) => r.isCompleted).length;
    const upcomingCount = total - takenCount;
    const adherencePercent = total > 0 ? Math.round((takenCount / total) * 100) : 0;
    const lowStockCount = reminders.filter((r) => r.remainingStock <= r.lowStockThreshold).length;

    return NextResponse.json({
      reminders: reminders.map((r) => ({
        id: r.id,
        medication: r.medication,
        category: r.category,
        dosage: r.dosage,
        unitsPerDose: r.unitsPerDose,
        frequency: r.frequency,
        timing: r.timing,
        foodInstruction: r.foodInstruction,
        totalQuantity: r.totalQuantity,
        remainingStock: r.remainingStock,
        lowStockThreshold: r.lowStockThreshold,
        prescribingDoctor: r.prescribingDoctor || "",
        instructions: r.instructions || "",
        startDate: r.startDate.toISOString().split("T")[0],
        endDate: r.endDate.toISOString().split("T")[0],
        isCompleted: r.isCompleted,
        takenAt: r.takenAt ? r.takenAt.toISOString() : null,
      })),
      stats: { total, takenCount, upcomingCount, adherencePercent, lowStockCount },
    });
  } catch (err) {
    console.error("Fetch reminders error:", err);
    return NextResponse.json({ error: "Failed to load reminders." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse({
      ...body,
      unitsPerDose: body.unitsPerDose ? Number(body.unitsPerDose) : 1,
      totalQuantity: body.totalQuantity ? Number(body.totalQuantity) : 30,
      lowStockThreshold: body.lowStockThreshold ? Number(body.lowStockThreshold) : 5,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input." }, { status: 400 });
    }

    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    if (!patient) return NextResponse.json({ error: "Patient profile not found." }, { status: 404 });

    const start = parsed.data.startDate ? new Date(parsed.data.startDate) : new Date();
    const end = parsed.data.endDate ? new Date(parsed.data.endDate) : new Date(Date.now() + 30 * 86400000);

    const created = await prisma.medicationReminder.create({
      data: {
        patientId: patient.id,
        medication: parsed.data.medication,
        dosage: parsed.data.dosage,
        timing: parsed.data.timing,
        startDate: start,
        endDate: end,
        isCompleted: false,
      },
    });

    await prisma.$executeRaw`
      UPDATE "MedicationReminder"
      SET "category" = ${parsed.data.category},
          "unitsPerDose" = ${parsed.data.unitsPerDose},
          "frequency" = ${parsed.data.frequency},
          "foodInstruction" = ${parsed.data.foodInstruction},
          "totalQuantity" = ${parsed.data.totalQuantity},
          "remainingStock" = ${parsed.data.totalQuantity},
          "lowStockThreshold" = ${parsed.data.lowStockThreshold},
          "prescribingDoctor" = ${parsed.data.prescribingDoctor || null},
          "instructions" = ${parsed.data.instructions || null}
      WHERE "id" = ${created.id}
    `;

    return NextResponse.json({
      reminder: {
        ...created,
        category: parsed.data.category,
        unitsPerDose: parsed.data.unitsPerDose,
        frequency: parsed.data.frequency,
        foodInstruction: parsed.data.foodInstruction,
        totalQuantity: parsed.data.totalQuantity,
        remainingStock: parsed.data.totalQuantity,
        lowStockThreshold: parsed.data.lowStockThreshold,
      },
    }, { status: 201 });
  } catch (err) {
    console.error("Create reminder error:", err);
    return NextResponse.json({ error: "Failed to create reminder." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { id, action, snoozeMins } = body;
    if (!id) return NextResponse.json({ error: "Reminder ID is required." }, { status: 400 });

    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    const existing = await prisma.medicationReminder.findUnique({ where: { id } });
    if (!existing || !patient || existing.patientId !== patient.id) {
      return NextResponse.json({ error: "Reminder not found." }, { status: 404 });
    }

    if (action === "TAKE") {
      if (existing.isCompleted) {
        return NextResponse.json({ reminder: existing });
      }
      const units = existing.unitsPerDose ?? 1;
      const currentStock = existing.remainingStock ?? 30;
      const newStock = Math.max(0, currentStock - units);
      const updated = await prisma.medicationReminder.update({
        where: { id },
        data: { isCompleted: true },
      });
      await prisma.$executeRaw`UPDATE "MedicationReminder" SET "remainingStock" = ${newStock}, "takenAt" = NOW() WHERE "id" = ${id}`;
      return NextResponse.json({
        reminder: { ...updated, remainingStock: newStock, takenAt: new Date().toISOString() },
      });
    }

    if (action === "REFILL") {
      const addQty = Math.max(1, Math.min(500, Number(body.refillAmount) || 30));
      const newStock = (existing.remainingStock ?? 0) + addQty;
      const newTotal = Math.max(existing.totalQuantity ?? 30, newStock);
      await prisma.$executeRaw`UPDATE "MedicationReminder" SET "remainingStock" = ${newStock}, "totalQuantity" = ${newTotal} WHERE "id" = ${id}`;
      return NextResponse.json({
        reminder: { ...existing, remainingStock: newStock, totalQuantity: newTotal },
      });
    }

    if (action === "MISSED" || action === "SKIPPED") {
      const tag = action === "MISSED" ? "(Missed)" : `(Skipped${body.reason ? `: ${body.reason}` : ""})`;
      const baseTiming = existing.timing.split(" (")[0];
      const updated = await prisma.medicationReminder.update({
        where: { id },
        data: {
          isCompleted: false,
          takenAt: null,
          timing: `${baseTiming} ${tag}`,
        },
      });
      return NextResponse.json({ reminder: updated });
    }

    if (action === "SNOOZE") {
      const mins = Number(snoozeMins) || 10;
      const updated = await prisma.medicationReminder.update({
        where: { id },
        data: {
          timing: `${existing.timing.split(" (Snoozed")[0]} (Snoozed +${mins}m)`,
        },
      });
      return NextResponse.json({ reminder: updated });
    }

    const updated = await prisma.medicationReminder.update({
      where: { id },
      data: { isCompleted: false, takenAt: null },
    });
    return NextResponse.json({ reminder: updated });
  } catch (err) {
    console.error("Update reminder error:", err);
    return NextResponse.json({ error: "Failed to update reminder." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Reminder ID is required." }, { status: 400 });

    const patient = await prisma.patient.findUnique({ where: { userId: session.id } });
    const existing = await prisma.medicationReminder.findUnique({ where: { id } });
    if (!existing || !patient || existing.patientId !== patient.id) {
      return NextResponse.json({ error: "Reminder not found." }, { status: 404 });
    }

    await prisma.medicationReminder.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete reminder error:", err);
    return NextResponse.json({ error: "Failed to delete reminder." }, { status: 500 });
  }
}
