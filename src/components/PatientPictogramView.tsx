"use client";

import React, { useEffect, useState } from "react";
import {
  BellPlus,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  Globe,
  Link2,
  Moon,
  Plus,
  Printer,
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
import { SCHEDULE_I18N } from "@/lib/i18n";
import { AnalysisResult, ScheduleLang, TimeSlot } from "@/lib/types";

interface PatientPictogramViewProps {
  result: AnalysisResult;
  initialLang?: ScheduleLang;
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
    label: "Morning",
    sublabel: "When you wake up",
    bg: "bg-[#FFFBEB]",
    border: "border-[#FDE68A]",
    iconBg: "bg-[#FEF3C7]",
    iconColor: "text-[#B45309]",
    Icon: Sunrise,
  },
  midday: {
    label: "Midday",
    sublabel: "Around lunch",
    bg: "bg-[#F0FDFA]",
    border: "border-[#99F6E4]",
    iconBg: "bg-[#CCFBF1]",
    iconColor: "text-[#0F766E]",
    Icon: Sun,
  },
  evening: {
    label: "Evening",
    sublabel: "With dinner",
    bg: "bg-[#FFF7ED]",
    border: "border-[#FED7AA]",
    iconBg: "bg-[#FFEDD5]",
    iconColor: "text-[#C2410C]",
    Icon: Sunset,
  },
  bedtime: {
    label: "Bedtime",
    sublabel: "Before sleep",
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
}: PatientPictogramViewProps) {
  const [takenKeys, setTakenKeys] = useState<Record<string, boolean>>({});
  const [lang, setLang] = useState<ScheduleLang>(initialLang);

  useEffect(() => {
    setLang(initialLang);
  }, [initialLang]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<string | null>(null);
  const [activeSentence, setActiveSentence] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedHandoff, setCopiedHandoff] = useState(false);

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
  const drugById = new Map(result.drugs.map((d) => [d.id, d]));

  const toggleTaken = (key: string) => {
    setTakenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const buildSpokenSentences = (): string[] => {
    const sentences: string[] = [t.guideTitle + "."];
    if (criticalAlerts.length > 0) {
      sentences.push(`${t.stopHeading}. ${t.stopSub}`);
      for (const a of criticalAlerts) {
        const pairText =
          a.drugIds[0] === a.drugIds[1]
            ? `${a.drugNames[0]}.`
            : `${a.drugNames[0]} + ${a.drugNames[1]}.`;
        sentences.push(`${pairText} ${a.plainExplanation}`);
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

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setActiveSentence(null);
  };

  const handleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechStatus("Your browser does not support audio read-aloud. Open this page in Chrome or Edge.");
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
    synth.cancel();

    setTimeout(() => {
      const voices = synth.getVoices();
      const targetPrefix = t.speechLang.split("-")[0];
      const preferredVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix) && /natural|google|zira|david|aria/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ||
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
        utterance.lang = preferredVoice?.lang || t.speechLang;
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
            `Audio playback blocked (${ev.error}). Check volume or open in standard Chrome or Edge.`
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
      {/* Warm Paper Visual Header + Giant Audio & Print Controls */}
      <div className="clinical-card rounded-[24px] p-5 sm:p-6 bg-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <img
              src="/images/fridge-card-spot.png"
              alt="Daily pill schedule fridge card illustration"
              width={96}
              height={104}
              className="hidden sm:block w-[96px] h-[104px] flex-none object-contain"
            />
            <div>
              <h2 className="font-display text-[26px] sm:text-[30px] font-semibold text-[#1C1917] leading-tight">
                {t.guideTitle}
              </h2>
              <p className="text-[15px] text-[#57534E] mt-1">
                {t.guideSubtitle}
              </p>
              {/* 1-Tap Multilingual Switcher (English, Español, Français, हिन्दी) */}
              <div className="mt-3 flex flex-wrap items-center gap-2 no-print">
                <Globe className="h-4 w-4 shrink-0 text-[#0F766E]" />
                {(Object.keys(SCHEDULE_I18N) as ScheduleLang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      setLang(code);
                    }}
                    className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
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

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 no-print w-full md:w-auto shrink-0">
            <button
              type="button"
              onClick={handleSpeak}
              className={`col-span-2 sm:col-span-1 min-h-[52px] inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-3 text-[15.5px] font-semibold transition-all cursor-pointer shadow-sm whitespace-nowrap ${
                isSpeaking
                  ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                  : "bg-[#0F766E] text-white hover:bg-[#115E59]"
              }`}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="h-5 w-5 shrink-0" />
                  {t.stop}
                </>
              ) : (
                <>
                  <Volume2 className="h-5 w-5 shrink-0" />
                  {t.listen}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => downloadMedicationIcs(result.schedule)}
              className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F0FDFA] border border-[#99F6E4] px-4 sm:px-5 py-3 text-[14px] sm:text-[15px] font-semibold text-[#115E59] hover:bg-[#CCFBF1] transition-colors cursor-pointer whitespace-nowrap"
            >
              <BellPlus className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
              {t.alarms}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-white border-2 border-[#1C1917] px-4 sm:px-5 py-3 text-[14px] sm:text-[15px] font-semibold text-[#1C1917] hover:bg-[#F5F4F0] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
              {t.print}
            </button>
          </div>
        </div>

        {/* Live Caption Strip While Reading Aloud */}
        {activeSentence && (
          <div className="mt-4 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3 flex items-center gap-3 no-print">
            <Volume2 className="h-5 w-5 shrink-0 text-[#0F766E] animate-pulse" />
            <p className="text-[15px] font-medium text-[#115E59]">{activeSentence}</p>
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
                        {risk.shortTag}
                      </span>
                    </div>
                  </div>

                  <p className="text-[14px] text-[#44403C] leading-snug">
                    {alert.plainExplanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4 Unmistakable Time-of-Day Visual Pictogram Blocks */}
      <div className="grid gap-5 md:grid-cols-2 items-start">
        {slots.map((slot) => {
          const items = result.schedule.filter((s) => s.slot === slot);
          if (items.length === 0) return null;
          const meta = SLOT_META[slot];
          const IconComponent = meta.Icon;

          return (
            <div
              key={slot}
              className="clinical-card rounded-[24px] overflow-hidden bg-white"
            >
              <div className={`flex items-center justify-between gap-3 px-5 py-4 border-b ${meta.bg} ${meta.border}`}>
                <div className="flex items-center gap-3.5">
                  <div className={`rounded-2xl p-3 ${meta.iconBg} ${meta.iconColor}`}>
                    <IconComponent className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="font-display text-[21px] font-semibold text-[#1C1917]">
                      {t.slots[slot].label}
                    </h3>
                    <p className="text-[14px] text-[#57534E]">{t.slots[slot].sublabel}</p>
                  </div>
                </div>
                <span className="rounded-full bg-white/90 border border-[#E7E5E0] px-3 py-1 text-[13px] font-bold text-[#1C1917]">
                  {items.length} {items.length === 1 ? "item" : "items"}
                </span>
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
                    <div key={key} className="p-5 flex flex-col gap-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <MedicineFormIcon
                            form={form}
                            tone={item.hasCriticalAlert ? "red" : "teal"}
                            size="lg"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-[19px] font-semibold text-[#1C1917] truncate">
                                {item.drugName}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="rounded-lg bg-[#F5F4F0] border border-[#E7E5E0] px-2 py-0.5 text-[12.5px] font-semibold text-[#1C1917]">
                                {item.dose}
                              </span>
                              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${purpose.bg} ${purpose.color}`}>
                                <PurposeIcon className="h-3 w-3" />
                                {purpose.label}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Giant Visual Dose Count */}
                        <div className="text-center rounded-2xl bg-[#FAF9F6] border border-[#E7E5E0] px-3.5 py-2 shrink-0">
                          <div className="text-[11px] font-semibold text-[#78716C] uppercase">{t.take}</div>
                          <div className="text-[20px] font-bold text-[#1C1917] leading-none mt-0.5">
                            {item.pillsPerDose}
                          </div>
                        </div>
                      </div>

                      {/* Scannable Visual Rule Badges (Minimal Reading!) */}
                      <div className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold">
                        {item.withFood === "WITH_FOOD" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-1.5 text-[#115E59]">
                            <Utensils className="h-4 w-4" /> {t.withFood}
                          </span>
                        ) : item.withFood === "EMPTY_STOMACH" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-1.5 text-[#92400E]">
                            <Droplets className="h-4 w-4" /> {t.emptyStomach}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F4F0] border border-[#E7E5E0] px-3.5 py-1.5 text-[#44403C]">
                            <Droplets className="h-4 w-4" /> {t.withWater}
                          </span>
                        )}

                        {item.hasCriticalAlert && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-1.5 text-[#991B1B]">
                            <ShieldAlert className="h-4 w-4" /> {t.askFirst}
                          </span>
                        )}

                        {item.spacingNote && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-1.5 text-[#92400E]">
                            <Clock className="h-4 w-4 shrink-0" />
                            {/4\s*hr|4\+|calcium|iron/i.test(item.spacingNote)
                              ? t.spacingBadge
                              : item.spacingNote}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleTaken(key)}
                        className={`no-print min-h-[50px] w-full rounded-full font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          isTaken
                            ? "bg-[#F0FDFA] border-2 border-[#0F766E] text-[#115E59]"
                            : "bg-[#FAF9F6] border border-[#D6D3CD] text-[#1C1917] hover:border-[#0F766E]"
                        }`}
                      >
                        <CheckCircle2 className="h-5 w-5" />
                        {isTaken ? t.takenToday : t.markTaken}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Printable Pharmacist Questions + Branded Scannable QR Handoff Card */}
      <div className="clinical-card rounded-[24px] p-5 sm:p-6 bg-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="font-display text-[20px] font-semibold text-[#1C1917]">
                {t.askPharmacist}
              </h3>
              <button
                type="button"
                onClick={onSwitchToCaregiver}
                className="no-print min-h-[36px] inline-flex items-center text-[13px] font-semibold text-[#0F766E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.backToChecker}
              </button>
            </div>
            <ol className="space-y-2 list-decimal list-inside text-[15.5px] text-[#44403C]">
              {result.pharmacistQuestions.map((q, idx) => (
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
                width={96}
                height={96}
                className="w-[96px] h-[96px] flex-none rounded-xl border border-[#E7E5E0] bg-white p-1"
              />
              <div className="min-w-0 space-y-1.5">
                <div className="font-display text-[14px] font-semibold text-[#1C1917] leading-snug">
                  {t.scanQrTitle}
                </div>
                <p className="text-[12px] text-[#78716C] leading-snug">
                  {t.scanQrSub}
                </p>
                <button
                  type="button"
                  onClick={handleCopyHandoffLink}
                  className="no-print min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E7E5E0] px-3 py-1 text-[12px] font-semibold text-[#0F766E] hover:border-[#0F766E] cursor-pointer whitespace-nowrap"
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
  );
}
