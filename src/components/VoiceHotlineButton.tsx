"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Phone, PhoneOff } from "lucide-react";
import { PatientProfile, ScheduleLang } from "@/lib/types";

const VAPI_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY || "489b2a43-51ca-4384-9ca2-edfa068cac3a";
const VAPI_ASSISTANT_ID =
  process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID || "f1a701cb-04a3-4bbc-a24d-b4362b3f0c05";
export const CLEARRX_HOTLINE_DISPLAY = "+1 (346) 287-7175";
export const CLEARRX_HOTLINE_TEL = "tel:+13462877175";

type CallState = "idle" | "connecting" | "active";

export type VoiceCopilotCommand =
  | {
      type: "check_meds";
      medications: string[];
      patientProfile?: PatientProfile;
      note?: string;
    }
  | { type: "navigate"; step: 1 | 2 | 3 }
  | { type: "set_profile"; profile: PatientProfile }
  | { type: "set_lang"; lang: ScheduleLang }
  | { type: "open_qr" }
  | { type: "open_details" };

interface VapiInstanceLike {
  on: (event: string, cb: (...args: unknown[]) => void) => void;
  start: (assistantId: string) => Promise<unknown>;
  stop: () => void;
}

function parseToolArgs(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof raw === "object") return raw as Record<string, unknown>;
  return {};
}

function detectTranscriptCommand(text: string): VoiceCopilotCommand | null {
  const t = text.toLowerCase();

  // Language switches
  if (/\b(spanish|español|espanol)\b/.test(t)) return { type: "set_lang", lang: "es" };
  if (/\b(french|français|francais)\b/.test(t)) return { type: "set_lang", lang: "fr" };
  if (/\b(hindi|हिन्दी)\b/.test(t)) return { type: "set_lang", lang: "hi" };
  if (/\b(switch to english|in english)\b/.test(t)) return { type: "set_lang", lang: "en" };

  // QR / Pharmacist / Details drawers
  if (/\b(qr code|fridge card|scan.*phone|handoff)\b/.test(t)) return { type: "open_qr" };
  if (/\b(fda recall|plain english|more details|pharmacist questions)\b/.test(t)) {
    return { type: "open_details" };
  }

  // Step navigation
  if (/\b(daily card|pill guide|daily schedule|build.*card|show.*schedule|step 3|step three)\b/.test(t)) {
    return { type: "navigate", step: 3 };
  }
  if (/\b(safety check|conflict map|safety answer|show.*warnings|step 2|step two)\b/.test(t)) {
    return { type: "navigate", step: 2 };
  }
  if (/\b(edit medicines|add.*medicine|go back to start|start over|step 1|step one)\b/.test(t)) {
    return { type: "navigate", step: 1 };
  }

  return null;
}

export function VoiceHotlineButton({
  variant = "header",
  onVoiceCommand,
  onCallStateChange,
}: {
  variant?: "header" | "card";
  onVoiceCommand?: (cmd: VoiceCopilotCommand) => void;
  onCallStateChange?: (active: boolean) => void;
}) {
  const [callState, setCallState] = useState<CallState>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const vapiRef = useRef<VapiInstanceLike | null>(null);
  const onCommandRef = useRef(onVoiceCommand);
  const onCallStateRef = useRef(onCallStateChange);
  const lastTranscriptSigRef = useRef<string>("");

  useEffect(() => {
    onCommandRef.current = onVoiceCommand;
    onCallStateRef.current = onCallStateChange;
  }, [onVoiceCommand, onCallStateChange]);

  useEffect(() => {
    return () => {
      try {
        vapiRef.current?.stop();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  const handleToggleCall = async () => {
    setErrorMsg(null);

    if (callState === "active" || callState === "connecting") {
      try {
        vapiRef.current?.stop();
      } catch {
        // ignore
      }
      setCallState("idle");
      onCallStateRef.current?.(false);
      return;
    }

    setCallState("connecting");
    try {
      const mod = await import("@vapi-ai/web");
      const VapiClient = mod.default as unknown as new (key: string) => VapiInstanceLike;

      if (!vapiRef.current) {
        const client = new VapiClient(VAPI_PUBLIC_KEY);
        client.on("call-start", () => {
          setCallState("active");
          onCallStateRef.current?.(true);
        });
        client.on("call-end", () => {
          setCallState("idle");
          onCallStateRef.current?.(false);
        });
        client.on("error", () => {
          setCallState("idle");
          onCallStateRef.current?.(false);
          setErrorMsg("Voice call unavailable. Check mic access or use the Safety Checker.");
        });
        client.on("message", (rawMsg: unknown) => {
          if (!rawMsg || typeof rawMsg !== "object") return;
          const msg = rawMsg as Record<string, unknown>;

          // 1) Live Vapi tool call -> sync exact medicines & profile onto the page!
          if (msg.type === "tool-calls") {
            const list = (
              Array.isArray(msg.toolCallList)
                ? msg.toolCallList
                : Array.isArray(msg.toolWithToolCallList)
                ? msg.toolWithToolCallList.map((item) =>
                    item && typeof item === "object" && "toolCall" in item
                      ? (item as { toolCall: unknown }).toolCall
                      : item
                  )
                : []
            ) as Array<{ function?: { name?: string; arguments?: unknown } }>;

            for (const tc of list) {
              const args = parseToolArgs(tc?.function?.arguments);
              const meds = Array.isArray(args.medications)
                ? args.medications.map((m) => String(m).trim()).filter(Boolean)
                : [];
              const note = typeof args.note === "string" ? args.note.trim() : undefined;
              const rawProf = args.patientProfile;
              const patientProfile: PatientProfile | undefined =
                rawProf === "pregnant" || rawProf === "child" || rawProf === "adult"
                  ? rawProf
                  : undefined;

              if (meds.length > 0 || note) {
                onCommandRef.current?.({
                  type: "check_meds",
                  medications: meds,
                  patientProfile,
                  note,
                });
              }
            }
            return;
          }

          // 2) Live final transcript -> guide page navigation / language / drawers
          if (
            msg.type === "transcript" &&
            msg.transcriptType === "final" &&
            typeof msg.transcript === "string"
          ) {
            const text = msg.transcript.trim();
            if (!text || text === lastTranscriptSigRef.current) return;
            const cmd = detectTranscriptCommand(text);
            if (cmd) {
              lastTranscriptSigRef.current = text;
              onCommandRef.current?.(cmd);
            }
          }
        });
        vapiRef.current = client;
      }

      await vapiRef.current.start(VAPI_ASSISTANT_ID);
    } catch {
      setCallState("idle");
      onCallStateRef.current?.(false);
      setErrorMsg("Could not start mic call. Allow microphone access or dial the hotline.");
    }
  };

  if (variant === "card") {
    return (
      <div className="flex flex-wrap items-center gap-2.5 no-print">
        <button
          type="button"
          onClick={handleToggleCall}
          className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14.5px] font-semibold transition-all cursor-pointer shadow-xs ${
            callState === "active"
              ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
              : "bg-[#0F766E] text-white hover:bg-[#115E59]"
          }`}
        >
          {callState === "connecting" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Connecting...
            </>
          ) : callState === "active" ? (
            <>
              <PhoneOff className="h-4 w-4" />
              End Voice Call
            </>
          ) : (
            <>
              <Phone className="h-4 w-4" />
              Talk to ClearRx (Free)
            </>
          )}
        </button>

        <a
          href={CLEARRX_HOTLINE_TEL}
          className="min-h-[48px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#D6D3CD] hover:border-[#0F766E] px-4 py-2.5 text-[13.5px] font-semibold text-[#1C1917] transition-colors"
        >
          <Phone className="h-4 w-4 text-[#0F766E]" />
          <span>{CLEARRX_HOTLINE_DISPLAY}</span>
        </a>

        {errorMsg && <span className="text-[12px] text-[#991B1B] font-medium">{errorMsg}</span>}
      </div>
    );
  }

  return (
    <div className="relative inline-flex flex-col items-end shrink-0">
      <button
        type="button"
        onClick={handleToggleCall}
        title={`Free worldwide voice call, or dial ${CLEARRX_HOTLINE_DISPLAY} from any phone`}
        className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-4 py-2 text-[12.5px] sm:text-[13px] font-semibold transition-all cursor-pointer border whitespace-nowrap ${
          callState === "active"
            ? "bg-[#DC2626] border-[#DC2626] text-white hover:bg-[#B91C1C]"
            : "bg-white border-[#0F766E] text-[#0F766E] hover:bg-[#F0FDFA]"
        }`}
      >
        {callState === "connecting" ? (
          <>
            <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 animate-spin" />
            <span>Connecting...</span>
          </>
        ) : callState === "active" ? (
          <>
            <PhoneOff className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>End Call</span>
          </>
        ) : (
          <>
            <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span className="sm:hidden">Call Voice</span>
            <span className="hidden sm:inline">Talk to ClearRx</span>
          </>
        )}
      </button>
      {errorMsg && (
        <span className="mt-1 text-[11px] font-medium text-[#991B1B] max-w-[200px] text-right">
          {errorMsg}
        </span>
      )}
    </div>
  );
}
