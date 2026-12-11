import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateAssistantReply, ChatTurn } from "@/lib/ai";

const requestSchema = z.object({
  message: z.string().trim().min(1, "Message is required.").max(1000, "Message is too long (max 1000 characters)."),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(4000),
      })
    )
    .max(20)
    .optional(),
  language: z.enum(["en", "kn", "ml"]).default("en"),
  timezone: z.string().max(64).default("Asia/Kolkata"),
});

// Simple in-memory rate limiter per IP (30 requests / minute)
const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 30) return false;
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute before sending another message." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request." },
        { status: 400 }
      );
    }

    const { message, history = [], language, timezone } = parsed.data;
    const result = await generateAssistantReply(message, history as ChatTurn[], language, timezone);

    return NextResponse.json({
      reply: result.reply,
      sources: result.sources,
      followUps: result.followUps,
      isEmergency: result.isEmergency,
      recommendedBooking: result.recommendedBooking,
      source: result.source,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("AI Assistant error:", err);
    return NextResponse.json(
      { error: "Unable to process your request right now. Please try again." },
      { status: 500 }
    );
  }
}
