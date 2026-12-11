import { prisma } from "@/lib/prisma";
import { AppointmentType } from "@prisma/client";
import { generateAppointmentCode } from "@/lib/utils";

export interface TimeSlotOption {
  time: string;
  available: boolean;
  reason?: string;
}

const TYPE_FEE_MULTIPLIER: Record<AppointmentType, number> = {
  GENERAL: 1.0,
  FOLLOW_UP: 0.7,
  SPECIALIST: 1.25,
  EMERGENCY: 1.5,
};

export function calculateConsultationFee(baseFee: number, type: AppointmentType): number {
  const mult = TYPE_FEE_MULTIPLIER[type] ?? 1.0;
  return Math.round(baseFee * mult);
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export async function getDynamicSlotsForDoctor(
  doctorId: string,
  dateStr: string
): Promise<{
  slots: TimeSlotOption[];
  isWorkingDay: boolean;
  isHoliday: boolean;
  holidayName?: string;
  doctorActive: boolean;
  nextAvailableDate?: string;
}> {
  const dateObj = new Date(`${dateStr}T00:00:00.000Z`);
  const dayOfWeek = dateObj.getUTCDay(); // 0=Sun .. 6=Sat

  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: {
      availabilities: { where: { dayOfWeek } },
      breaks: { where: { dayOfWeek } },
    },
  });

  if (!doctor || !doctor.isAvailable) {
    return { slots: [], isWorkingDay: false, isHoliday: false, doctorActive: false };
  }

  const holiday = await prisma.hospitalHoliday.findUnique({
    where: { date: dateObj },
  });
  if (holiday) {
    return {
      slots: [],
      isWorkingDay: false,
      isHoliday: true,
      holidayName: holiday.name,
      doctorActive: true,
    };
  }

  const availability = doctor.availabilities[0];
  if (!availability || !availability.isAvailable) {
    let nextAvailableDate: string | undefined;
    for (let offset = 1; offset <= 7; offset++) {
      const nextD = new Date(dateObj.getTime() + offset * 86400000);
      const nextDow = nextD.getUTCDay();
      const nextAvail = await prisma.doctorAvailability.findFirst({
        where: { doctorId, dayOfWeek: nextDow, isAvailable: true },
      });
      if (nextAvail) {
        nextAvailableDate = nextD.toISOString().split("T")[0];
        break;
      }
    }
    return {
      slots: [],
      isWorkingDay: false,
      isHoliday: false,
      doctorActive: true,
      nextAvailableDate,
    };
  }

  const startMin = toMinutes(availability.startTime);
  const endMin = toMinutes(availability.endTime);
  const step = doctor.consultationMins || 20;

  // Default lunch break 13:00-14:00 if no custom break is configured
  const breaks =
    doctor.breaks.length > 0
      ? doctor.breaks.map((b) => ({ start: toMinutes(b.startTime), end: toMinutes(b.endTime) }))
      : [{ start: toMinutes("13:00"), end: toMinutes("14:00") }];

  const existingApps = await prisma.appointment.findMany({
    where: {
      doctorId,
      appointmentDate: dateObj,
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
    },
    select: { timeSlot: true },
  });
  const bookedSet = new Set(existingApps.map((a) => a.timeSlot));

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const slots: TimeSlotOption[] = [];
  for (let m = startMin; m + step <= endMin; m += step) {
    const time = toHHMM(m);
    const inBreak = breaks.some((b) => m >= b.start && m < b.end);
    if (inBreak) continue;

    if (dateStr === todayStr && m <= currentMins + 15) {
      slots.push({ time, available: false, reason: "Past time" });
      continue;
    }

    if (bookedSet.has(time)) {
      slots.push({ time, available: false, reason: "Booked" });
      continue;
    }

    slots.push({ time, available: true });
  }

  return { slots, isWorkingDay: true, isHoliday: false, doctorActive: true };
}

export async function createAppointmentSafe(input: {
  userId: string;
  departmentId: string;
  doctorId: string;
  appointmentDate: string;
  timeSlot: string;
  type: AppointmentType;
  symptoms: string;
  familyMemberId?: string;
}) {
  const dateObj = new Date(`${input.appointmentDate}T00:00:00.000Z`);
  const todayStr = new Date().toISOString().split("T")[0];

  if (input.appointmentDate < todayStr) {
    throw new Error("PAST_DATE: Cannot book an appointment in the past.");
  }

  return prisma.$transaction(async (tx) => {
    const patient = await tx.patient.findUnique({
      where: { userId: input.userId },
      include: { user: true },
    });
    if (!patient) {
      throw new Error("PATIENT_NOT_FOUND: Patient profile not found.");
    }

    const doctor = await tx.doctor.findUnique({
      where: { id: input.doctorId },
      include: { user: true, department: true },
    });
    if (!doctor || !doctor.isAvailable) {
      throw new Error("DOCTOR_UNAVAILABLE: Selected doctor is not currently available.");
    }
    if (doctor.departmentId !== input.departmentId) {
      throw new Error("INVALID_DEPARTMENT: Doctor does not belong to the selected department.");
    }

    const conflict = await tx.appointment.findFirst({
      where: {
        doctorId: input.doctorId,
        appointmentDate: dateObj,
        timeSlot: input.timeSlot,
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
      },
    });

    if (conflict) {
      throw new Error("SLOT_TAKEN: Selected time slot is no longer available. Please choose another slot.");
    }

    const consultationFee = calculateConsultationFee(doctor.consultationFee, input.type);
    const appointmentCode = generateAppointmentCode();

    const created = await tx.appointment.create({
      data: {
        appointmentCode,
        patientId: patient.id,
        doctorId: doctor.id,
        departmentId: doctor.departmentId,
        familyMemberId: input.familyMemberId || null,
        appointmentDate: dateObj,
        timeSlot: input.timeSlot,
        durationMins: doctor.consultationMins,
        type: input.type,
        status: "CONFIRMED",
        symptoms: input.symptoms?.trim() ? input.symptoms.trim() : null,
        consultationFee,
        noShowRisk: "LOW",
        estimatedWaitMin: 15,
      },
      include: {
        doctor: { include: { user: true } },
        department: true,
        patient: { include: { user: true } },
        familyMember: true,
      },
    });

    return created;
  });
}
