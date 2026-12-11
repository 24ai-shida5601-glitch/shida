import { prisma } from "@/lib/prisma";

export interface MedicalSource {
  id: string;
  topic: string;
  keywords: string[];
  summary: string;
  symptoms?: string;
  causes?: string;
  precautions?: string;
  whenToSeeDoctor: string;
  emergencySigns: string;
  sourceName: string;
  sourceUrl: string;
  updatedYear: string;
}

const MEDICAL_KNOWLEDGE_BASE: MedicalSource[] = [
  {
    id: "diabetes",
    topic: "Diabetes Mellitus",
    keywords: ["diabetes", "blood sugar", "glucose", "insulin", "hba1c", "polyuria", "thirst"],
    summary:
      "Diabetes is a chronic metabolic disease characterized by elevated blood glucose levels due to insufficient insulin production (Type 1) or ineffective insulin use (Type 2).",
    symptoms: "Increased thirst, frequent urination, unexplained weight loss, fatigue, blurred vision, slow-healing sores.",
    causes: "Autoimmune beta-cell destruction (Type 1) or insulin resistance combined with genetic and lifestyle factors (Type 2).",
    precautions: "Regular blood glucose monitoring, balanced low-glycemic diet, physical activity, foot care, and adhering to prescribed therapy.",
    whenToSeeDoctor: "Consult General Medicine or Endocrinology for fasting blood glucose / HbA1c testing or persistent symptoms.",
    emergencySigns: "Confusion, fruity-smelling breath, rapid breathing, severe dehydration, or loss of consciousness.",
    sourceName: "World Health Organization (WHO)",
    sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/diabetes",
    updatedYear: "2024",
  },
  {
    id: "hypertension",
    topic: "Hypertension (High Blood Pressure)",
    keywords: ["hypertension", "high blood pressure", "bp", "systolic", "diastolic"],
    summary:
      "Hypertension occurs when the force of blood against artery walls is consistently elevated (typically ≥140/90 mmHg).",
    symptoms: "Often asymptomatic ('silent killer'); severe elevations may cause headache, dizziness, blurred vision, or nosebleeds.",
    causes: "Primary hypertension develops gradually; secondary causes include kidney, thyroid, or vascular disorders.",
    precautions: "Reduce sodium intake, maintain healthy weight, exercise regularly, manage stress, avoid tobacco, and take prescribed medication.",
    whenToSeeDoctor: "Consult Cardiology or General Medicine for routine BP screening or persistently elevated readings.",
    emergencySigns: "Chest pain, shortness of breath, severe headache, numbness/weakness, or vision changes.",
    sourceName: "Centers for Disease Control and Prevention (CDC)",
    sourceUrl: "https://www.cdc.gov/high-blood-pressure/about/index.html",
    updatedYear: "2024",
  },
  {
    id: "dengue",
    topic: "Dengue Fever",
    keywords: ["dengue", "mosquito", "platelet", "ns1", "breakbone", "aedes"],
    summary:
      "Dengue is a mosquito-borne viral infection transmitted by Aedes mosquitoes, common in tropical and subtropical regions.",
    symptoms: "High fever, severe headache, pain behind the eyes, muscle and joint pains, nausea, vomiting, and skin rash.",
    causes: "Dengue virus (DENV 1–4) transmitted through bites of infected Aedes aegypti mosquitoes.",
    precautions: "Eliminate stagnant water, use mosquito repellents/nets, stay hydrated, and avoid NSAIDs (like aspirin/ibuprofen) without medical advice.",
    whenToSeeDoctor: "Consult General Medicine promptly for high fever lasting >2 days or suspected dengue for CBC & NS1 testing.",
    emergencySigns: "Severe abdominal pain, persistent vomiting, bleeding gums/nose, blood in vomit/stool, or extreme restlessness/lethargy.",
    sourceName: "World Health Organization (WHO)",
    sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue",
    updatedYear: "2024",
  },
  {
    id: "asthma",
    topic: "Asthma",
    keywords: ["asthma", "wheezing", "inhaler", "breathless", "bronchial", "airway"],
    summary:
      "Asthma is a chronic inflammatory airway condition causing episodic narrowing of the airways and extra mucus production.",
    symptoms: "Wheezing, shortness of breath, chest tightness, and coughing (often worse at night or with exercise/allergens).",
    causes: "Genetic predisposition combined with environmental triggers such as dust mites, pollen, smoke, cold air, or respiratory infections.",
    precautions: "Identify and avoid triggers, keep prescribed reliever/controller inhalers accessible, and follow an asthma action plan.",
    whenToSeeDoctor: "Consult Pulmonology or General Medicine for spirometry evaluation or worsening symptom frequency.",
    emergencySigns: "Severe difficulty breathing, inability to speak in full sentences, bluish lips/nails, or inhaler not relieving symptoms.",
    sourceName: "National Health Service (NHS)",
    sourceUrl: "https://www.nhs.uk/conditions/asthma/",
    updatedYear: "2024",
  },
  {
    id: "headache",
    topic: "Headache & Migraine",
    keywords: ["headache", "migraine", "head pain", "throbbing", "tension"],
    summary:
      "Headaches range from common tension headaches and sinus headaches to migraines, which cause throbbing pain often with nausea or light sensitivity.",
    symptoms: "Dull aching or throbbing head pain, neck stiffness, sensitivity to light/sound, or nausea.",
    causes: "Stress, dehydration, lack of sleep, eye strain, sinusitis, or neurological migraine triggers.",
    precautions: "Stay hydrated, maintain regular sleep, manage screen time, and rest in a quiet, dark room during migraines.",
    whenToSeeDoctor: "Consult General Medicine or Neurology if headaches are frequent, worsening, or interfere with daily life.",
    emergencySigns: "Sudden 'thunderclap' severe headache, fever with stiff neck, confusion, vision loss, or weakness on one side.",
    sourceName: "MedlinePlus (NIH)",
    sourceUrl: "https://medlineplus.gov/headache.html",
    updatedYear: "2024",
  },
  {
    id: "fever",
    topic: "Fever & Viral Infections",
    keywords: ["fever", "temperature", "chills", "viral", "body pain", "cough", "cold"],
    summary:
      "Fever is a temporary rise in body temperature (typically ≥100.4°F / 38°C), usually indicating the body is fighting an infection.",
    symptoms: "Elevated temperature, chills, sweating, body aches, fatigue, and sometimes cough or sore throat.",
    causes: "Viral or bacterial infections (respiratory, urinary, gastrointestinal), or inflammatory conditions.",
    precautions: "Rest, drink plenty of fluids, wear light clothing, and monitor temperature.",
    whenToSeeDoctor: "Consult General Medicine if fever lasts more than 3 days, exceeds 103°F (39.4°C), or occurs in infants/elderly.",
    emergencySigns: "Difficulty breathing, chest pain, confusion, stiff neck, seizures, or persistent vomiting.",
    sourceName: "MedlinePlus (NIH)",
    sourceUrl: "https://medlineplus.gov/fever.html",
    updatedYear: "2024",
  },
];

export function retrieveMedicalKnowledge(query: string): MedicalSource[] {
  const q = query.toLowerCase();
  const scored = MEDICAL_KNOWLEDGE_BASE.map((item) => {
    let score = 0;
    if (q.includes(item.topic.toLowerCase())) score += 5;
    for (const kw of item.keywords) {
      if (q.includes(kw)) score += 2;
    }
    return { item, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 2).map((x) => x.item);
}

export async function getLiveHospitalContext() {
  try {
    const todayDay = new Date().getDay();
    const [departments, doctors, hospital] = await Promise.all([
      prisma.department.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
      prisma.doctor.findMany({
        include: {
          user: true,
          department: true,
          availabilities: { where: { dayOfWeek: todayDay } },
        },
      }),
      prisma.hospital.findFirst(),
    ]);

    return {
      hospitalName: hospital?.name || "SmartCare Multispecialty Hospital",
      departments: departments.map((d) => `${d.name} (${d.floor}, ${d.wing})`),
      doctors: doctors.map((d) => ({
        name: d.user.name,
        department: d.department.name,
        specialty: d.specialty,
        fee: d.consultationFee,
        room: d.roomNumber,
        availableToday: d.isAvailable && (d.availabilities[0]?.isAvailable ?? false),
      })),
    };
  } catch {
    return null;
  }
}
