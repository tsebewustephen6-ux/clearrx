import { NextRequest, NextResponse } from "next/server";

type TtsLang = "en" | "es" | "fr" | "hi";

interface CacheEntry {
  buffer: ArrayBuffer;
  contentType: string;
  providerLabel: string;
  expiresAt: number;
}

const MAX_TEXT_LEN = 1400;
const MAX_CACHE_ENTRIES = 60;
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours in-memory warm cache

const audioCache = new Map<string, CacheEntry>();

function pruneCache() {
  if (audioCache.size < MAX_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [k, v] of audioCache) {
    if (v.expiresAt < now) audioCache.delete(k);
  }
  while (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = audioCache.keys().next().value;
    if (!oldest) break;
    audioCache.delete(oldest);
  }
}

async function tryOpenRouter(
  apiKey: string,
  model: string,
  label: string,
  text: string,
  options?: { speed?: number; timeoutMs?: number }
): Promise<{ buffer: ArrayBuffer; contentType: string; providerLabel: string } | null> {
  const payload: Record<string, unknown> = {
    model,
    input: text,
    response_format: "mp3",
  };
  if (typeof options?.speed === "number") {
    payload.speed = options.speed;
  }

  const res = await fetch("https://openrouter.ai/api/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://clearrx-one.vercel.app",
      "X-Title": "ClearRx",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(options?.timeoutMs ?? 12000),
  });

  if (!res.ok) return null;
  const contentType = res.headers.get("content-type") || "audio/mpeg";
  if (!contentType.includes("audio")) return null;
  const buffer = await res.arrayBuffer();
  if (buffer.byteLength < 1024) return null;
  return { buffer, contentType, providerLabel: label };
}

async function tryGroqEnglish(
  apiKey: string,
  text: string
): Promise<{ buffer: ArrayBuffer; contentType: string; providerLabel: string } | null> {
  // Groq Orpheus V1 English has a separate free tier quota
  const clipped = text.slice(0, 1400);
  const res = await fetch("https://api.groq.com/openai/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "canopylabs/orpheus-v1-english",
      input: clipped,
      voice: "autumn",
      response_format: "wav",
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) return null;
  const contentType = res.headers.get("content-type") || "audio/wav";
  const buffer = await res.arrayBuffer();
  if (buffer.byteLength < 1024) return null;
  return { buffer, contentType, providerLabel: "Groq Orpheus" };
}

export async function POST(req: NextRequest) {
  let body: { text?: unknown; lang?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawText = typeof body.text === "string" ? body.text.trim() : "";
  if (!rawText) {
    return NextResponse.json({ error: "Missing text" }, { status: 400 });
  }
  const text = rawText.slice(0, MAX_TEXT_LEN);
  const lang: TtsLang =
    body.lang === "es" || body.lang === "fr" || body.lang === "hi" ? body.lang : "en";

  const cacheKey = `${lang}::${text}`;
  const cached = audioCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return new NextResponse(cached.buffer.slice(0), {
      status: 200,
      headers: {
        "Content-Type": cached.contentType,
        "X-TTS-Provider": cached.providerLabel,
        "X-TTS-Cache": "HIT",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();

  let result: { buffer: ArrayBuffer; contentType: string; providerLabel: string } | null = null;

  // 1) Primary: OpenRouter Fish Audio S3 Pro (free, multilingual EN/ES/FR/HI, MP3)
  if (openRouterKey) {
    try {
      result = await tryOpenRouter(
        openRouterKey,
        "fish-audio/s3-pro:free",
        "Fish Audio S3 Pro",
        text,
        { speed: 0.96, timeoutMs: 12000 }
      );
    } catch {
      result = null;
    }

    // 2) Backup 1: OpenRouter Fish Audio S2.1 Pro Free (omit speed — model rejects custom prosody.speed)
    if (!result) {
      try {
        result = await tryOpenRouter(
          openRouterKey,
          "fish-audio/s2.1-pro-free:free",
          "Fish Audio S2.1 Pro",
          text,
          { timeoutMs: 14000 }
        );
      } catch {
        result = null;
      }
    }
  }

  // 3) Backup 2: Groq Orpheus V1 English (separate free quota)
  if (!result && groqKey && lang === "en") {
    try {
      result = await tryGroqEnglish(groqKey, text);
    } catch {
      result = null;
    }
  }

  if (!result) {
    return NextResponse.json(
      { error: "Neural TTS unavailable, use browser speech fallback" },
      { status: 503 }
    );
  }

  pruneCache();
  audioCache.set(cacheKey, {
    ...result,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return new NextResponse(result.buffer.slice(0), {
    status: 200,
    headers: {
      "Content-Type": result.contentType,
      "X-TTS-Provider": result.providerLabel,
      "X-TTS-Cache": "MISS",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
