import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEPARTMENTS = [
  { name: "General Medicine", code: "GENM", description: "Primary care, fever, infections, and chronic disease management.", floor: "1st Floor", wing: "Main Wing" },
  { name: "Cardiology", code: "CARD", description: "Heart & vascular care, ECG, and preventive cardiology.", floor: "2nd Floor", wing: "East Wing" },
  { name: "Neurology", code: "NEUR", description: "Brain, nerve, migraine, and neurological disorder care.", floor: "3rd Floor", wing: "Main Wing" },
  { name: "Dermatology", code: "DERM", description: "Skin, hair, nail, and allergy care.", floor: "2nd Floor", wing: "West Wing" },
  { name: "Orthopedics", code: "ORTH", description: "Bone, joint, spine, and sports injury rehabilitation.", floor: "3rd Floor", wing: "East Wing" },
  { name: "Pediatrics", code: "PEDI", description: "Child & adolescent healthcare and vaccinations.", floor: "1st Floor", wing: "West Wing" },
  { name: "Gynecology", code: "GYNE", description: "Women's reproductive health and prenatal care.", floor: "2nd Floor", wing: "North Wing" },
  { name: "ENT", code: "ENT", description: "Ear, nose, and throat specialist care.", floor: "1st Floor", wing: "East Wing" },
  { name: "Ophthalmology", code: "OPHT", description: "Eye care, vision testing, and cataract evaluation.", floor: "2nd Floor", wing: "South Wing" },
  { name: "Endocrinology", code: "ENDO", description: "Diabetes, thyroid, and hormonal disorder management.", floor: "3rd Floor", wing: "West Wing" },
  { name: "Psychiatry", code: "PSYC", description: "Mental health, anxiety, depression, and sleep care.", floor: "4th Floor", wing: "Main Wing" },
  { name: "Gastroenterology", code: "GAST", description: "Digestive, liver, and gastrointestinal care.", floor: "3rd Floor", wing: "North Wing" },
  { name: "Pulmonology", code: "PULM", description: "Lung, asthma, and respiratory care.", floor: "2nd Floor", wing: "North Wing" },
  { name: "Dentistry", code: "DENT", description: "Dental checkups, oral surgery, and preventive dentistry.", floor: "1st Floor", wing: "South Wing" },
  { name: "Urology", code: "UROL", description: "Kidney, urinary tract, and urological care.", floor: "4th Floor", wing: "East Wing" },
];

const DOCTORS = [
  { email: "priya.sharma@smartcare.health", name: "Dr. Priya Sharma", dept: "General Medicine", specialty: "Consultant Physician", qual: "MBBS, MD (General Medicine)", exp: 10, fee: 500, room: "Room 102" },
  { email: "doctor@smartcare.health", name: "Dr. Arjun Menon", dept: "Cardiology", specialty: "Interventional Cardiologist", qual: "MD, DM (Cardiology)", exp: 14, fee: 800, room: "Room 204" },
  { email: "ananya.rao@smartcare.health", name: "Dr. Ananya Rao", dept: "Neurology", specialty: "Neurologist", qual: "MD, DM (Neurology)", exp: 12, fee: 900, room: "Room 305" },
  { email: "rahul.verma@smartcare.health", name: "Dr. Rahul Verma", dept: "Dermatology", specialty: "Dermatologist", qual: "MBBS, MD (Dermatology)", exp: 8, fee: 600, room: "Room 210" },
  { email: "meera.nair.ortho@smartcare.health", name: "Dr. Meera Nair", dept: "Orthopedics", specialty: "Orthopedic Surgeon", qual: "MBBS, MS (Ortho)", exp: 11, fee: 750, room: "Room 308" },
  { email: "kavya.reddy@smartcare.health", name: "Dr. Kavya Reddy", dept: "Pediatrics", specialty: "Pediatrician", qual: "MBBS, MD (Pediatrics)", exp: 9, fee: 600, room: "Room 108" },
  { email: "sneha.iyer@smartcare.health", name: "Dr. Sneha Iyer", dept: "Gynecology", specialty: "Gynecologist & Obstetrician", qual: "MBBS, MS (OBG)", exp: 13, fee: 700, room: "Room 215" },
  { email: "vikram.patel@smartcare.health", name: "Dr. Vikram Patel", dept: "ENT", specialty: "ENT Specialist", qual: "MBBS, MS (ENT)", exp: 10, fee: 550, room: "Room 112" },
  { email: "neha.kapoor@smartcare.health", name: "Dr. Neha Kapoor", dept: "Ophthalmology", specialty: "Ophthalmologist", qual: "MBBS, MS (Ophthalmology)", exp: 9, fee: 600, room: "Room 220" },
  { email: "sanjay.kumar@smartcare.health", name: "Dr. Sanjay Kumar", dept: "Endocrinology", specialty: "Endocrinologist", qual: "MD, DM (Endocrinology)", exp: 12, fee: 850, room: "Room 312" },
  { email: "rohan.das@smartcare.health", name: "Dr. Rohan Das", dept: "Psychiatry", specialty: "Psychiatrist", qual: "MBBS, MD (Psychiatry)", exp: 8, fee: 700, room: "Room 402" },
  { email: "aditi.shah@smartcare.health", name: "Dr. Aditi Shah", dept: "Gastroenterology", specialty: "Gastroenterologist", qual: "MD, DM (Gastro)", exp: 11, fee: 800, room: "Room 318" },
  { email: "kiran.joshi@smartcare.health", name: "Dr. Kiran Joshi", dept: "Pulmonology", specialty: "Pulmonologist", qual: "MBBS, MD (Pulmonary)", exp: 10, fee: 700, room: "Room 224" },
  { email: "nisha.thomas@smartcare.health", name: "Dr. Nisha Thomas", dept: "Dentistry", specialty: "Dental Surgeon", qual: "BDS, MDS", exp: 7, fee: 450, room: "Room 118" },
  { email: "aman.gupta@smartcare.health", name: "Dr. Aman Gupta", dept: "Urology", specialty: "Urologist", qual: "MS, MCh (Urology)", exp: 12, fee: 850, room: "Room 408" },
];

async function main() {
  const passwordHash = await bcrypt.hash("SmartCare@2026", 10);
  const deptMap = {};

  for (const d of DEPARTMENTS) {
    const dept = await prisma.department.upsert({
      where: { code: d.code },
      update: { name: d.name, isActive: true },
      create: { ...d, isActive: true },
    });
    deptMap[d.name] = dept.id;
  }

  for (const doc of DOCTORS) {
    const user = await prisma.user.upsert({
      where: { email: doc.email },
      update: { name: doc.name },
      create: {
        email: doc.email,
        passwordHash,
        name: doc.name,
        role: "DOCTOR",
        doctor: {
          create: {
            departmentId: deptMap[doc.dept],
            specialty: doc.specialty,
            qualification: doc.qual,
            experienceYears: doc.exp,
            consultationFee: doc.fee,
            consultationMins: 20,
            roomNumber: doc.room,
            isAvailable: true,
          },
        },
      },
      include: { doctor: true },
    });

    if (user.doctor) {
      for (let day = 1; day <= 6; day++) {
        await prisma.doctorAvailability.upsert({
          where: { doctorId_dayOfWeek: { doctorId: user.doctor.id, dayOfWeek: day } },
          update: { isAvailable: true },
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

  console.log("Seeded 15 departments & 15 doctors successfully!");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
