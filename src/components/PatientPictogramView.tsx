"use client";

import React, { useEffect, useState } from "react";
import {
  BellPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Globe,
  Link2,
  Moon,
  Plus,
  Printer,
  QrCode,
  ShieldAlert,
  Sun,
  Sunrise,
  Sunset,
  Utensils,
  Volume2,
  VolumeX,
  ArrowRight,
} from "lucide-react";
import QRCode from "qrcode";
import {
  MedicineFormIcon,
  detectMedicineForm,
  getPurposeMeta,
  getRiskMeta,
} from "@/components/MedicationPictograms";
import { downloadMedicationIcs } from "@/lib/calendar-export";
import {
  localizeAlert,
  localizePharmacistQuestions,
  localizePurpose,
  localizeRiskTag,
  localizeSpacingNote,
} from "@/lib/alert-i18n";
import { SCHEDULE_I18N } from "@/lib/i18n";
import { AnalysisResult, ScheduleLang, TimeSlot } from "@/lib/types";

function scoreSpeechVoice(voice: SpeechSynthesisVoice, targetLang: string): number {
  const vLang = (voice.lang || "").toLowerCase();
  const prefix = targetLang.split("-")[0].toLowerCase();
  if (!vLang.startsWith(prefix)) return -1000;

  let score = 0;
  if (vLang === targetLang.toLowerCase()) score += 20;
  else if (
    (prefix === "en" && /en-(us|gb|au|ca)/.test(vLang)) ||
    (prefix === "es" && /es-(us|mx|es|419)/.test(vLang))
  ) {
    score += 12;
  }

  const name = voice.name || "";
  if (/online \(natural\)|neural|\bnatural\b/i.test(name)) score += 120;
  else if (/wavenet|studio|enhanced|premium/i.test(name)) score += 85;
  else if (/\bgoogle\b/i.test(name)) score += 65;

  if (
    /\b(aria|ava|andrew|jenny|guy|sonia|libby|ryan|samantha|daniel|karen|moira|diego|elvira|paloma|denise|henri|swara|madhur|neerja)\b/i.test(
      name
    )
  ) {
    score += 30;
  }

  if (/\b(zira|david|mark|helena|hortense|hemant|kalpana|espeak|compact)\b/i.test(name)) {
    score -= 45;
  }

  return score;
}

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const ranked = voices
    .map((v) => ({ v, score: scoreSpeechVoice(v, targetLang) }))
    .filter((x) => x.score > -500)
    .sort((a, b) => b.score - a.score);
  if (ranked.length > 0) return ranked[0].v;
  return voices.find((v) => v.lang.toLowerCase().startsWith("en")) || null;
}

interface PatientPictogramViewProps {
  result: AnalysisResult;
  initialLang?: ScheduleLang;
  onSwitchToCaregiver: () => void;
  expandHandoffSignal?: number;
}

const SLOT_META: Record<
  TimeSlot,
  {
    label: string;
    sublabel: string;
    timeLabel: string;
    shortTime: string;
    bg: string;
    border: string;
    iconBg: string;
    iconColor: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  morning: {
    label: "Morning",
    sublabel: "When you wake up",
    timeLabel: "~7:00 AM",
    shortTime: "7 AM",
    bg: "bg-[#FFFBEB]",
    border: "border-[#FDE68A]",
    iconBg: "bg-[#FEF3C7]",
    iconColor: "text-[#B45309]",
    Icon: Sunrise,
  },
  midday: {
    label: "Midday",
    sublabel: "Around lunch",
    timeLabel: "~12:00 PM",
    shortTime: "12 PM",
    bg: "bg-[#F0FDFA]",
    border: "border-[#99F6E4]",
    iconBg: "bg-[#CCFBF1]",
    iconColor: "text-[#0F766E]",
    Icon: Sun,
  },
  evening: {
    label: "Evening",
    sublabel: "With dinner",
    timeLabel: "~6:00 PM",
    shortTime: "6 PM",
    bg: "bg-[#FFF7ED]",
    border: "border-[#FED7AA]",
    iconBg: "bg-[#FFEDD5]",
    iconColor: "text-[#C2410C]",
    Icon: Sunset,
  },
  bedtime: {
    label: "Bedtime",
    sublabel: "Before sleep",
    timeLabel: "~10:00 PM",
    shortTime: "10 PM",
    bg: "bg-[#EEF2FF]",
    border: "border-[#C7D2FE]",
    iconBg: "bg-[#E0E7FF]",
    iconColor: "text-[#4338CA]",
    Icon: Moon,
  },
};

export function PatientPictogramView({
  result,
  initialLang = "en",
  onSwitchToCaregiver,
  expandHandoffSignal = 0,
}: PatientPictogramViewProps) {
  const [takenKeys, setTakenKeys] = useState<Record<string, boolean>>({});
  const [lang, setLang] = useState<ScheduleLang>(initialLang);

  useEffect(() => {
    setLang(initialLang);
  }, [initialLang]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<string | null>(null);
  const [activeSentence, setActiveSentence] = useState<string | null>(null);
  const [activeVoiceName, setActiveVoiceName] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedHandoff, setCopiedHandoff] = useState(false);
  const [expandedHandoff, setExpandedHandoff] = useState(false);

  useEffect(() => {
    if (expandHandoffSignal > 0) {
      setExpandedHandoff(true);
    }
  }, [expandHandoffSignal]);
  const [showAlarmMenu, setShowAlarmMenu] = useState(false);
  const alarmMenuRef = React.useRef<HTMLDivElement | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = React.useRef<Map<string, { url: string; label: string }>>(new Map());
  const inflightTtsRef = React.useRef<
    Map<string, Promise<{ url: string; label: string } | null>>
  >(new Map());
  const abortRef = React.useRef<AbortController | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const list = synth.getVoices();
      if (list.length > 0) setAvailableVoices(list);
    };
    loadVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      synth.removeEventListener?.("voiceschanged", loadVoices);
      abortRef.current?.abort();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      for (const entry of audioCacheRef.current.values()) {
        URL.revokeObjectURL(entry.url);
      }
      audioCacheRef.current.clear();
    };
  }, []);

  const buildHandoffUrl = () => {
    const base =
      typeof window !== "undefined" && window.location.hostname !== "localhost"
        ? window.location.origin
        : "https://clearrx-one.vercel.app";
    const medsParam = result.drugs.map((d) => d.rawName).join(",");
    const params = new URLSearchParams({
      profile: result.patientProfile,
      lang,
      mode: "patient",
      meds: medsParam,
    });
    return `${base}/?${params.toString()}`;
  };

  useEffect(() => {
    let active = true;
    const url = buildHandoffUrl();
    QRCode.toDataURL(url, {
      width: 240,
      margin: 1,
      color: { dark: "#0F766E", light: "#FFFFFF" },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [result.drugs, result.patientProfile, lang]);

  const handleCopyHandoffLink = () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(buildHandoffUrl());
    setCopiedHandoff(true);
    setTimeout(() => setCopiedHandoff(false), 2000);
  };

  const t = SCHEDULE_I18N[lang];
  const criticalAlerts = result.alerts.filter((a) => a.severity === "CRITICAL");
  const localizedQuestions =
    lang === "en"
      ? result.pharmacistQuestions
      : localizePharmacistQuestions(result.alerts, lang);
  const drugById = new Map(result.drugs.map((d) => [d.id, d]));

  const toggleTaken = (key: string) => {
    setTakenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const buildSpokenSentences = (): string[] => {
    const sentences: string[] = [t.guideTitle + "."];
    if (criticalAlerts.length > 0) {
      sentences.push(`${t.stopHeading}. ${t.stopSub}`);
      for (const a of criticalAlerts) {
        const loc = localizeAlert(a, lang);
        const pairText =
          a.drugIds[0] === a.drugIds[1]
            ? `${a.drugNames[0]}.`
            : `${a.drugNames[0]} + ${a.drugNames[1]}.`;
        sentences.push(`${pairText} ${loc.plainExplanation}`);
      }
    }

    const order: TimeSlot[] = ["morning", "midday", "evening", "bedtime"];
    for (const slot of order) {
      const items = result.schedule.filter((s) => s.slot === slot);
      if (items.length === 0) continue;
      for (const item of items) {
        sentences.push(
          `${t.slots[slot].label}: ${item.drugName}, ${item.dose}. ${
            item.withFood === "WITH_FOOD"
              ? t.withFood
              : item.withFood === "EMPTY_STOMACH"
              ? t.emptyStomach
              : t.withWater
          }.`
        );
      }
    }
    return sentences;
  };

  const fetchAndCacheTts = React.useCallback(
    (cacheKey: string, fullText: string, targetLang: ScheduleLang) => {
      const existing = audioCacheRef.current.get(cacheKey);
      if (existing) return Promise.resolve(existing);

      const inflight = inflightTtsRef.current.get(cacheKey);
      if (inflight) return inflight;

      const promise = (async () => {
        try {
          const res = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: fullText, lang: targetLang }),
          });
          if (!res.ok) return null;
          const providerLabel = res.headers.get("X-TTS-Provider") || "Neural Voice";
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const entry = { url, label: providerLabel };
          audioCacheRef.current.set(cacheKey, entry);
          return entry;
        } catch {
          return null;
        } finally {
          inflightTtsRef.current.delete(cacheKey);
        }
      })();

      inflightTtsRef.current.set(cacheKey, promise);
      return promise;
    },
    []
  );

  // Close alarm duration menu on outside click
  useEffect(() => {
    if (!showAlarmMenu) return;
    const handleOutside = (ev: MouseEvent) => {
      if (alarmMenuRef.current && !alarmMenuRef.current.contains(ev.target as Node)) {
        setShowAlarmMenu(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showAlarmMenu]);

  // Silently pre-fetch neural TTS audio as soon as the Daily Card opens or language changes
  useEffect(() => {
    const sentences = buildSpokenSentences();
    const fullText = sentences.join(" ");
    if (!fullText.trim()) return;
    const cacheKey = `${lang}::${fullText}`;
    void fetchAndCacheTts(cacheKey, fullText, lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, result, fetchAndCacheTts]);

  const stopSpeech = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsLoadingAudio(false);
    setIsSpeaking(false);
    setActiveSentence(null);
    setActiveVoiceName(null);
  };

  const playBrowserSpeechFallback = (sentences: string[]) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSpeaking(false);
      setSpeechStatus("Audio read-aloud is unavailable in this browser.");
      return;
    }

    const synth = window.speechSynthesis;
    setIsSpeaking(true);
    synth.cancel();

    setTimeout(() => {
      const liveVoices = synth.getVoices();
      const pool = liveVoices.length > 0 ? liveVoices : availableVoices;
      const preferredVoice = pickBestVoice(pool, t.speechLang);
      const isNatural = Boolean(
        preferredVoice && /natural|neural|google|wavenet|studio|enhanced|premium/i.test(preferredVoice.name)
      );
      setActiveVoiceName(
        preferredVoice
          ? preferredVoice.name.replace(/^Microsoft\s+/i, "").replace(/\s+-\s+.+$/, "")
          : null
      );

      let idx = 0;

      const speakNext = () => {
        if (idx >= sentences.length) {
          setIsSpeaking(false);
          setActiveSentence(null);
          setActiveVoiceName(null);
          return;
        }

        const text = sentences[idx];
        setActiveSentence(text);
        const utterance = new SpeechSynthesisUtterance(text);
        if (preferredVoice) utterance.voice = preferredVoice;
        utterance.lang = preferredVoice?.lang || t.speechLang;
        utterance.rate = isNatural ? 0.96 : 0.92;
        utterance.pitch = 1.0;
        utterance.volume = 1;

        utterance.onend = () => {
          idx += 1;
          speakNext();
        };

        utterance.onerror = (ev) => {
          if (ev.error === "canceled" || ev.error === "interrupted") return;
          setIsSpeaking(false);
          setActiveSentence(null);
          setActiveVoiceName(null);
          setSpeechStatus(
            `Audio playback blocked (${ev.error}). Check volume or open in standard Chrome or Edge.`
          );
        };

        synth.resume();
        synth.speak(utterance);
      };

      speakNext();
    }, 80);
  };

  const playAudioUrl = async (url: string, label: string, caption: string) => {
    const audio = new Audio(url);
    audioRef.current = audio;
    setActiveVoiceName(label);
    setActiveSentence(caption);
    setIsSpeaking(true);
    setIsLoadingAudio(false);

    audio.onended = () => {
      if (audioRef.current !== audio) return;
      audioRef.current = null;
      setIsSpeaking(false);
      setActiveSentence(null);
      setActiveVoiceName(null);
    };

    audio.onerror = () => {
      if (audioRef.current !== audio) return;
      audioRef.current = null;
      setIsSpeaking(false);
      setActiveSentence(null);
      setActiveVoiceName(null);
    };

    await audio.play();
  };

  const handleSpeak = async () => {
    if (isSpeaking || isLoadingAudio) {
      stopSpeech();
      setSpeechStatus(null);
      return;
    }

    const sentences = buildSpokenSentences();
    const fullText = sentences.join(" ");
    const cacheKey = `${lang}::${fullText}`;
    setSpeechStatus(null);

    // 1) Instant playback if neural TTS already finished pre-fetching in background (0ms wait)
    const cached = audioCacheRef.current.get(cacheKey);
    if (cached) {
      try {
        await playAudioUrl(cached.url, cached.label, fullText);
        return;
      } catch {
        // fall through cleanly to instant browser voice
      }
    }

    // 2) Never make the user wait: start instant offline browser voice immediately (0ms wait)
    playBrowserSpeechFallback(sentences);
  };

  const slots: TimeSlot[] = ["morning", "midday", "evening", "bedtime"];
  const activeSlots = slots.filter((s) => result.schedule.some((item) => item.slot === s));
  const totalDoses = result.schedule.length;
  const takenCount = result.schedule.filter((item) =>
    Boolean(takenKeys[`${item.slot}-${item.drugId}`])
  ).length;
  const progressPct = totalDoses > 0 ? Math.round((takenCount / totalDoses) * 100) : 0;

  const isSlotDone = (slot: TimeSlot) => {
    const items = result.schedule.filter((s) => s.slot === slot);
    return items.length > 0 && items.every((item) => Boolean(takenKeys[`${slot}-${item.drugId}`]));
  };
  const nextSlot = activeSlots.find((s) => !isSlotDone(s)) ?? null;

  return (
    <div className="space-y-4">
      {/* Warm Paper Visual Header + Audio, Alarms & Print Controls */}
      <div className="clinical-card rounded-[22px] p-4 sm:px-5 sm:py-4 bg-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/images/fridge-card-spot.png"
              alt="Daily pill schedule fridge card illustration"
              width={72}
              height={78}
              className="hidden sm:block w-[72px] h-[78px] flex-none object-contain"
            />
            <div>
              <h2 className="font-display text-[22px] sm:text-[25px] font-semibold text-[#1C1917] leading-tight">
                {t.guideTitle}
              </h2>
              <p className="text-[13.5px] text-[#57534E] mt-0.5">
                {t.guideSubtitle}
              </p>
              {/* 1-Tap Multilingual Switcher (English, Español, Français, हिन्दी) */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5 no-print">
                <Globe className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                {(Object.keys(SCHEDULE_I18N) as ScheduleLang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    data-guide-target={`lang-${code}`}
                    onClick={() => {
                      stopSpeech();
                      setLang(code);
                    }}
                    className={`min-h-[32px] rounded-full px-3 py-1 text-[12px] font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                      lang === code
                        ? "bg-[#0F766E] border-[#0F766E] text-white"
                        : "bg-[#FAF9F6] border-[#E7E5E0] text-[#57534E] hover:border-[#0F766E]"
                    }`}
                  >
                    {SCHEDULE_I18N[code].langLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 no-print w-full md:w-auto shrink-0">
            <button
              type="button"
              onClick={handleSpeak}
              className={`col-span-2 sm:col-span-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full px-4 sm:px-5 py-2 text-[13.5px] font-semibold transition-all cursor-pointer shadow-xs whitespace-nowrap ${
                isSpeaking || isLoadingAudio
                  ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                  : "bg-[#0F766E] text-white hover:bg-[#115E59]"
              }`}
            >
              {isLoadingAudio ? (
                <>
                  <Volume2 className="h-4 w-4 shrink-0 animate-pulse" />
                  Loading voice...
                </>
              ) : isSpeaking ? (
                <>
                  <VolumeX className="h-4 w-4 shrink-0" />
                  {t.stop}
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 shrink-0" />
                  {t.listen}
                </>
              )}
            </button>

            <div ref={alarmMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowAlarmMenu((v) => !v)}
                aria-expanded={showAlarmMenu}
                aria-haspopup="menu"
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] px-3.5 sm:px-4 py-2 text-[13px] sm:text-[13.5px] font-semibold text-[#115E59] hover:bg-[#CCFBF1] transition-colors cursor-pointer whitespace-nowrap"
              >
                <BellPlus className="h-4 w-4 shrink-0" />
                <span>{t.alarms}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                    showAlarmMenu ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showAlarmMenu && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+6px)] z-40 w-48 rounded-2xl bg-white border border-[#D6D3CD] shadow-lg overflow-hidden py-1"
                >
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-[#78716C] border-b border-[#E7E5E0] bg-[#FAF9F6]">
                    Remind me for...
                  </div>
                  {(
                    [
                      { days: 7, label: "7 days", hint: "1 week" },
                      { days: 14, label: "14 days", hint: "2 weeks" },
                      { days: 30, label: "30 days", hint: "1 month" },
                      { days: null, label: "Ongoing", hint: "No end" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        downloadMedicationIcs(result.schedule, opt.days);
                        setShowAlarmMenu(false);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-[#F0FDFA] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-[13px] font-semibold text-[#1C1917]">{opt.label}</span>
                      <span className="text-[11px] text-[#78716C]">{opt.hint}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-white border border-[#1C1917] px-3.5 sm:px-4 py-2 text-[13px] sm:text-[13.5px] font-semibold text-[#1C1917] hover:bg-[#F5F4F0] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-4 w-4 shrink-0" />
              {t.print}
            </button>
          </div>
        </div>

        {/* Guided Daily Flow Timeline & Progress Strip */}
        {activeSlots.length > 0 && (
          <div className="mt-3.5 pt-3 border-t border-[#E7E5E0] space-y-2 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {activeSlots.map((slot, idx) => {
                  const done = isSlotDone(slot);
                  const isNext = nextSlot === slot;
                  const meta = SLOT_META[slot];
                  return (
                    <React.Fragment key={`flow-${slot}`}>
                      <button
                        type="button"
                        onClick={() => {
                          document
                            .getElementById(`slot-${slot}`)
                            ?.scrollIntoView({ behavior: "smooth", block: "center" });
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                          done
                            ? "bg-[#F0FDFA] border-[#99F6E4] text-[#115E59]"
                            : isNext
                            ? "bg-[#0F766E] border-[#0F766E] text-white shadow-2xs"
                            : "bg-[#FAF9F6] border-[#E7E5E0] text-[#57534E] hover:border-[#0F766E]"
                        }`}
                      >
                        {done ? (
                          <Check className="h-3 w-3 shrink-0" />
                        ) : isNext ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse shrink-0" />
                        ) : null}
                        <span>{t.slots[slot].label}</span>
                        <span className={isNext ? "text-white/80" : "text-[#78716C]"}>
                          {meta.shortTime}
                        </span>
                      </button>
                      {idx < activeSlots.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-[#A8A29E] shrink-0" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              <div className="text-[12px] font-semibold text-[#115E59] whitespace-nowrap">
                {takenCount === totalDoses && totalDoses > 0 ? (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E]" />
                    All {totalDoses} doses taken today!
                  </span>
                ) : (
                  <span>
                    {takenCount} of {totalDoses} taken
                    {nextSlot ? ` · Up next: ${t.slots[nextSlot].label}` : ""}
                  </span>
                )}
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[#F5F4F0] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F766E] transition-all duration-500 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Live Caption Strip While Reading Aloud */}
        {activeSentence && (
          <div className="mt-4 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3 flex items-center gap-3 no-print">
            <Volume2 className="h-5 w-5 shrink-0 text-[#0F766E] animate-pulse" />
            <p className="text-[14.5px] font-medium text-[#115E59]">{activeSentence}</p>
          </div>
        )}

        {speechStatus && (
          <div className="mt-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-4 py-3 text-[14px] font-medium text-[#92400E] no-print">
            {speechStatus}
          </div>
        )}
      </div>

      {/* Visual "DO NOT MIX" Pictogram Equation Banner */}
      {criticalAlerts.length > 0 && (
        <div className="rounded-[24px] bg-[#FEF2F2] border-2 border-[#DC2626] p-5 sm:p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="shrink-0 rounded-full bg-[#DC2626] p-2.5 text-white">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-[21px] font-semibold text-[#991B1B]">
                {t.stopHeading}
              </h3>
              <p className="text-[14.5px] text-[#7F1D1D]">
                {t.stopSub}
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {criticalAlerts.map((alert) => {
              const isSingleProfile = alert.drugIds[0] === alert.drugIds[1];
              const dA = drugById.get(alert.drugIds[0]);
              const dB = drugById.get(alert.drugIds[1]);
              const risk = getRiskMeta(alert.title, alert.type);
              const RiskIcon = risk.Icon;
              const loc = localizeAlert(alert, lang);

              return (
                <div
                  key={alert.id}
                  className="rounded-2xl bg-white border border-[#FECACA] p-4 space-y-3"
                >
                  {/* Visual Conflict Equation: Pill A (+ Pill B) -> Risk (no orphan operators!) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-2 rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] px-2.5 py-1.5">
                      <MedicineFormIcon
                        form={detectMedicineForm(dA?.normalizedName ?? alert.drugNames[0], dA?.dose ?? "", Boolean(dA?.isOtc))}
                        tone="red"
                        size="sm"
                      />
                      <span className="text-[13.5px] font-bold text-[#1C1917] max-w-[120px] truncate">
                        {alert.drugNames[0]}
                      </span>
                    </div>

                    {!isSingleProfile && (
                      <div className="inline-flex items-center gap-1.5 shrink-0">
                        <Plus className="h-4 w-4 text-[#DC2626] shrink-0" />
                        <div className="inline-flex items-center gap-2 rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] px-2.5 py-1.5">
                          <MedicineFormIcon
                            form={detectMedicineForm(dB?.normalizedName ?? alert.drugNames[1], dB?.dose ?? "", Boolean(dB?.isOtc))}
                            tone="red"
                            size="sm"
                          />
                          <span className="text-[13.5px] font-bold text-[#1C1917] max-w-[120px] truncate">
                            {alert.drugNames[1]}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      <ArrowRight className="h-4 w-4 text-[#78716C] shrink-0" />
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3 py-1.5 text-[12px] font-bold text-white whitespace-nowrap">
                        <RiskIcon className="h-3.5 w-3.5 shrink-0" />
                        {localizeRiskTag(risk.shortTag, lang)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[14px] text-[#44403C] leading-snug">
                    {loc.plainExplanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4 Unmistakable Time-of-Day Visual Pictogram Blocks */}
      <div className="grid gap-4 md:grid-cols-2 items-start">
        {slots.map((slot) => {
          const items = result.schedule.filter((s) => s.slot === slot);
          if (items.length === 0) return null;
          const meta = SLOT_META[slot];
          const IconComponent = meta.Icon;
          const slotDone = isSlotDone(slot);
          const isNext = nextSlot === slot;

          return (
            <div
              id={`slot-${slot}`}
              key={slot}
              className={`clinical-card rounded-[20px] overflow-hidden bg-white transition-all ${
                isNext
                  ? "ring-2 ring-[#0F766E]/25 border-[#0F766E]/55"
                  : slotDone
                  ? "opacity-75 hover:opacity-100"
                  : ""
              }`}
            >
              <div className={`flex items-center justify-between gap-3 px-4 py-2.5 border-b ${meta.bg} ${meta.border}`}>
                <div className="flex items-center gap-2.5">
                  <div className={`rounded-xl p-2 ${meta.iconBg} ${meta.iconColor}`}>
                    <IconComponent className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-[17px] font-semibold text-[#1C1917] leading-tight">
                      {t.slots[slot].label}
                    </h3>
                    <p className="text-[12px] text-[#57534E]">
                      {t.slots[slot].sublabel} · {meta.timeLabel}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {slotDone ? (
                    <span className="no-print inline-flex items-center gap-1 rounded-full bg-[#0F766E] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Check className="h-3 w-3" /> Done
                    </span>
                  ) : isNext ? (
                    <span className="no-print inline-flex items-center gap-1 rounded-full bg-[#0F766E] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Up Next
                    </span>
                  ) : null}
                  <span className="rounded-full bg-white/90 border border-[#E7E5E0] px-2.5 py-0.5 text-[12px] font-bold text-[#1C1917]">
                    {items.length} {items.length === 1 ? t.itemSingular : t.itemPlural}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-[#E7E5E0]">
                {items.map((item) => {
                  const key = `${slot}-${item.drugId}`;
                  const isTaken = Boolean(takenKeys[key]);
                  const drug = drugById.get(item.drugId);
                  const form = detectMedicineForm(item.drugName, item.dose, Boolean(drug?.isOtc));
                  const purpose = getPurposeMeta(drug?.drugClass ?? "", drug?.activeIngredients ?? []);
                  const PurposeIcon = purpose.Icon;

                  return (
                    <div key={key} className="p-3.5 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <MedicineFormIcon
                            form={form}
                            tone={item.hasCriticalAlert ? "red" : "teal"}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-[16.5px] font-semibold text-[#1C1917] truncate">
                                {item.drugName}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="rounded-lg bg-[#F5F4F0] border border-[#E7E5E0] px-2 py-0.5 text-[11.5px] font-semibold text-[#1C1917]">
                                {item.dose}
                              </span>
                              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${purpose.bg} ${purpose.color}`}>
                                <PurposeIcon className="h-3 w-3" />
                                {localizePurpose(purpose.label, lang)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Visual Dose Count */}
                        <div className="text-center rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] px-3 py-1.5 shrink-0">
                          <div className="text-[10px] font-semibold text-[#78716C] uppercase">{t.take}</div>
                          <div className="text-[17px] font-bold text-[#1C1917] leading-none mt-0.5">
                            {item.pillsPerDose}
                          </div>
                        </div>
                      </div>

                      {/* Scannable Visual Rule Badges + Compact Mark Taken Pill */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold">
                          {item.withFood === "WITH_FOOD" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] border border-[#99F6E4] px-2.5 py-1 text-[#115E59]">
                              <Utensils className="h-3.5 w-3.5" /> {t.withFood}
                            </span>
                          ) : item.withFood === "EMPTY_STOMACH" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1 text-[#92400E]">
                              <Droplets className="h-3.5 w-3.5" /> {t.emptyStomach}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F4F0] border border-[#E7E5E0] px-2.5 py-1 text-[#44403C]">
                              <Droplets className="h-3.5 w-3.5" /> {t.withWater}
                            </span>
                          )}

                          {item.hasCriticalAlert && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1 text-[#991B1B]">
                              <ShieldAlert className="h-3.5 w-3.5" /> {t.askFirst}
                            </span>
                          )}

                          {item.spacingNote && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1 text-[#92400E]">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              {lang === "en" &&
                              /calcium|iron|tums/i.test(item.drugName) &&
                              /4\s*hr|4\+|thyroid|levothyroxine|calcium|iron/i.test(item.spacingNote)
                                ? "4 hr after Levothyroxine"
                                : localizeSpacingNote(item.spacingNote, lang)}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleTaken(key)}
                          className={`no-print min-h-[34px] rounded-full px-3.5 py-1 font-semibold text-[12.5px] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                            isTaken
                              ? "bg-[#0F766E] border border-[#0F766E] text-white"
                              : "bg-[#FAF9F6] border border-[#D6D3CD] text-[#1C1917] hover:border-[#0F766E]"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isTaken ? t.takenToday : t.markTaken}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Expandable QR Phone Handoff & Pharmacist Questions (Always shown when printing!) */}
      <div className="clinical-card rounded-2xl overflow-hidden bg-white">
        <button
          type="button"
          data-guide-target="btn-qr-handoff"
          onClick={() => setExpandedHandoff((v) => !v)}
          className="no-print w-full min-h-[48px] px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <QrCode className="h-4 w-4 text-[#0F766E] shrink-0" />
            <span className="font-display text-[15px] font-semibold text-[#1C1917]">
              {t.qrHandoffTitle} {t.askPharmacist}
            </span>
            <span className="text-[12px] text-[#78716C]">
              {t.qrHandoffMeta} · {localizedQuestions.length}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F766E] shrink-0">
            <span className="hidden sm:inline">
              {expandedHandoff ? t.hideLabel : t.expandLabel}
            </span>
            {expandedHandoff ? (
              <ChevronUp className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" />
            )}
          </span>
        </button>

        <div
          className={`${
            expandedHandoff ? "block" : "hidden print:block"
          } border-t border-[#E7E5E0] p-4 sm:p-5`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <h3 className="font-display text-[18px] font-semibold text-[#1C1917]">
                  {t.askPharmacist}
                </h3>
                <button
                  type="button"
                  onClick={onSwitchToCaregiver}
                  className="no-print min-h-[34px] inline-flex items-center text-[12.5px] font-semibold text-[#0F766E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.backToChecker}
                </button>
              </div>
              <ol className="space-y-1.5 list-decimal list-inside text-[14px] text-[#44403C]">
                {localizedQuestions.map((q, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {q}
                  </li>
                ))}
              </ol>
            </div>

            {/* Dynamic Deep-Link QR Code (Encodes regimen, profile & language right in URL!) */}
            {qrDataUrl && (
              <div className="shrink-0 flex flex-col min-[420px]:flex-row items-center text-center min-[420px]:text-left gap-4 rounded-2xl bg-[#FAF9F6] border border-[#E7E5E0] p-4 md:max-w-[300px]">
                <img
                  src={qrDataUrl}
                  alt="QR code to open and hear this medication schedule on any phone"
                  width={92}
                  height={92}
                  className="w-[92px] h-[92px] flex-none rounded-xl border border-[#E7E5E0] bg-white p-1"
                />
                <div className="min-w-0 space-y-1.5">
                  <div className="font-display text-[13.5px] font-semibold text-[#1C1917] leading-snug">
                    {t.scanQrTitle}
                  </div>
                  <p className="text-[11.5px] text-[#78716C] leading-snug">
                    {t.scanQrSub}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyHandoffLink}
                    className="no-print min-h-[34px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E7E5E0] px-3 py-1 text-[12px] font-semibold text-[#0F766E] hover:border-[#0F766E] cursor-pointer whitespace-nowrap"
                  >
                    {copiedHandoff ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> {t.linkCopied}
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" /> {t.copyLink}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
