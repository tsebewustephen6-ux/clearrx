"use client";

import React, { useEffect, useState } from "react";

interface VoiceCopilotOverlayProps {
  isCallActive: boolean;
  targetId: string | null;
  statusText: string | null;
  actionNonce: number;
}

interface TargetRect {
  cx: number;
  cy: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Agentic Voice Co-Pilot overlay:
 * - Desktop (md+): smooth teal ClearRx pointer + click ripple + label pill that glides to the real DOM target.
 * - Mobile (<md): glowing teal spotlight ring around the target + compact floating status pill.
 * Strictly pointer-events-none so it never blocks the user's own mouse or touch.
 */
export function VoiceCopilotOverlay({
  isCallActive,
  targetId,
  statusText,
  actionNonce,
}: VoiceCopilotOverlayProps) {
  const [rect, setRect] = useState<TargetRect | null>(null);
  const [visible, setVisible] = useState(false);
  const [rippling, setRippling] = useState(false);

  useEffect(() => {
    if (!isCallActive || !targetId || actionNonce === 0) {
      setVisible(false);
      return;
    }

    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    let rippleTimer: ReturnType<typeof setTimeout> | null = null;
    let measureTimer: ReturnType<typeof setTimeout> | null = null;

    const measureAndGlide = () => {
      const el = document.querySelector(`[data-guide-target="${targetId}"]`) as HTMLElement | null;
      if (!el) return;

      const box = el.getBoundingClientRect();
      const inView = box.top >= 60 && box.bottom <= window.innerHeight - 40;
      if (!inView) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }

      const applyBox = () => {
        const b = el.getBoundingClientRect();
        if (b.width === 0 && b.height === 0) return;
        setRect({
          cx: b.left + b.width / 2,
          cy: b.top + b.height / 2,
          left: b.left,
          top: b.top,
          width: b.width,
          height: b.height,
        });
        setVisible(true);
        setRippling(false);
        rippleTimer = setTimeout(() => setRippling(true), 320);
        fadeTimer = setTimeout(() => {
          setVisible(false);
          setRippling(false);
        }, 2300);
      };

      measureTimer = setTimeout(applyBox, inView ? 40 : 280);
    };

    measureAndGlide();

    return () => {
      if (measureTimer) clearTimeout(measureTimer);
      if (rippleTimer) clearTimeout(rippleTimer);
      if (fadeTimer) clearTimeout(fadeTimer);
    };
  }, [isCallActive, targetId, actionNonce]);

  if (!isCallActive) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden no-print"
    >
      {/* Target Spotlight Ring (both desktop & mobile) */}
      {visible && rect && (
        <div
          style={{
            left: rect.left - 4,
            top: rect.top - 4,
            width: rect.width + 8,
            height: rect.height + 8,
          }}
          className={`fixed rounded-2xl border-2 border-[#0F766E] transition-all duration-300 ${
            rippling
              ? "ring-4 ring-[#0F766E]/25 bg-[#0F766E]/8 scale-[1.01]"
              : "ring-2 ring-[#0F766E]/15"
          }`}
        />
      )}

      {/* Desktop Smooth-Gliding ClearRx Pointer + Label */}
      {visible && rect && (
        <div
          style={{
            transform: `translate3d(${rect.cx}px, ${rect.cy}px, 0)`,
          }}
          className="hidden md:block fixed left-0 top-0 transition-transform duration-500 ease-out"
        >
          {/* Click Ripple */}
          {rippling && (
            <span className="absolute -left-4 -top-4 h-8 w-8 rounded-full bg-[#0F766E]/30 animate-ping" />
          )}

          {/* Crisp Teal Pointer Arrow */}
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="drop-shadow-md -translate-x-0.5 -translate-y-0.5"
          >
            <path
              d="M4 3L19.5 11.2L12.4 13.4L9.8 20.5L4 3Z"
              fill="#0F766E"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>

          {/* Floating Action Label */}
          {statusText && (
            <div className="ml-5 -mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] text-white px-3 py-1 text-[11.5px] font-semibold shadow-md whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              <span>ClearRx: {statusText}</span>
            </div>
          )}
        </div>
      )}

      {/* Mobile Floating Co-Pilot Pill (no mouse arrow on touchscreens) */}
      {visible && statusText && (
        <div className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 max-w-[92vw] rounded-full bg-[#0F766E] text-white px-4 py-2 text-[12.5px] font-semibold shadow-lg inline-flex items-center gap-2 whitespace-nowrap">
          <span className="h-2 w-2 rounded-full bg-white animate-pulse shrink-0" />
          <span className="truncate">ClearRx: {statusText}</span>
        </div>
      )}
    </div>
  );
}
