"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Droplets,
  Moon,
  Printer,
  ShieldAlert,
  Sun,
  Sunrise,
  Sunset,
  Utensils,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AnalysisResult, TimeSlot } from "@/lib/types";

interface PatientPictogramViewProps {
  result: AnalysisResult;
  onSwitchToCaregiver: () => void;
}

const SLOT_META: Record<
  TimeSlot,
  {
    label: string;
    sublabel: string;
    bg: string;
    border: string;
    iconBg: string;
    iconColor: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  morning: {
    label: "Morning (Wake Up)",
    sublabel: "Start of your day",
    bg: "bg-[#FFFBEB]",
    border: "border-[#FDE68A]",
    iconBg: "bg-[#FEF3C7]",
    iconColor: "text-[#D97706]",
    Icon: Sunrise,
  },
  midday: {
    label: "Midday (Lunch Time)",
    sublabel: "Middle of the day",
    bg: "bg-[#EFF6FF]",
    border: "border-[#BFDBFE]",
    iconBg: "bg-[#DBEAFE]",
    iconColor: "text-[#2563EB]",
    Icon: Sun,
  },
  evening: {
    label: "Evening (Dinner Time)",
    sublabel: "With or after evening meal",
    bg: "bg-[#FFF7ED]",
    border: "border-[#FED7AA]",
    iconBg: "bg-[#FFEDD5]",
    iconColor: "text-[#EA580C]",
    Icon: Sunset,
  },
  bedtime: {
    label: "Bedtime (Before Sleep)",
    sublabel: "Right before going to bed",
    bg: "bg-[#EEF2FF]",
    border: "border-[#C7D2FE]",
    iconBg: "bg-[#E0E7FF]",
    iconColor: "text-[#4338CA]",
    Icon: Moon,
  },
};

export function PatientPictogramView({
  result,
  onSwitchToCaregiver,
}: PatientPictogramViewProps) {
  const [takenKeys, setTakenKeys] = useState<Record<string, boolean>>({});
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<string | null>(null);
  const [activeSentence, setActiveSentence] = useState<string | null>(null);

  const criticalAlerts = result.alerts.filter((a) => a.severity === "CRITICAL");

  const toggleTaken = (key: string) => {
    setTakenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const buildSpokenSentences = (): string[] => {
    const sentences: string[] = ["Hello. Here is your daily ClearRx medicine guide."];
    if (criticalAlerts.length > 0) {
      sentences.push("Important safety warning. Do not take these medicines together without asking your doctor or pharmacist.");
      for (const a of criticalAlerts) {
        sentences.push(`${a.drugNames[0]} and ${a.drugNames[1]}. ${a.plainExplanation}`);
      }
    } else {
      sentences.push("Good news. No critical conflicts were found in your medicine list.");
    }

    const order: TimeSlot[] = ["morning", "midday", "evening", "bedtime"];
    for (const slot of order) {
      const items = result.schedule.filter((s) => s.slot === slot);
      if (items.length === 0) continue;
      for (const item of items) {
        sentences.push(
          `For ${SLOT_META[slot].label}: ${item.drugName}, ${item.dose}. ${item.simpleInstruction}`
        );
      }
    }
    return sentences;
  };

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setActiveSentence(null);
  };

  const handleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechStatus("Your current browser does not support Web Speech audio. Open this page in Chrome or Edge for spoken read-aloud.");
      return;
    }

    if (isSpeaking) {
      stopSpeech();
      setSpeechStatus(null);
      return;
    }

    const synth = window.speechSynthesis;
    const sentences = buildSpokenSentences();
    setSpeechStatus(null);
    setIsSpeaking(true);

    // Fix Chrome/Windows race condition: cancel(), wait 80ms, resume(), and speak short sentence chunks
    synth.cancel();

    setTimeout(() => {
      const voices = synth.getVoices();
      const preferredVoice =
        voices.find((v) => v.lang.startsWith("en") && /natural|google|zira|david|aria/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith("en")) ||
        null;

      let idx = 0;

      const speakNext = () => {
        if (idx >= sentences.length) {
          setIsSpeaking(false);
          setActiveSentence(null);
          return;
        }

        const text = sentences[idx];
        setActiveSentence(text);
        const utterance = new SpeechSynthesisUtterance(text);
        if (preferredVoice) utterance.voice = preferredVoice;
        utterance.lang = preferredVoice?.lang || "en-US";
        utterance.rate = 0.94;
        utterance.volume = 1;

        utterance.onend = () => {
          idx += 1;
          speakNext();
        };

        utterance.onerror = (ev) => {
          if (ev.error === "canceled" || ev.error === "interrupted") return;
          setIsSpeaking(false);
          setActiveSentence(null);
          setSpeechStatus(
            `Browser audio playback blocked (${ev.error}). Check system volume or open in standard Chrome/Edge.`
          );
        };

        synth.resume();
        synth.speak(utterance);
      };

      speakNext();
    }, 80);
  };

  const slots: TimeSlot[] = ["morning", "midday", "evening", "bedtime"];

  return (
    <div className="space-y-6">
      {/* Giant Accessible Action Bar (48px+ touch targets) */}
      <div className="clinical-card rounded-[20px] p-5 sm:p-6 bg-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 text-[12px] font-semibold text-[#065F46] mb-2">
              1-Tap Patient & Caregiver Card · High Contrast Mode
            </span>
            <h2 className="font-display text-[24px] sm:text-[26px] font-bold text-[#0F172A] leading-tight">
              Your Daily Medicine Guide
            </h2>
            <p className="text-[16px] text-[#475569] mt-1">
              Designed for elderly & low-literacy patients. Tap the blue button to hear every dose read aloud, or print a 1-page fridge sheet.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 no-print">
            <button
              type="button"
              onClick={handleSpeak}
              className={`min-h-[52px] inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-3 text-[16px] font-semibold transition-all cursor-pointer shadow-sm ${
                isSpeaking
                  ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                  : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
              }`}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="h-5 w-5" />
                  Stop Reading
                </>
              ) : (
                <>
                  <Volume2 className="h-5 w-5" />
                  Listen to Schedule
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-white border-2 border-[#0F172A] px-5 py-3 text-[15px] font-semibold text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <Printer className="h-5 w-5" />
              Print 1-Page Fridge Card
            </button>
          </div>
        </div>

        {/* Live Caption Strip While Reading Aloud */}
        {activeSentence && (
          <div className="mt-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-3 flex items-center gap-3 no-print">
            <Volume2 className="h-5 w-5 shrink-0 text-[#2563EB] animate-pulse" />
            <p className="text-[15px] font-medium text-[#1E3A8A]">{activeSentence}</p>
          </div>
        )}

        {speechStatus && (
          <div className="mt-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-4 py-3 text-[14px] font-medium text-[#92400E] no-print">
            {speechStatus}
          </div>
        )}
      </div>

      {/* Prominent DO NOT MIX Warning Box for Patient / Caregiver */}
      {criticalAlerts.length > 0 && (
        <div className="rounded-[20px] bg-[#FEF2F2] border-2 border-[#DC2626] p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <div className="shrink-0 rounded-full bg-[#DC2626] p-2.5 text-white">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="space-y-3 flex-1">
              <div>
                <h3 className="font-display text-[20px] font-bold text-[#991B1B]">
                  STOP — Do NOT Take These Together Without Calling Your Pharmacist
                </h3>
                <p className="text-[16px] text-[#7F1D1D] mt-0.5">
                  Show this red box to your pharmacist or doctor before taking the medicines below.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {criticalAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-xl bg-white border border-[#FECACA] p-4"
                  >
                    <div className="font-display text-[17px] font-bold text-[#991B1B]">
                      {alert.drugNames[0]} + {alert.drugNames[1]}
                    </div>
                    <p className="text-[15px] text-[#0F172A] mt-1 leading-relaxed">
                      {alert.plainExplanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4 Unmistakable Time-of-Day Pictogram Blocks */}
      <div className="grid gap-5 md:grid-cols-2">
        {slots.map((slot) => {
          const items = result.schedule.filter((s) => s.slot === slot);
          if (items.length === 0) return null;
          const meta = SLOT_META[slot];
          const IconComponent = meta.Icon;

          return (
            <div
              key={slot}
              className="clinical-card rounded-[20px] overflow-hidden bg-white"
            >
              <div className={`flex items-center gap-3.5 px-5 py-4 border-b ${meta.bg} ${meta.border}`}>
                <div className={`rounded-xl p-2.5 ${meta.iconBg} ${meta.iconColor}`}>
                  <IconComponent className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-[19px] font-bold text-[#0F172A]">
                    {meta.label}
                  </h3>
                  <p className="text-[14px] text-[#475569]">{meta.sublabel}</p>
                </div>
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {items.map((item) => {
                  const key = `${slot}-${item.drugId}`;
                  const isTaken = Boolean(takenKeys[key]);

                  return (
                    <div key={key} className="p-5 flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-[20px] font-bold text-[#0F172A]">
                              {item.drugName}
                            </span>
                            <span className="font-mono-tabular rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] px-2.5 py-0.5 text-[14px] font-semibold text-[#0F172A]">
                              {item.dose}
                            </span>
                          </div>
                          {item.hasCriticalAlert && (
                            <span className="inline-flex items-center gap-1 mt-1.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-0.5 text-[12px] font-bold text-[#991B1B]">
                              <ShieldAlert className="h-3.5 w-3.5" />
                              Ask Pharmacist First (Conflict Flagged)
                            </span>
                          )}
                        </div>

                        {/* Visual Pill Count Dots */}
                        <div className="flex items-center gap-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 shrink-0">
                          <span className="h-3.5 w-6 rounded-full bg-[#2563EB]" />
                          <span className="font-mono-tabular text-[14px] font-bold text-[#0F172A]">
                            ×{item.pillsPerDose}
                          </span>
                        </div>
                      </div>

                      {/* Plain-Language Food & Timing Row */}
                      <div className="flex flex-wrap items-center gap-2 text-[15px] font-medium text-[#0F172A]">
                        {item.withFood === "WITH_FOOD" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 text-[#065F46]">
                            <Utensils className="h-4 w-4" /> Take WITH Food
                          </span>
                        ) : item.withFood === "EMPTY_STOMACH" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-3 py-1 text-[#92400E]">
                            <Droplets className="h-4 w-4" /> Empty Stomach (Water Only)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1F5F9] px-3 py-1 text-[#334155]">
                            <Droplets className="h-4 w-4" /> Take With Water
                          </span>
                        )}
                      </div>

                      <p className="text-[16px] text-[#334155] leading-relaxed">
                        {item.simpleInstruction}
                      </p>

                      {item.spacingNote && (
                        <p className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-[14px] font-medium text-[#92400E]">
                          {item.spacingNote}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleTaken(key)}
                        className={`no-print min-h-[48px] w-full rounded-full font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          isTaken
                            ? "bg-[#ECFDF5] border-2 border-[#059669] text-[#065F46]"
                            : "bg-[#F8FAFC] border border-[#CBD5E1] text-[#0F172A] hover:border-[#2563EB]"
                        }`}
                      >
                        <CheckCircle2 className="h-5 w-5" />
                        {isTaken ? "Marked as Taken Today" : "Tap to Mark Taken"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Questions to Bring to the Pharmacist (Also Prints Cleanly!) */}
      <div className="clinical-card rounded-[20px] p-5 sm:p-6 bg-white">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="font-display text-[19px] font-bold text-[#0F172A]">
            Questions to Ask Your Pharmacist or Doctor
          </h3>
          <button
            type="button"
            onClick={onSwitchToCaregiver}
            className="no-print text-[13px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            ← Back to Clinical & FDA View
          </button>
        </div>
        <ol className="space-y-2.5 list-decimal list-inside text-[16px] text-[#0F172A]">
          {result.pharmacistQuestions.map((q, idx) => (
            <li key={idx} className="leading-relaxed">
              {q}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
