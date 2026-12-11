import { UserRole } from "./auth";

export interface DemoUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string;
  language: string;
}

export const DEMO_USERS: Record<string, DemoUser> = {
  "patient@smartcare.health": {
    id: "demo-patient-1",
    email: "patient@smartcare.health",
    name: "Aarav Gowda",
    role: "PATIENT",
    phone: "+91 98450 77777",
    language: "en",
  },
  "doctor@smartcare.health": {
    id: "demo-doctor-1",
    email: "doctor@smartcare.health",
    name: "Dr. Arjun Menon",
    role: "DOCTOR",
    phone: "+91 98450 33333",
    language: "en",
  },
  "reception@smartcare.health": {
    id: "demo-reception-1",
    email: "reception@smartcare.health",
    name: "Kavya Rao",
    role: "RECEPTIONIST",
    phone: "+91 98450 22222",
    language: "en",
  },
  "admin@smartcare.health": {
    id: "demo-admin-1",
    email: "admin@smartcare.health",
    name: "Dr. Meera Nair",
    role: "ADMIN",
    phone: "+91 98450 11111",
    language: "en",
  },
};

export const DEMO_DEPARTMENTS = [
  { id: "dept-card", name: "Cardiology", code: "CARD", description: "Heart & vascular care, ECG, echocardiography, and preventive cardiology.", floor: "2nd Floor", wing: "East Wing", icon: "HeartPulse" },
  { id: "dept-genm", name: "General Medicine", code: "GENM", description: "Primary care, fever, infections, chronic disease management, and health checkups.", floor: "1st Floor", wing: "Main Wing", icon: "Stethoscope" },
  { id: "dept-pedi", name: "Pediatrics", code: "PEDI", description: "Comprehensive child & adolescent healthcare, vaccinations, and growth monitoring.", floor: "1st Floor", wing: "West Wing", icon: "Baby" },
  { id: "dept-orth", name: "Orthopedics", code: "ORTH", description: "Bone, joint, spine, and sports injury diagnosis and rehabilitation.", floor: "3rd Floor", wing: "East Wing", icon: "Bone" },
  { id: "dept-derm", name: "Dermatology", code: "DERM", description: "Skin, hair, and nail care, allergy testing, and dermatological procedures.", floor: "2nd Floor", wing: "West Wing", icon: "Sparkles" },
  { id: "dept-neur", name: "Neurology", code: "NEUR", description: "Brain, nerve, migraine, stroke, and neurological disorder management.", floor: "3rd Floor", wing: "Main Wing", icon: "Brain" },
];

export const DEMO_DOCTORS = [
  {
    id: "doc-1",
    userId: "demo-doctor-1",
    name: "Dr. Arjun Menon",
    email: "doctor@smartcare.health",
    departmentId: "dept-card",
    departmentName: "Cardiology",
    specialty: "Interventional Cardiologist",
    qualification: "MD, DM (Cardiology)",
    experienceYears: 14,
    consultationFee: 800,
    consultationMins: 20,
    roomNumber: "Room 204",
    isAvailable: true,
    bio: "Senior Cardiologist specializing in preventive cardiology, hypertension, and non-invasive cardiac diagnostics.",
    slots: ["09:00", "09:20", "09:40", "10:00", "10:40", "11:00", "14:00", "14:20", "15:00"],
  },
  {
    id: "doc-2",
    userId: "demo-doctor-2",
    name: "Dr. Priya Sharma",
    email: "priya.sharma@smartcare.health",
    departmentId: "dept-genm",
    departmentName: "General Medicine",
    specialty: "Consultant Physician",
    qualification: "MBBS, MD (General Medicine)",
    experienceYears: 10,
    consultationFee: 500,
    consultationMins: 20,
    roomNumber: "Room 102",
    isAvailable: true,
    bio: "Experienced general physician focused on acute care, diabetes, thyroid, and respiratory infections.",
    slots: ["09:00", "09:40", "10:20", "11:00", "11:40", "14:00", "14:40", "15:20"],
  },
  {
    id: "doc-3",
    userId: "demo-doctor-3",
    name: "Dr. Rohan Kulkarni",
    email: "rohan.kulkarni@smartcare.health",
    departmentId: "dept-pedi",
    departmentName: "Pediatrics",
    specialty: "Pediatrician",
    qualification: "MBBS, DCH, MD (Pediatrics)",
    experienceYears: 9,
    consultationFee: 600,
    consultationMins: 20,
    roomNumber: "Room 108",
    isAvailable: true,
    bio: "Dedicated pediatrician providing compassionate care for infants, children, and adolescents.",
    slots: ["09:20", "10:00", "10:40", "11:20", "14:20", "15:00", "15:40"],
  },
  {
    id: "doc-4",
    userId: "demo-doctor-4",
    name: "Dr. Ananya Iyer",
    email: "ananya.iyer@smartcare.health",
    departmentId: "dept-neur",
    departmentName: "Neurology",
    specialty: "Neurologist",
    qualification: "MD, DM (Neurology)",
    experienceYears: 12,
    consultationFee: 900,
    consultationMins: 20,
    roomNumber: "Room 305",
    isAvailable: true,
    bio: "Specialist in migraine, epilepsy, neuropathy, and stroke rehabilitation.",
    slots: ["10:00", "10:40", "11:20", "14:00", "15:00", "16:00"],
  },
];

export interface DemoAppointment {
  id: string;
  appointmentCode: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  departmentId: string;
  departmentName: string;
  appointmentDate: string;
  timeSlot: string;
  type: "GENERAL" | "FOLLOW_UP" | "EMERGENCY" | "SPECIALIST";
  status: "PENDING" | "CONFIRMED" | "CHECKED_IN" | "IN_CONSULTATION" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  symptoms: string;
  noShowRisk: "LOW" | "MEDIUM" | "HIGH";
  estimatedWaitMin: number;
  familyMemberName?: string;
}

const todayStr = new Date().toISOString().split("T")[0];
const tomorrowDate = new Date();
tomorrowDate.setDate(tomorrowDate.getDate() + 1);
const tomorrowStr = tomorrowDate.toISOString().split("T")[0];
const lastWeekDate = new Date();
lastWeekDate.setDate(lastWeekDate.getDate() - 7);
const lastWeekStr = lastWeekDate.toISOString().split("T")[0];

// Mutable in-memory store for demo mode when PostgreSQL is offline
export const demoAppointments: DemoAppointment[] = [
  {
    id: "app-1",
    appointmentCode: "SC-2026-1001",
    patientId: "demo-patient-1",
    patientName: "Aarav Gowda",
    doctorId: "doc-1",
    doctorName: "Dr. Arjun Menon",
    departmentId: "dept-card",
    departmentName: "Cardiology",
    appointmentDate: tomorrowStr,
    timeSlot: "10:00",
    type: "FOLLOW_UP",
    status: "CONFIRMED",
    symptoms: "Routine blood pressure check and ECG review",
    noShowRisk: "LOW",
    estimatedWaitMin: 10,
  },
  {
    id: "app-2",
    appointmentCode: "SC-2026-1002",
    patientId: "demo-patient-1",
    patientName: "Aarav Gowda",
    doctorId: "doc-2",
    doctorName: "Dr. Priya Sharma",
    departmentId: "dept-genm",
    departmentName: "General Medicine",
    appointmentDate: todayStr,
    timeSlot: "11:20",
    type: "GENERAL",
    status: "CHECKED_IN",
    symptoms: "Mild fever and seasonal cough for 2 days",
    noShowRisk: "LOW",
    estimatedWaitMin: 15,
  },
  {
    id: "app-3",
    appointmentCode: "SC-2026-0988",
    patientId: "demo-patient-1",
    patientName: "Aarav Gowda",
    doctorId: "doc-1",
    doctorName: "Dr. Arjun Menon",
    departmentId: "dept-card",
    departmentName: "Cardiology",
    appointmentDate: lastWeekStr,
    timeSlot: "09:40",
    type: "SPECIALIST",
    status: "COMPLETED",
    symptoms: "Occasional palpitations and fatigue",
    noShowRisk: "LOW",
    estimatedWaitMin: 0,
  },
];

export const demoFamilyMembers = [
  {
    id: "fam-1",
    patientId: "demo-patient-1",
    name: "Lakshmi Gowda",
    relationship: "Mother",
    gender: "Female",
    bloodGroup: "A+",
    allergies: "None",
    consentGiven: true,
  },
];

export const demoReminders = [
  {
    id: "rem-1",
    patientId: "demo-patient-1",
    medication: "Amlodipine 5mg",
    dosage: "1 tablet",
    timing: "08:30 AM",
    startDate: lastWeekStr,
    endDate: tomorrowStr,
    isCompleted: false,
  },
  {
    id: "rem-2",
    patientId: "demo-patient-1",
    medication: "Vitamin D3 60000 IU",
    dosage: "1 capsule",
    timing: "Sunday 09:00 AM",
    startDate: lastWeekStr,
    endDate: tomorrowStr,
    isCompleted: true,
  },
];

export const demoQueue = [
  {
    id: "q-1",
    appointmentId: "app-2",
    appointmentCode: "SC-2026-1002",
    patientName: "Aarav Gowda",
    doctorName: "Dr. Priya Sharma",
    roomNumber: "Room 102",
    tokenNumber: 104,
    stage: "WAITING_AREA",
    estimatedWait: 15,
  },
];
