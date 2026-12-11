import { PrismaClient, UserRole, AppointmentType, AppointmentStatus, UrgencyLevel, QueueStage } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding SmartCare database...");

  const passwordHash = await bcrypt.hash("SmartCare@2026", 10);

  // 1. Hospital
  const hospital = await prisma.hospital.upsert({
    where: { id: "smartcare-main" },
    update: {},
    create: {
      id: "smartcare-main",
      name: "SmartCare Multispecialty Hospital",
      address: "100 Health Avenue, Indiranagar",
      city: "Bengaluru",
      phone: "+91 80 4123 9000",
      email: "care@smartcare.health",
      gracePeriodMins: 15,
      defaultSlotMins: 20,
    },
  });

  // 2. Departments
  const deptData = [
    { name: "Cardiology", code: "CARD", description: "Heart & vascular care, ECG, echocardiography, and preventive cardiology.", floor: "2nd Floor", wing: "East Wing", icon: "HeartPulse" },
    { name: "General Medicine", code: "GENM", description: "Primary care, fever, infections, chronic disease management, and health checkups.", floor: "1st Floor", wing: "Main Wing", icon: "Stethoscope" },
    { name: "Pediatrics", code: "PEDI", description: "Comprehensive child & adolescent healthcare, vaccinations, and growth monitoring.", floor: "1st Floor", wing: "West Wing", icon: "Baby" },
    { name: "Orthopedics", code: "ORTH", description: "Bone, joint, spine, and sports injury diagnosis and rehabilitation.", floor: "3rd Floor", wing: "East Wing", icon: "Bone" },
    { name: "Dermatology", code: "DERM", description: "Skin, hair, and nail care, allergy testing, and dermatological procedures.", floor: "2nd Floor", wing: "West Wing", icon: "Sparkles" },
    { name: "Neurology", code: "NEUR", description: "Brain, nerve, migraine, stroke, and neurological disorder management.", floor: "3rd Floor", wing: "Main Wing", icon: "Brain" },
  ];

  const departments: Record<string, string> = {};
  for (const d of deptData) {
    const dept = await prisma.department.upsert({
      where: { code: d.code },
      update: {},
      create: d,
    });
    departments[d.code] = dept.id;

    await prisma.hospitalDepartment.upsert({
      where: { hospitalId_departmentId: { hospitalId: hospital.id, departmentId: dept.id } },
      update: {},
      create: { hospitalId: hospital.id, departmentId: dept.id, roomRange: `${d.floor} - ${d.wing}` },
    });
  }

  // 3. Admin
  await prisma.user.upsert({
    where: { email: "admin@smartcare.health" },
    update: {},
    create: {
      email: "admin@smartcare.health",
      passwordHash,
      name: "Dr. Meera Nair",
      phone: "+91 98450 11111",
      role: UserRole.ADMIN,
      administrator: { create: { title: "Chief Medical Administrator" } },
    },
  });

  // 4. Receptionist
  await prisma.user.upsert({
    where: { email: "reception@smartcare.health" },
    update: {},
    create: {
      email: "reception@smartcare.health",
      passwordHash,
      name: "Kavya Rao",
      phone: "+91 98450 22222",
      role: UserRole.RECEPTIONIST,
      receptionist: { create: { deskNumber: "Front Desk 1", shift: "Morning (8AM - 4PM)" } },
    },
  });

  // 5. Doctors
  const doctorsInput = [
    {
      email: "doctor@smartcare.health",
      name: "Dr. Arjun Menon",
      phone: "+91 98450 33333",
      deptCode: "CARD",
      specialty: "Interventional Cardiologist",
      qualification: "MD, DM (Cardiology)",
      experienceYears: 14,
      consultationFee: 800,
      roomNumber: "Room 204",
      bio: "Senior Cardiologist specializing in preventive cardiology, hypertension, and non-invasive cardiac diagnostics.",
    },
    {
      email: "priya.sharma@smartcare.health",
      name: "Dr. Priya Sharma",
      phone: "+91 98450 44444",
      deptCode: "GENM",
      specialty: "Consultant Physician",
      qualification: "MBBS, MD (General Medicine)",
      experienceYears: 10,
      consultationFee: 500,
      roomNumber: "Room 102",
      bio: "Experienced general physician focused on acute care, diabetes, thyroid, and respiratory infections.",
    },
    {
      email: "rohan.kulkarni@smartcare.health",
      name: "Dr. Rohan Kulkarni",
      phone: "+91 98450 55555",
      deptCode: "PEDI",
      specialty: "Pediatrician",
      qualification: "MBBS, DCH, MD (Pediatrics)",
      experienceYears: 9,
      consultationFee: 600,
      roomNumber: "Room 108",
      bio: "Dedicated pediatrician providing compassionate care for infants, children, and adolescents.",
    },
    {
      email: "ananya.iyer@smartcare.health",
      name: "Dr. Ananya Iyer",
      phone: "+91 98450 66666",
      deptCode: "NEUR",
      specialty: "Neurologist",
      qualification: "MD, DM (Neurology)",
      experienceYears: 12,
      consultationFee: 900,
      roomNumber: "Room 305",
      bio: "Specialist in migraine, epilepsy, neuropathy, and stroke rehabilitation.",
    },
  ];

  const doctorIds: Record<string, string> = {};
  for (const doc of doctorsInput) {
    const user = await prisma.user.upsert({
      where: { email: doc.email },
      update: {},
      create: {
        email: doc.email,
        passwordHash,
        name: doc.name,
        phone: doc.phone,
        role: UserRole.DOCTOR,
        doctor: {
          create: {
            departmentId: departments[doc.deptCode],
            specialty: doc.specialty,
            qualification: doc.qualification,
            experienceYears: doc.experienceYears,
            consultationFee: doc.consultationFee,
            consultationMins: 20,
            roomNumber: doc.roomNumber,
            bio: doc.bio,
            isAvailable: true,
          },
        },
      },
      include: { doctor: true },
    });

    if (user.doctor) {
      doctorIds[doc.email] = user.doctor.id;
      // Add Mon-Sat availability
      for (let day = 1; day <= 6; day++) {
        await prisma.doctorAvailability.upsert({
          where: { doctorId_dayOfWeek: { doctorId: user.doctor.id, dayOfWeek: day } },
          update: {},
          create: {
            doctorId: user.doctor.id,
            dayOfWeek: day,
            startTime: "09:00",
            endTime: "17:00",
            isAvailable: true,
          },
        });
      }
    }
  }

  // 6. Demo Patient
  const patientUser = await prisma.user.upsert({
    where: { email: "patient@smartcare.health" },
    update: {},
    create: {
      email: "patient@smartcare.health",
      passwordHash,
      name: "Aarav Gowda",
      phone: "+91 98450 77777",
      role: UserRole.PATIENT,
      patient: {
        create: {
          dateOfBirth: new Date("1992-05-14"),
          gender: "Male",
          bloodGroup: "O+",
          address: "42, 12th Main, Indiranagar, Bengaluru",
          emergencyContact: "+91 98450 88888",
          allergies: "Penicillin",
          chronicConditions: "Mild Hypertension",
        },
      },
    },
    include: { patient: true },
  });

  if (patientUser.patient) {
    const pid = patientUser.patient.id;
    const cardDocId = doctorIds["doctor@smartcare.health"];
    const genDocId = doctorIds["priya.sharma@smartcare.health"];

    // Family member
    await prisma.familyMember.create({
      data: {
        patientId: pid,
        name: "Lakshmi Gowda",
        relationship: "Mother",
        dateOfBirth: new Date("1965-08-20"),
        gender: "Female",
        bloodGroup: "A+",
        allergies: "None",
        consentGiven: true,
      },
    });

    // Upcoming Appointment
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const upcomingApp = await prisma.appointment.upsert({
      where: { appointmentCode: "SC-2026-1001" },
      update: {},
      create: {
        appointmentCode: "SC-2026-1001",
        patientId: pid,
        doctorId: cardDocId,
        departmentId: departments["CARD"],
        appointmentDate: tomorrow,
        timeSlot: "10:00",
        durationMins: 20,
        type: AppointmentType.FOLLOW_UP,
        status: AppointmentStatus.CONFIRMED,
        symptoms: "Routine blood pressure check and ECG review",
        aiSymptomSummary: "Patient reports stable BP readings at home; scheduled for routine cardiology follow-up.",
        noShowRisk: "LOW",
        estimatedWaitMin: 10,
      },
    });

    // Today's Checked-in Appointment for Queue demo
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayApp = await prisma.appointment.upsert({
      where: { appointmentCode: "SC-2026-1002" },
      update: {},
      create: {
        appointmentCode: "SC-2026-1002",
        patientId: pid,
        doctorId: genDocId,
        departmentId: departments["GENM"],
        appointmentDate: today,
        timeSlot: "11:20",
        durationMins: 20,
        type: AppointmentType.GENERAL,
        status: AppointmentStatus.CHECKED_IN,
        symptoms: "Mild fever and seasonal cough for 2 days",
        aiSymptomSummary: "Acute upper respiratory symptoms (2 days), low-grade fever. Routine priority.",
        noShowRisk: "LOW",
        estimatedWaitMin: 15,
        checkedInAt: new Date(),
      },
    });

    await prisma.patientQueue.upsert({
      where: { appointmentId: todayApp.id },
      update: {},
      create: {
        appointmentId: todayApp.id,
        patientId: pid,
        tokenNumber: 104,
        stage: QueueStage.WAITING_AREA,
        estimatedWait: 15,
      },
    });

    // Completed past appointment + Visit Summary + Billing
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);
    lastWeek.setHours(0, 0, 0, 0);

    const pastApp = await prisma.appointment.upsert({
      where: { appointmentCode: "SC-2026-0988" },
      update: {},
      create: {
        appointmentCode: "SC-2026-0988",
        patientId: pid,
        doctorId: cardDocId,
        departmentId: departments["CARD"],
        appointmentDate: lastWeek,
        timeSlot: "09:40",
        durationMins: 20,
        type: AppointmentType.SPECIALIST,
        status: AppointmentStatus.COMPLETED,
        symptoms: "Occasional palpitations and fatigue",
        noShowRisk: "LOW",
      },
    });

    await prisma.visitSummary.upsert({
      where: { appointmentId: pastApp.id },
      update: {},
      create: {
        appointmentId: pastApp.id,
        patientId: pid,
        doctorId: cardDocId,
        diagnosis: "Mild Essential Hypertension",
        treatmentPlan: "Continue low-sodium diet, daily 30-min walk, and prescribed antihypertensive.",
        instructions: "Monitor BP twice weekly. Avoid excessive caffeine.",
        followUpDate: tomorrow,
      },
    });

    await prisma.billingRecord.upsert({
      where: { appointmentId: pastApp.id },
      update: {},
      create: {
        appointmentId: pastApp.id,
        patientId: pid,
        consultationFee: 800,
        diagnosticFee: 450,
        labFee: 600,
        medicineFee: 320,
        otherFee: 100,
        totalAmount: 2270,
        status: "PAID",
      },
    });

    // Medical History, Prescriptions, Reminders, FollowUps
    await prisma.medicalHistory.create({
      data: {
        patientId: pid,
        condition: "Mild Essential Hypertension",
        diagnosedAt: lastWeek,
        notes: "Managed with lifestyle and low-dose medication.",
        status: "MANAGED",
      },
    });

    await prisma.prescription.create({
      data: {
        patientId: pid,
        doctorId: cardDocId,
        medication: "Amlodipine 5mg",
        dosage: "1 tablet",
        frequency: "Once daily after breakfast",
        durationDays: 30,
        instructions: "Take at the same time every morning.",
      },
    });

    await prisma.medicationReminder.create({
      data: {
        patientId: pid,
        medication: "Amlodipine 5mg",
        dosage: "1 tablet",
        timing: "08:30 AM",
        startDate: lastWeek,
        endDate: new Date(Date.now() + 23 * 86400000),
        isCompleted: false,
      },
    });

    await prisma.followUp.create({
      data: {
        patientId: pid,
        doctorId: cardDocId,
        scheduledDate: tomorrow,
        reason: "BP & ECG Review",
        status: "PENDING",
        notes: "Bring home BP log.",
      },
    });

    await prisma.symptomAssessment.create({
      data: {
        patientId: pid,
        symptoms: "Mild fever and seasonal cough",
        duration: "2 days",
        severity: "Mild",
        aiSummary: "Likely viral upper respiratory infection. Recommended General Medicine consultation.",
        suggestedDepartment: "General Medicine",
        urgency: UrgencyLevel.ROUTINE,
      },
    });

    await prisma.notification.create({
      data: {
        userId: patientUser.id,
        title: "Upcoming Appointment Tomorrow",
        message: `Reminder: You have a Cardiology follow-up with Dr. Arjun Menon tomorrow at 10:00 AM (ID: ${upcomingApp.appointmentCode}).`,
        type: "REMINDER",
      },
    });
  }

  console.log("SmartCare database seeded successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
