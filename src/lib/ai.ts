import { GoogleGenerativeAI } from "@google/generative-ai";
import { DEMO_DOCTORS } from "./demo-store";
import {
  detectEmergencyRedFlags,
  getLiveHospitalContext,
  MedicalSource,
  recommendDepartment,
  retrieveMedicalKnowledge,
} from "./medical-rag";
import { prisma } from "./prisma";
import { getDynamicSlotsForDoctor } from "@/services/appointment.service";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

export interface RecommendedBooking {
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  consultationFee: number;
  date: string;
  availableSlots: string[];
}

export interface AssistantResult {
  reply: string;
  sources: { name: string; url: string; year: string }[];
  followUps: string[];
  isEmergency: boolean;
  recommendedBooking?: RecommendedBooking;
  source: "gemini" | "rag-clinical-engine";
}

function getFormattedDateInfo(timezone = "Asia/Kolkata") {
  const now = new Date();
  const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-IN", { timeZone: timezone, ...opts }).format(d);

  const tomorrow = new Date(now.getTime() + 86400000);
  const yesterday = new Date(now.getTime() - 86400000);

  return {
    todayFull: fmt(now, { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
    time: fmt(now, { hour: "2-digit", minute: "2-digit", hour12: true }),
    tomorrowFull: fmt(tomorrow, { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
    yesterdayFull: fmt(yesterday, { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
    timezone,
  };
}

function detectEmergency(text: string): boolean {
  const q = text.toLowerCase();
  return (
    q.includes("chest pain") ||
    q.includes("difficulty breathing") ||
    q.includes("shortness of breath") ||
    q.includes("unconscious") ||
    q.includes("severe bleeding") ||
    q.includes("stroke") ||
    q.includes("suicidal")
  );
}

export async function generateAIResponse(
  systemPrompt: string,
  userPrompt: string
): Promise<{ text: string; source: "gemini" | "demo-clinical-engine" }> {
  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
      const result = await model.generateContent(`${systemPrompt}\n\nUser: ${userPrompt}`);
      const text = result.response.text();
      if (text) return { text, source: "gemini" };
    } catch (error) {
      console.error("Gemini API error:", error);
    }
  }
  return {
    text: "Preliminary guidance generated. Please consult a qualified doctor for clinical evaluation.",
    source: "demo-clinical-engine",
  };
}

export async function generateAssistantReply(
  message: string,
  history: ChatTurn[] = [],
  language = "en",
  timezone = "Asia/Kolkata"
): Promise<AssistantResult> {
  const emergencyCheck = detectEmergencyRedFlags(message);
  if (emergencyCheck.isEmergency || detectEmergency(message)) {
    return {
      reply:
        "🚨 **EMERGENCY WARNING**: The symptoms you described require **immediate emergency medical care**.\n\nPlease call **112** (India Emergency) or go to the **SmartCare Emergency Department (Ground Floor, North Entrance)** immediately. Do not wait for a scheduled appointment.",
      sources: [],
      followUps: ["Where is the Emergency Department?"],
      isEmergency: true,
      source: "rag-clinical-engine",
    };
  }

  const dateInfo = getFormattedDateInfo(timezone);
  const retrievedDocs = retrieveMedicalKnowledge(message);
  const deptRec = recommendDepartment(message);
  const hospitalCtx = await getLiveHospitalContext();

  const doctorsText = hospitalCtx
    ? hospitalCtx.doctors
        .map(
          (d) =>
            `- ${d.name} | ${d.department} | ${d.specialty} | Fee: ₹${d.fee} | ${d.room} | Available Today: ${
              d.availableToday ? "Yes" : "No"
            }`
        )
        .join("\n")
    : DEMO_DOCTORS.map(
        (d) => `- ${d.name} | ${d.departmentName} | ${d.specialty} | Fee: ₹${d.consultationFee} | ${d.roomNumber}`
      ).join("\n");

  const ragContext =
    retrievedDocs.length > 0
      ? retrievedDocs
          .map(
            (doc) =>
              `[${doc.topic} — ${doc.sourceName} (${doc.updatedYear})]\nSummary: ${doc.summary}\nSymptoms: ${doc.symptoms}\nCauses: ${doc.causes}\nPrecautions: ${doc.precautions}\nWhen to see doctor: ${doc.whenToSeeDoctor}`
          )
          .join("\n\n")
      : "No specific disease document matched; provide general evidence-based guidance and acknowledge any uncertainty.";

  const systemPrompt = `You are SmartCare AI Medical Assistant.
Current Date & Time (${dateInfo.timezone}): ${dateInfo.todayFull}, ${dateInfo.time}.
Tomorrow: ${dateInfo.tomorrowFull}. Yesterday: ${dateInfo.yesterdayFull}.

SmartCare Live Hospital Doctors:
${doctorsText}

Retrieved Medical Evidence (RAG):
${ragContext}

Recommended Department Hint: ${deptRec.primaryDepartment} (${deptRec.reason})

Strict Rules:
1. Ground medical answers in the Retrieved Medical Evidence above. Never invent dosages, statistics, or doctor names.
2. Never claim to provide a confirmed diagnosis or prescribe prescription medications/dosages.
3. Resolve conversational references ("it", "that", "those symptoms") using conversation history and never repeat questions already answered.
4. When a patient describes symptoms, ask relevant follow-up questions (duration, severity, associated symptoms) if missing, and structure your analysis clearly with: Symptoms Identified, Possible Explanations, Recommended Specialist, Urgency Level, and Suggested Next Steps.
5. Respond in language code: ${language} (en=English, kn=Kannada, ml=Malayalam).`;

  let replyText = "";
  let engineSource: "gemini" | "rag-clinical-engine" = "rag-clinical-engine";

  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
      const chatHistory = history.slice(-10).map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text }],
      }));
      const chat = model.startChat({
        history: [
          { role: "user", parts: [{ text: `System Instructions:\n${systemPrompt}` }] },
          { role: "model", parts: [{ text: "Understood. I will follow these medical safety, multi-step reasoning, and RAG rules." }] },
          ...chatHistory,
        ],
      });
      const result = await chat.sendMessage(message);
      const text = result.response.text();
      if (text && text.trim().length > 10) {
        replyText = text.trim();
        engineSource = "gemini";
      }
    } catch (error) {
      console.error("Gemini reasoning error, using RAG clinical engine:", error);
    }
  }

  if (!replyText) {
    replyText = buildRAGFallback(message, history, retrievedDocs, hospitalCtx, dateInfo);
  }

  const sources = retrievedDocs.map((d) => ({
    name: d.sourceName,
    url: d.sourceUrl,
    year: d.updatedYear,
  }));

  const followUps = buildDynamicFollowUps(message, retrievedDocs);
  const recommendedBooking = await findRecommendedDoctorAndSlots(message);

  return {
    reply: replyText,
    sources,
    followUps,
    isEmergency: false,
    recommendedBooking,
    source: engineSource,
  };
}

async function findRecommendedDoctorAndSlots(message: string): Promise<RecommendedBooking | undefined> {
  const q = message.toLowerCase();
  const isSymptomOrDoctorQuery =
    q.includes("fever") ||
    q.includes("headache") ||
    q.includes("cough") ||
    q.includes("heart") ||
    q.includes("bp") ||
    q.includes("hypertension") ||
    q.includes("child") ||
    q.includes("migraine") ||
    q.includes("doctor") ||
    q.includes("book") ||
    q.includes("appointment") ||
    q.includes("diabetes");

  if (!isSymptomOrDoctorQuery) return undefined;

  let targetDept = "General Medicine";
  if (q.includes("heart") || q.includes("bp") || q.includes("hypertension") || q.includes("cardio")) {
    targetDept = "Cardiology";
  } else if (q.includes("child") || q.includes("baby") || q.includes("pediatric")) {
    targetDept = "Pediatrics";
  } else if (q.includes("migraine") || q.includes("nerve") || q.includes("neuro")) {
    targetDept = "Neurology";
  }

  try {
    const doctor = await prisma.doctor.findFirst({
      where: {
        isAvailable: true,
        department: { name: targetDept, isActive: true },
      },
      include: { user: true, department: true },
    });

    if (!doctor) return undefined;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split("T")[0];

    const slotData = await getDynamicSlotsForDoctor(doctor.id, dateStr);
    const availableSlots = slotData.slots.filter((s) => s.available).map((s) => s.time).slice(0, 6);

    return {
      departmentId: doctor.departmentId,
      departmentName: doctor.department.name,
      doctorId: doctor.id,
      doctorName: doctor.user.name,
      specialty: doctor.specialty,
      consultationFee: doctor.consultationFee,
      date: dateStr,
      availableSlots,
    };
  } catch {
    return undefined;
  }
}

function buildRAGFallback(
  input: string,
  history: ChatTurn[],
  docs: MedicalSource[],
  hospitalCtx: Awaited<ReturnType<typeof getLiveHospitalContext>>,
  dateInfo: ReturnType<typeof getFormattedDateInfo>
): string {
  const q = input.trim().toLowerCase();

  if (q.includes("today") && (q.includes("date") || q.includes("day"))) {
    return `Today is **${dateInfo.todayFull}** (Current time: ${dateInfo.time}, ${dateInfo.timezone}).`;
  }
  if (q.includes("tomorrow")) {
    return `Tomorrow is **${dateInfo.tomorrowFull}** (${dateInfo.timezone}).`;
  }
  if (q.includes("yesterday")) {
    return `Yesterday was **${dateInfo.yesterdayFull}** (${dateInfo.timezone}).`;
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening|namaste)\b/.test(q)) {
    return "Hello! I am the SmartCare AI Medical Assistant. I can help you understand symptoms, learn about medical conditions, check SmartCare doctors and consultation fees, or check today's schedule. How can I assist you?";
  }

  if (q.includes("doctor") || q.includes("fee") || q.includes("available") || q.includes("department")) {
    const docsList = hospitalCtx?.doctors || DEMO_DOCTORS.map((d) => ({
      name: d.name,
      department: d.departmentName,
      specialty: d.specialty,
      fee: d.consultationFee,
      room: d.roomNumber,
      availableToday: d.isAvailable,
    }));

    const matched = docsList.filter(
      (d) =>
        q.includes(d.department.toLowerCase()) ||
        q.includes(d.name.toLowerCase()) ||
        (q.includes("heart") && d.department === "Cardiology") ||
        (q.includes("child") && d.department === "Pediatrics")
    );

    const listToShow = matched.length > 0 ? matched : docsList;
    return `Here are the **SmartCare Hospital Doctors**${matched.length > 0 ? " matching your query" : ""}:\n\n${listToShow
      .map(
        (d) =>
          `• **${d.name}** — ${d.department} (${d.specialty})\n  Fee: ₹${d.fee} | ${d.room} | Available Today: ${
            d.availableToday ? "Yes" : "Check schedule"
          }`
      )
      .join("\n\n")}\n\nYou can book directly from **Book Appointment** in the sidebar.`;
  }

  if (docs.length > 0) {
    const d = docs[0];
    return `**${d.topic}** *(Evidence-based educational guidance)*

**Overview:** ${d.summary}

**Common Symptoms:** ${d.symptoms}

**Possible Causes:** ${d.causes}

**Safe Precautions:** ${d.precautions}

**When to Consult a Doctor:** ${d.whenToSeeDoctor}

**Emergency Warning Signs:** ${d.emergencySigns}

*Note: This is general medical information, not a confirmed diagnosis. Please consult a qualified doctor for personal evaluation.*`;
  }

  if (history.length > 0 && (q.includes("cause") || q.includes("prevent") || q.includes("it"))) {
    return "Based on our conversation, I recommend consulting a qualified physician in **General Medicine** at SmartCare for an accurate evaluation tailored to your medical history. Would you like me to help you check available doctors or run a Symptom Triage?";
  }

  return `I understood your question: "${input}". I can provide evidence-based information on conditions (like diabetes, hypertension, dengue, asthma, fever, headaches), precautions, or SmartCare's doctors and consultation fees. Could you share a bit more detail about what you'd like to know?`;
}

function buildDynamicFollowUps(message: string, docs: MedicalSource[]): string[] {
  if (docs.length > 0) {
    const topic = docs[0].topic;
    return [
      `What are the precautions for ${topic}?`,
      `Which SmartCare doctor treats ${topic}?`,
      "How do I book an appointment?",
    ];
  }
  if (message.toLowerCase().includes("date")) {
    return ["Which doctors are available today?", "Book an appointment"];
  }
  return ["What are the symptoms of diabetes?", "Which doctors are available today?", "Precautions for dengue"];
}
