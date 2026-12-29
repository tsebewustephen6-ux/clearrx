"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Phone, PhoneOff } from "lucide-react";

const VAPI_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY || "489b2a43-51ca-4384-9ca2-edfa068cac3a";
const VAPI_ASSISTANT_ID =
  process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID || "f1a701cb-04a3-4bbc-a24d-b4362b3f0c05";
export const CLEARRX_HOTLINE_DISPLAY = "+1 (346) 287-7175";
export const CLEARRX_HOTLINE_TEL = "tel:+13462877175";

type CallState = "idle" | "connecting" | "active";

interface VapiInstanceLike {
  on: (event: string, cb: (...args: unknown[]) => void) => void;
  start: (assistantId: string) => Promise<unknown>;
  stop: () => void;
}

export function VoiceHotlineButton({ variant = "header" }: { variant?: "header" | "card" }) {
  const [callState, setCallState] = useState<CallState>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const vapiRef = useRef<VapiInstanceLike | null>(null);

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
      return;
    }

    setCallState("connecting");
    try {
      const mod = await import("@vapi-ai/web");
      const VapiClient = mod.default as unknown as new (key: string) => VapiInstanceLike;

      if (!vapiRef.current) {
        const client = new VapiClient(VAPI_PUBLIC_KEY);
        client.on("call-start", () => setCallState("active"));
        client.on("call-end", () => setCallState("idle"));
        client.on("error", () => {
          setCallState("idle");
          setErrorMsg("Voice call unavailable. Check mic access or use the Safety Checker.");
        });
        vapiRef.current = client;
      }

      await vapiRef.current.start(VAPI_ASSISTANT_ID);
    } catch {
      setCallState("idle");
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
