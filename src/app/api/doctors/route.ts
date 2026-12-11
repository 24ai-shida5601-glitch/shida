import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEMO_DEPARTMENTS, DEMO_DOCTORS } from "@/lib/demo-store";

export async function GET() {
  try {
    const doctors = await prisma.doctor.findMany({
      include: { user: true, department: true, availabilities: true },
    });
    const departments = await prisma.department.findMany();

    const formattedDoctors = doctors.map((d) => ({
      id: d.id,
      userId: d.userId,
      name: d.user.name,
      email: d.user.email,
      departmentId: d.departmentId,
      departmentName: d.department.name,
      specialty: d.specialty,
      qualification: d.qualification,
      experienceYears: d.experienceYears,
      consultationFee: d.consultationFee,
      consultationMins: d.consultationMins,
      roomNumber: d.roomNumber,
      isAvailable: d.isAvailable,
      bio: d.bio || "",
      slots: ["09:00", "09:20", "09:40", "10:00", "10:40", "11:00", "14:00", "14:20", "15:00"],
    }));

    return NextResponse.json({ doctors: formattedDoctors, departments, mode: "database" });
  } catch {
    return NextResponse.json({ doctors: DEMO_DOCTORS, departments: DEMO_DEPARTMENTS, mode: "demo" });
  }
}
