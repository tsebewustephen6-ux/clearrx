"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Baby,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  HeartHandshake,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Printer,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  User,
  Utensils,
  Volume2,
} from "lucide-react";
import { ClearRxLogo } from "@/components/ClearRxLogo";
import {
  MedicineFormIcon,
  detectMedicineForm,
  getPurposeMeta,
  getRiskMeta,
} from "@/components/MedicationPictograms";
import { OtcSafetyGraph } from "@/components/OtcSafetyGraph";
import { PatientPictogramView } from "@/components/PatientPictogramView";
import { CLEARRX_HOTLINE_DISPLAY, CLEARRX_HOTLINE_TEL, VoiceHotlineButton } from "@/components/VoiceHotlineButton";
import {
  CLINICAL_CITATIONS,
  FEASIBILITY_OBSTACLES,
  PATIENT_SCENARIOS,
} from "@/lib/scenarios";
import { AnalysisResult, MedicationInput, PatientProfile, ScheduleLang } from "@/lib/types";

type AppMode = "caregiver" | "patient";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionErrorEventLike {
  error?: string;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function ClearRxWorkspace() {
  const [mode, setMode] = useState<AppMode>("caregiver");
  const [activeScenarioId, setActiveScenarioId] = useState<string>(PATIENT_SCENARIOS[0].id);
  const [patientProfile, setPatientProfile] = useState<PatientProfile>(PATIENT_SCENARIOS[0].patientProfile);
  const [medications, setMedications] = useState<MedicationInput[]>(PATIENT_SCENARIOS[0].medications);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [expandedEvidence, setExpandedEvidence] = useState<boolean>(false);
  const [showNoteParser, setShowNoteParser] = useState<boolean>(false);
  const [clinicNote, setClinicNote] = useState<string>("");
  const [isParsingNote, setIsParsingNote] = useState<boolean>(false);
  const [initialScheduleLang, setInitialScheduleLang] = useState<ScheduleLang>("en");
  const [hydrated, setHydrated] = useState<boolean>(false);

  // Register offline-first PWA service worker & read QR deep-link query params before first API call
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const params = new URLSearchParams(window.location.search);
    const medsParam = params.get("meds");
    const profileParam = params.get("profile");
    const langParam = params.get("lang");
    const modeParam = params.get("mode");

    if (langParam === "en" || langParam === "es" || langParam === "fr" || langParam === "hi") {
      setInitialScheduleLang(langParam);
    }
    if (profileParam === "adult" || profileParam === "pregnant" || profileParam === "child") {
      setPatientProfile(profileParam);
    }
    if (modeParam === "patient") {
      setMode("patient");
    }
    if (medsParam) {
      const parsed = medsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12);
      if (parsed.length > 0) {
        setActiveScenarioId("custom");
        setMedications(
          parsed.map((name, i) => ({
            id: `qr-${name.toLowerCase().replace(/\s+/g, "-")}-${i}`,
            rawName: name,
            isOtc: ["ibuprofen", "aspirin", "tylenol", "nyquil", "naproxen", "tums", "iron", "calcium", "benadryl"].some((k) =>
              name.toLowerCase().includes(k)
            ),
          }))
        );
      }
    }
    setHydrated(true);
  }, []);

  // Quick Add / Voice / OCR inputs
  const [newDrugName, setNewDrugName] = useState("");
  const [newDrugDose, setNewDrugDose] = useState("");
  const [suggestions, setSuggestions] = useState<{ name: string; strengths: string[] }[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Debounced Live NIH ClinicalTables RxTerms Autocomplete
  useEffect(() => {
    const q = newDrugName.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/drugs/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data = await res.json();
        setSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [newDrugName]);

  const handleCopyCaregiverSummary = () => {
    if (!result || typeof navigator === "undefined" || !navigator.clipboard) return;
    const lines: string[] = [
      `ClearRx Medication Safety Summary (${result.overallSeverity})`,
      `Active Meds: ${result.drugs.map((d) => `${d.normalizedName} (${d.dose})`).join(", ")}`,
    ];
    if (result.alerts.length > 0) {
      lines.push(
        "Safety Alerts:",
        ...result.alerts.map((a) => `- [${a.severity}] ${a.title}: ${a.actionStep}`)
      );
    } else {
      lines.push("No high-severity drug conflicts detected.");
    }
    lines.push("Disclaimer: Educational medication tool. Always confirm with a licensed pharmacist.");
    navigator.clipboard.writeText(lines.join("\n"));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2200);
  };

  const runAnalysis = useCallback(async (meds: MedicationInput[], profile: PatientProfile) => {
    if (meds.length === 0) {
      setResult(null);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medications: meds, patientProfile: profile }),
      });
      if (!res.ok) throw new Error("Analysis failed");
      const data: AnalysisResult = await res.json();
      setResult(data);
      setSelectedAlertId(data.alerts[0]?.id ?? null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    runAnalysis(medications, patientProfile);
  }, [hydrated, medications, patientProfile, runAnalysis]);

  const handleLoadScenario = (scenarioId: string) => {
    const sc = PATIENT_SCENARIOS.find((s) => s.id === scenarioId);
    if (!sc) return;
    setActiveScenarioId(sc.id);
    setPatientProfile(sc.patientProfile);
    setMedications(sc.medications);
    setOcrStatus(null);
  };

  const handleParseNote = async (rawText?: string) => {
    const noteToParse = (rawText ?? clinicNote).trim();
    if (!noteToParse) return;
    setIsParsingNote(true);
    try {
      const res = await fetch("/api/parse-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: noteToParse }),
      });
      if (!res.ok) throw new Error("Parse failed");
      const data = await res.json();
      if (Array.isArray(data?.medications) && data.medications.length > 0) {
        setActiveScenarioId("custom");
        if (data.detectedProfile) setPatientProfile(data.detectedProfile);
        setMedications(data.medications);
        setShowNoteParser(false);
        setOcrStatus(
          `Found ${data.medications.length} medicine(s)${
            data.detectedProfile ? ` and switched profile to ${data.detectedProfile}` : ""
          }.`
        );
      } else {
        setOcrStatus("No known medicines recognized in that note. Try naming the medicine (e.g., Ibuprofen, Warfarin, Iron).");
      }
    } catch {
      setOcrStatus("Could not read that note right now. Please try typing the medicine name above.");
    } finally {
      setIsParsingNote(false);
    }
  };

  const handleToggleOtc = (otcName: string, dose: string, frequency: string) => {
    setActiveScenarioId("custom");
    setMedications((prev) => {
      const exists = prev.find((m) => m.rawName.toLowerCase() === otcName.toLowerCase());
      if (exists) {
        return prev.filter((m) => m.id !== exists.id);
      }
      return [
        ...prev,
        {
          id: `otc-${otcName.toLowerCase()}-${Date.now()}`,
          rawName: otcName,
          dose,
          frequency,
          isOtc: true,
        },
      ];
    });
  };

  const handleRemoveDrug = (id: string) => {
    setActiveScenarioId("custom");
    setMedications((prev) => prev.filter((m) => m.id !== id));
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newDrugName.trim();
    if (!cleaned) return;
    setActiveScenarioId("custom");
    setMedications((prev) => [
      ...prev,
      {
        id: `med-${Date.now()}`,
        rawName: cleaned,
        dose: newDrugDose.trim() || undefined,
        isOtc: false,
      },
    ]);
    setNewDrugName("");
    setNewDrugDose("");
  };

  // Browser Voice Input (Web Speech Recognition)
  const handleVoiceInput = () => {
    if (typeof window === "undefined") return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setOcrStatus(null);
      return;
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setOcrStatus(
        "Voice mic input requires standard Chrome or Edge (embedded browser panes often disable SpeechRecognition). You can type any drug name with live NIH autocomplete."
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognitionRef.current = recognition;
      recognition.lang = "en-US";
      recognition.interimResults = false;
      setIsListening(true);
      setOcrStatus("Listening... say a medication name (e.g. 'Warfarin' or 'Ibuprofen').");

      recognition.onresult = (event) => {
        const spoken = event.results[0]?.[0]?.transcript?.trim();
        if (spoken) {
          setNewDrugName(spoken);
          setShowSuggestions(true);
          setOcrStatus(`Heard "${spoken}". Select from the matches or click Add Medicine.`);
        }
      };
      recognition.onerror = (ev) => {
        setIsListening(false);
        const reason = ev?.error || "unavailable";
        setOcrStatus(
          reason === "not-allowed"
            ? "Microphone permission was blocked. Allow mic access in your browser address bar, or open http://localhost:3000 in standard Chrome/Edge."
            : reason === "network"
            ? "Browser speech-to-text service could not connect (common in embedded panes). Open http://localhost:3000 in Chrome/Edge to test voice input."
            : `Voice capture ended (${reason}). Try again or type the drug name directly.`
        );
      };
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch {
      setIsListening(false);
      setOcrStatus("Could not start microphone in this browser pane. Open http://localhost:3000 in standard Chrome or Edge.");
    }
  };

  // 100% On-Device Prescription Photo OCR via Tesseract.js WebAssembly
  const handlePrescriptionUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrStatus("Scanning label 100% on-device (image never leaves your browser)...");
    try {
      const Tesseract = await import("tesseract.js");
      const {
        data: { text },
      } = await Tesseract.recognize(file, "eng");

      const knownKeywords = [
        "warfarin", "ibuprofen", "aspirin", "percocet", "tylenol", "acetaminophen",
        "paracetamol", "nyquil", "lisinopril", "metformin", "atorvastatin", "simvastatin",
        "levothyroxine", "clopidogrel", "omeprazole", "sertraline", "tramadol", "naproxen",
        "spironolactone", "calcium", "iron", "ciprofloxacin", "amoxicillin", "apixaban",
      ];
      const lowerText = text.toLowerCase();
      const matched = knownKeywords.filter((k) => lowerText.includes(k));

      if (matched.length > 0) {
        setActiveScenarioId("custom");
        setMedications(
          matched.map((name, i) => ({
            id: `ocr-${name}-${Date.now()}-${i}`,
            rawName: name.charAt(0).toUpperCase() + name.slice(1),
            isOtc: ["ibuprofen", "aspirin", "tylenol", "nyquil", "naproxen", "calcium", "iron"].includes(name),
          }))
        );
        setOcrStatus(`On-device OCR detected ${matched.length} medication(s): ${matched.join(", ")}.`);
      } else {
        const snippet = text.replace(/\s+/g, " ").trim().slice(0, 90);
        setOcrStatus(
          snippet
            ? `Scanned text ("${snippet}..."), no known drug names matched yet. Type a drug name above to add it.`
            : "Could not read clear text from image. Try a sharper photo or click a 1-click sample below."
        );
      }
    } catch {
      setOcrStatus("OCR scan encountered an error. You can enter drug names directly above.");
    }
  };

  const activeScenario = PATIENT_SCENARIOS.find((s) => s.id === activeScenarioId);
  const selectedAlert =
    result?.alerts.find((a) => a.id === selectedAlertId) ?? result?.alerts[0] ?? null;

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        mode === "patient" ? "bg-[#F7F5F0]" : "bg-[#FAF9F6]"
      }`}
    >
      {/* Clean Consumer-Ready Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E7E5E0] no-print">
        <div className="max-w-[1260px] mx-auto px-3 sm:px-6 min-h-[60px] py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <ClearRxLogo className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 shadow-xs" />
            <div className="leading-tight min-w-0">
              <span className="font-display text-[19px] sm:text-[21px] font-semibold tracking-[-0.02em] text-[#1C1917] whitespace-nowrap">
                Clear<span className="text-[#0F766E]">Rx</span>
              </span>
              <p className="text-[11.5px] font-medium text-[#78716C] hidden sm:block">
                Medication Safety & Daily Pill Guide
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-full bg-[#F5F4F0] p-1 border border-[#E7E5E0] shrink-0">
            <button
              type="button"
              onClick={() => setMode("caregiver")}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 text-[12.5px] sm:text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                mode === "caregiver"
                  ? "bg-white text-[#1C1917] shadow-xs"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              <Stethoscope className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
              <span className="sm:hidden">Safety</span>
              <span className="hidden sm:inline">Safety Checker</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("patient")}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 text-[12.5px] sm:text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                mode === "patient"
                  ? "bg-[#0F766E] text-white shadow-xs"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              <Volume2 className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Schedule</span>
              <span className="hidden sm:inline">Simple Schedule & Voice</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1260px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Clean Editorial Header + Quick Actions */}
        <section className="no-print space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0 flex-1">
              <img
                src="/images/hero-clearrx.png"
                alt="Caregiver and older adult organizing daily medicines with sun, meal, and moon icons"
                width={112}
                height={104}
                className="hidden sm:block w-[112px] h-[104px] flex-none object-contain"
              />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-[23px] sm:text-[29px] font-semibold tracking-[-0.02em] text-[#1C1917] leading-tight">
                  Check medicine conflicts & build a simple daily schedule.
                </h1>
                <p className="text-[13.5px] text-[#57534E] mt-1 inline-flex items-center gap-1.5">
                  <HeartHandshake className="h-4 w-4 text-[#0F766E] shrink-0" />
                  Free, private, no account needed.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
              <VoiceHotlineButton variant="header" />
              <button
                type="button"
                onClick={() => setMode(mode === "patient" ? "caregiver" : "patient")}
                className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#0F766E] hover:bg-[#115E59] text-white px-3.5 sm:px-4 py-2.5 text-[12.5px] sm:text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">{mode === "patient" ? "Safety Map" : "Simple Schedule"}</span>
                <span className="hidden sm:inline">{mode === "patient" ? "Back to Safety Map" : "Open Simple Schedule"}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyCaregiverSummary}
                className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-white border border-[#D6D3CD] hover:border-[#0F766E] text-[#1C1917] px-3.5 sm:px-4 py-2.5 text-[12.5px] sm:text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-4 w-4 shrink-0 text-[#0F766E]" />
                    <span className="sm:hidden">Copied</span>
                    <span className="hidden sm:inline">Copied Summary</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 shrink-0 text-[#0F766E]" />
                    <span className="sm:hidden">Share Summary</span>
                    <span className="hidden sm:inline">Share With Family</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("patient");
                  setTimeout(() => window.print(), 150);
                }}
                className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-white border border-[#D6D3CD] hover:border-[#1C1917] text-[#1C1917] px-3.5 sm:px-4 py-2.5 text-[12.5px] sm:text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">Print Card</span>
                <span className="hidden sm:inline">Print Fridge Card</span>
              </button>
            </div>
          </div>

          {/* Sleek Sample Switcher Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-2xl bg-white border border-[#E7E5E0] p-2 sm:p-1.5">
            <span className="px-2 sm:px-3 text-[12px] font-semibold text-[#78716C] shrink-0">
              Try a sample:
            </span>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap flex-1 gap-1.5">
              {PATIENT_SCENARIOS.map((sc) => {
                const isActive = activeScenarioId === sc.id;
                const dotColor =
                  sc.badgeTone === "critical" ? "bg-[#DC2626]" : "bg-[#D97706]";

                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleLoadScenario(sc.id)}
                    className={`min-h-[44px] sm:flex-1 sm:min-w-[175px] inline-flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-all cursor-pointer border ${
                      isActive
                        ? "bg-[#F0FDFA] border-[#0F766E] text-[#115E59]"
                        : "bg-[#FAF9F6] sm:bg-transparent border-[#E7E5E0] sm:border-transparent text-[#57534E] hover:bg-[#FAF9F6] hover:text-[#1C1917]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
                      <span className="text-[12.5px] font-semibold truncate">
                        {sc.label}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] font-medium text-[#78716C]">
                      {sc.medications.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Quiet 1-Line Status Strip */}
        {result && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1 text-[13px]">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[12px] font-semibold border whitespace-nowrap ${
                  result.overallSeverity === "CRITICAL"
                    ? "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]"
                    : result.overallSeverity === "CAUTION"
                    ? "bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]"
                    : "bg-[#F0FDFA] border-[#99F6E4] text-[#115E59]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    result.overallSeverity === "CRITICAL"
                      ? "bg-[#DC2626]"
                      : result.overallSeverity === "CAUTION"
                      ? "bg-[#D97706]"
                      : "bg-[#0F766E]"
                  }`}
                />
                {result.overallSeverity === "CRITICAL"
                  ? `${result.alerts.filter((a) => a.severity === "CRITICAL").length} Serious Conflict Found`
                  : result.overallSeverity === "CAUTION"
                  ? `${result.alerts.length} Caution Note`
                  : "All Clear (No Major Conflicts)"}
              </span>
              {activeScenario?.patientContext && (
                <span className="text-[#57534E] sm:truncate sm:max-w-2xl leading-snug">
                  {activeScenario.patientContext}
                </span>
              )}
              {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F766E]" />}
            </div>

            <div className="flex items-center gap-2 text-[12px] font-medium text-[#78716C] shrink-0">
              <span>{result.drugs.length} medicines</span>
              <span>·</span>
              <span className="text-[#0F766E] font-semibold">Verified with FDA & NIH data</span>
            </div>
          </div>
        )}

        {/* MAIN WORKSPACE: Patient Pictogram Mode OR Caregiver Clinical Mode */}
        {mode === "patient" && result ? (
          <PatientPictogramView
            result={result}
            initialLang={initialScheduleLang}
            onSwitchToCaregiver={() => setMode("caregiver")}
          />
        ) : (
          <div className="space-y-6">
            {/* Caregiver Quick Intake Bar (Patient Profile + Search + Voice + Paste Note + Photo Scan) */}
            <section className="clinical-card rounded-2xl p-4 sm:p-5 no-print space-y-3">
              {/* Compact Who Is This For Toggle (Track 04: Adult / Pregnant / Child) */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                  <span className="text-[12px] font-semibold text-[#78716C] shrink-0">Checking for:</span>
                  <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto rounded-full bg-[#F5F4F0] p-1 border border-[#E7E5E0]">
                    {(
                      [
                        { id: "adult", label: "Adult", Icon: User },
                        { id: "pregnant", label: "Pregnant", Icon: Baby },
                        { id: "child", label: "Child", Icon: Baby },
                      ] as const
                    ).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPatientProfile(id)}
                        className={`min-h-[38px] inline-flex items-center justify-center gap-1 rounded-full px-2 sm:px-3 py-1 text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          patientProfile === id
                            ? id === "adult"
                              ? "bg-white text-[#1C1917] shadow-2xs"
                              : "bg-[#0F766E] text-white shadow-2xs"
                            : "text-[#57534E] hover:text-[#1C1917]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowNoteParser((v) => !v)}
                  className="min-h-[38px] self-start sm:self-auto inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F766E] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  {showNoteParser ? "Hide note box" : "Paste clinic / family note"}
                </button>
              </div>

              {showNoteParser && (
                <div className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-3 space-y-2">
                  <textarea
                    rows={2}
                    value={clinicNote}
                    onChange={(e) => setClinicNote(e.target.value)}
                    placeholder='Paste a messy message (e.g., "6 months pregnant taking iron and levothyroxine, can I take ibuprofen?")'
                    className="w-full rounded-lg border border-[#D6D3CD] bg-white px-3 py-2 text-[13.5px] text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#0F766E]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const s = "6 months pregnant taking prenatal iron and levothyroxine, can I take ibuprofen?";
                          setClinicNote(s);
                          handleParseNote(s);
                        }}
                        className="rounded-full bg-white border border-[#D6D3CD] px-2.5 py-1 text-[11.5px] font-medium text-[#57534E] hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
                      >
                        Try pregnancy note
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const s = "7 year old child with fever, gave tylenol and asking about aspirin or nyquil";
                          setClinicNote(s);
                          handleParseNote(s);
                        }}
                        className="rounded-full bg-white border border-[#D6D3CD] px-2.5 py-1 text-[11.5px] font-medium text-[#57534E] hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
                      >
                        Try child fever note
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={isParsingNote || !clinicNote.trim()}
                      onClick={() => handleParseNote()}
                      className="rounded-full bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white px-4 py-1.5 text-[12.5px] font-semibold cursor-pointer"
                    >
                      {isParsingNote ? "Checking..." : "Extract & Check"}
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleAddManual} className="flex flex-col md:flex-row gap-2.5 sm:gap-3">
                <div className="flex-1 flex flex-col sm:flex-row gap-2 relative">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={newDrugName}
                      onFocus={() => setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                      onChange={(e) => {
                        setNewDrugName(e.target.value);
                        setShowSuggestions(true);
                      }}
                      placeholder="Search medicine (e.g., Warfarin, Tylenol)"
                      className="w-full min-h-[44px] rounded-xl border border-[#D6D3CD] bg-white px-3.5 py-2.5 text-[14px] text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#0F766E]"
                    />
                    {showSuggestions && suggestions.length > 0 && (
                      <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-xl bg-white border border-[#D6D3CD] shadow-lg overflow-hidden">
                        <div className="px-3.5 py-1.5 bg-[#FAF9F6] border-b border-[#E7E5E0] text-[11px] font-semibold text-[#78716C]">
                          Suggested Medications
                        </div>
                        {suggestions.map((s) => (
                          <button
                            key={s.name}
                            type="button"
                            onMouseDown={() => {
                              setNewDrugName(s.name);
                              if (s.strengths[0] && !newDrugDose) {
                                setNewDrugDose(s.strengths[0]);
                              }
                              setShowSuggestions(false);
                            }}
                            className="w-full min-h-[42px] text-left px-3.5 py-2 hover:bg-[#F0FDFA] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="text-[13.5px] font-semibold text-[#1C1917]">
                              {s.name}
                            </span>
                            {s.strengths[0] && (
                              <span className="text-[11.5px] text-[#78716C] truncate max-w-[140px]">
                                {s.strengths[0]}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <input
                    type="text"
                    value={newDrugDose}
                    onChange={(e) => setNewDrugDose(e.target.value)}
                    placeholder="Dose (optional)"
                    className="w-full sm:w-32 min-h-[44px] rounded-xl border border-[#D6D3CD] bg-white px-3 py-2.5 text-[14px] text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#0F766E]"
                  />
                </div>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="col-span-2 sm:col-span-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white px-4 py-2.5 text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    Add Medicine
                  </button>
                  <button
                    type="button"
                    onClick={handleVoiceInput}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isListening
                        ? "bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]"
                        : "bg-white border-[#D6D3CD] text-[#1C1917] hover:border-[#0F766E]"
                    }`}
                  >
                    {isListening ? <MicOff className="h-4 w-4 shrink-0" /> : <Mic className="h-4 w-4 shrink-0 text-[#0F766E]" />}
                    {isListening ? "Listening…" : "Speak"}
                  </button>
                  <label
                    title="Scans your label privately inside your browser. Photos are never uploaded."
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FAF9F6] border border-[#D6D3CD] hover:border-[#0F766E] px-3.5 py-2.5 text-[13px] font-semibold text-[#1C1917] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Camera className="h-4 w-4 shrink-0 text-[#0F766E]" />
                    <span>Scan Label</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePrescriptionUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </form>
              {ocrStatus && (
                <p className="mt-2.5 text-[12.5px] font-medium text-[#115E59] bg-[#F0FDFA] border border-[#99F6E4] rounded-lg px-3 py-2">
                  {ocrStatus}
                </p>
              )}
            </section>

            {/* Core 12-Col Bento Grid: Left = Interactive OTC Safety Graph, Right = Pinned FDA Evidence Decoder */}
            {result && (
              <div className="grid gap-5 lg:grid-cols-12 items-start">
                <div className="lg:col-span-7">
                  <OtcSafetyGraph
                    drugs={result.drugs}
                    alerts={result.alerts}
                    selectedAlertId={selectedAlert?.id ?? null}
                    onSelectAlert={setSelectedAlertId}
                    onToggleOtc={handleToggleOtc}
                    onRemoveDrug={handleRemoveDrug}
                    isLoading={isLoading}
                  />
                </div>

                {/* Pinned OpenFDA Clinical Evidence & Safety Floor Decoder */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="clinical-card rounded-2xl p-5">
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <h2 className="font-display text-[19px] font-semibold text-[#1C1917]">
                        Safety Guidance
                      </h2>
                      <span className="whitespace-nowrap shrink-0 text-[11.5px] font-semibold rounded-full bg-[#F0FDFA] border border-[#99F6E4] px-2.5 py-0.5 text-[#115E59]">
                        FDA Verified
                      </span>
                    </div>

                    {result.alerts.length === 0 ? (
                      <div className="rounded-2xl bg-[#F0FDFA] border border-[#99F6E4] p-4 flex items-center gap-3">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#99F6E4] text-[#0F766E]">
                          <CheckCircle2 className="h-5 w-5" />
                        </span>
                        <div>
                          <div className="font-display text-[15px] font-semibold text-[#115E59]">
                            No major conflicts found
                          </div>
                          <p className="text-[12.5px] text-[#0F766E] mt-0.5">
                            Tap Ibuprofen or NyQuil on the map to test a pharmacy mix-up.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {result.alerts.map((alert) => {
                          const isSelected = selectedAlert?.id === alert.id;
                          const isCrit = alert.severity === "CRITICAL";
                          const isSingleProfile = alert.drugIds[0] === alert.drugIds[1];
                          const drugA = result.drugs.find((d) => d.id === alert.drugIds[0]);
                          const drugB = result.drugs.find((d) => d.id === alert.drugIds[1]);
                          const risk = getRiskMeta(alert.title, alert.type);
                          const RiskIcon = risk.Icon;

                          return (
                            <div
                              key={alert.id}
                              onClick={() => setSelectedAlertId(alert.id)}
                              className={`rounded-2xl bg-white border transition-all cursor-pointer overflow-hidden ${
                                isSelected
                                  ? isCrit
                                    ? "border-[#FCA5A5] shadow-sm ring-2 ring-[#DC2626]/12"
                                    : "border-[#FCD34D] shadow-sm ring-2 ring-[#D97706]/12"
                                  : "border-[#E7E5E0] hover:border-[#D6D3CD]"
                              }`}
                            >
                              <div className="p-4 space-y-3">
                                {/* Visual Conflict Equation Strip (no orphan arrows!) */}
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF9F6] border border-[#E7E5E0] pr-1.5 p-0.5">
                                    <MedicineFormIcon
                                      form={detectMedicineForm(drugA?.normalizedName ?? alert.drugNames[0], drugA?.dose ?? "", Boolean(drugA?.isOtc))}
                                      tone={isCrit ? "red" : "amber"}
                                      size="sm"
                                    />
                                    <span className="text-[11.5px] font-semibold text-[#1C1917] max-w-[96px] truncate">
                                      {drugA?.rawName ?? alert.drugNames[0]}
                                    </span>
                                  </span>

                                  {!isSingleProfile && (
                                    <span className="inline-flex items-center gap-1 shrink-0">
                                      <Plus className="h-3 w-3 text-[#78716C] shrink-0" />
                                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF9F6] border border-[#E7E5E0] pr-1.5 p-0.5">
                                        <MedicineFormIcon
                                          form={detectMedicineForm(drugB?.normalizedName ?? alert.drugNames[1], drugB?.dose ?? "", Boolean(drugB?.isOtc))}
                                          tone={isCrit ? "red" : "amber"}
                                          size="sm"
                                        />
                                        <span className="text-[11.5px] font-semibold text-[#1C1917] max-w-[82px] truncate">
                                          {drugB?.rawName ?? alert.drugNames[1]}
                                        </span>
                                      </span>
                                    </span>
                                  )}

                                  <span className="inline-flex items-center gap-1 shrink-0">
                                    <ArrowRight className="h-3 w-3 text-[#A8A29E] shrink-0" />
                                    <span
                                      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[10.5px] font-bold ${
                                        isCrit
                                          ? "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                                          : "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                                      }`}
                                    >
                                      <RiskIcon className="h-3 w-3 shrink-0" />
                                      {risk.shortTag}
                                    </span>
                                  </span>
                                </div>

                                <div>
                                  <h3 className="font-display text-[15.5px] font-semibold text-[#1C1917] leading-snug">
                                    {alert.title}
                                  </h3>
                                  <p className="text-[13px] text-[#57534E] mt-1 leading-relaxed">
                                    {alert.plainExplanation}
                                  </p>
                                </div>
                              </div>

                              <div className="bg-[#FAF9F6] border-t border-[#E7E5E0] px-4 py-2.5 space-y-1.5">
                                <p className="text-[12.5px] text-[#1C1917] leading-snug">
                                  <span className="font-semibold">Next step: </span>
                                  <span className="text-[#44403C]">{alert.actionStep}</span>
                                </p>
                                <details
                                  onClick={(e) => e.stopPropagation()}
                                  className="group"
                                >
                                  <summary className="min-h-[34px] text-[12px] font-semibold text-[#0F766E] cursor-pointer list-none inline-flex items-center gap-1 hover:underline">
                                    Official FDA note
                                    <ChevronDown className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180" />
                                  </summary>
                                  <p className="mt-1.5 text-[11.5px] text-[#57534E] leading-relaxed">
                                    {alert.fdaCitation}
                                  </p>
                                </details>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Clean Pharmacist Prep Card (Replaces technical dev pipeline log in main view) */}
                  <div className="clinical-card rounded-2xl p-5">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="font-display text-[17px] font-semibold text-[#1C1917]">
                        Questions to Ask Your Pharmacist
                      </h3>
                      <button
                        type="button"
                        onClick={() => setMode("patient")}
                        className="min-h-[36px] inline-flex items-center text-[12.5px] font-semibold text-[#0F766E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Print card →
                      </button>
                    </div>
                    <ol className="space-y-2 list-decimal list-inside text-[13px] text-[#44403C] leading-relaxed">
                      {result.pharmacistQuestions.map((q, idx) => (
                        <li key={idx}>{q}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            )}

            {/* Plain-Language Medicine Breakdown & Official FDA Summaries */}
            {result && (
              <section className="clinical-card rounded-2xl p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-display text-[20px] font-semibold text-[#1C1917]">
                      Your Medicines in Plain English
                    </h2>
                    <p className="text-[13px] text-[#57534E]">
                      Active ingredients and official FDA guidance for every medicine on your list.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMode("patient")}
                    className="min-h-[38px] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F766E] hover:underline cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    Open Simple Visual Schedule →
                  </button>
                </div>

                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {result.drugs.map((drug) => {
                    const form = detectMedicineForm(drug.normalizedName, drug.dose, drug.isOtc);
                    const purpose = getPurposeMeta(drug.drugClass, drug.activeIngredients);
                    const PurposeIcon = purpose.Icon;
                    const hasCritical = result.alerts.some(
                      (a) => a.severity === "CRITICAL" && a.drugIds.includes(drug.id)
                    );

                    return (
                      <div
                        key={drug.id}
                        className="rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start gap-3">
                            <MedicineFormIcon
                              form={form}
                              tone={hasCritical ? "red" : "teal"}
                              size="md"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="text-[15px] font-bold text-[#1C1917] leading-snug truncate">
                                  {drug.normalizedName}
                                </div>
                                <span className="shrink-0 rounded-lg bg-white border border-[#E7E5E0] px-2 py-0.5 text-[11.5px] font-semibold text-[#1C1917]">
                                  {drug.dose}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${purpose.bg} ${purpose.color}`}>
                                  <PurposeIcon className="h-3 w-3" />
                                  {purpose.label}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E7E5E0] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                                  <Clock className="h-3 w-3 text-[#78716C]" />
                                  {drug.plainFrequency}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {drug.activeIngredients.map((ing) => (
                              <span
                                key={ing}
                                className="rounded-full bg-[#F0FDFA] border border-[#99F6E4] px-2.5 py-0.5 text-[11px] font-semibold text-[#115E59] capitalize"
                              >
                                {ing}
                              </span>
                            ))}
                            {drug.foodNutrientNote && (
                              <span
                                title={drug.foodNutrientNote.tip}
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                                  drug.foodNutrientNote.tone === "red"
                                    ? "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]"
                                    : drug.foodNutrientNote.tone === "amber"
                                    ? "bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]"
                                    : "bg-white border-[#E7E5E0] text-[#44403C]"
                                }`}
                              >
                                <Utensils className="h-2.5 w-2.5" />
                                {drug.foodNutrientNote.badge}
                              </span>
                            )}
                          </div>
                        </div>

                        {drug.activeRecall && (
                          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[11.5px] text-[#991B1B]">
                            <div className="flex items-center justify-between gap-2 font-bold">
                              <span>Active FDA Recall ({drug.activeRecall.classification})</span>
                              <span className="font-medium text-[#7F1D1D]">{drug.activeRecall.date}</span>
                            </div>
                            <p className="mt-1 text-[#7F1D1D] leading-snug line-clamp-2">
                              {drug.activeRecall.reason}
                            </p>
                            <a
                              href={drug.activeRecall.url}
                              target="_blank"
                              rel="noreferrer"
                              className="min-h-[32px] inline-flex items-center gap-1 mt-1 font-semibold text-[#991B1B] underline"
                            >
                              FDA Enforcement Notice <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </div>
                        )}

                        {(drug.fdaWarnings.boxedWarning || drug.fdaWarnings.interactionsSnippet) && (
                          <details className="rounded-xl bg-white border border-[#E7E5E0] px-3 py-1.5 text-[12px] text-[#57534E] group">
                            <summary className="min-h-[34px] cursor-pointer list-none flex items-center justify-between gap-2 font-semibold text-[12px] text-[#1C1917]">
                              <span>Official FDA warning</span>
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#78716C] transition-transform group-open:rotate-180" />
                            </summary>
                            <p className="mt-2 leading-relaxed">
                              {drug.fdaWarnings.boxedWarning ?? drug.fdaWarnings.interactionsSnippet}
                            </p>
                            {drug.fdaWarnings.sourceUrl && (
                              <a
                                href={drug.fdaWarnings.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 mt-1.5 text-[#0F766E] font-semibold hover:underline"
                              >
                                View FDA Label <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </details>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Public-Health Evidence, Cited Sources & Real-World Feasibility Drawer */}
        <section className="clinical-card rounded-2xl overflow-hidden no-print">
          <button
            type="button"
            onClick={() => setExpandedEvidence((v) => !v)}
            className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <BookOpen className="h-5 w-5 shrink-0 text-[#0F766E] mt-0.5 sm:mt-0" />
              <div className="min-w-0">
                <div className="font-display text-[15.5px] sm:text-[16px] font-semibold text-[#1C1917] leading-snug">
                  How ClearRx Works, Medical Sources & Clinical Testing
                </div>
                <div className="text-[12.5px] text-[#78716C] mt-0.5">
                  Backed by WHO, CDC, NIH & OpenFDA · Real-world rollout plan & safety verification details
                </div>
              </div>
            </div>
            {expandedEvidence ? (
              <ChevronUp className="h-5 w-5 shrink-0 text-[#78716C]" />
            ) : (
              <ChevronDown className="h-5 w-5 shrink-0 text-[#78716C]" />
            )}
          </button>

          {expandedEvidence && (
            <div className="px-5 pb-5 pt-3 border-t border-[#E7E5E0] space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                {CLINICAL_CITATIONS.map((c) => (
                  <div key={c.org} className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4">
                    <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#0F766E]">
                      {c.org}
                    </div>
                    <div className="font-display text-[14.5px] font-semibold text-[#1C1917] mt-1">
                      {c.title}
                    </div>
                    <p className="text-[12.5px] text-[#57534E] mt-1.5 leading-relaxed">
                      {c.stat}
                    </p>
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 mt-2 text-[12px] font-semibold text-[#0F766E] hover:underline"
                    >
                      Verify Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>

              {/* Real-World Obstacles & Clinic Rollout Plan */}
              <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="font-display text-[16px] font-semibold text-[#1C1917]">
                      Real-World Obstacles & $0 Clinic Rollout Plan
                    </h3>
                    <p className="text-[12px] text-[#78716C]">
                      Built around real public-health barriers and Brown Univ. SPH mentor feedback.
                    </p>
                  </div>
                  <span className="whitespace-nowrap rounded-full bg-[#F0FDFA] border border-[#99F6E4] px-2.5 py-0.5 text-[11px] font-semibold text-[#115E59]">
                    68/68 Safety Cases Verified
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {FEASIBILITY_OBSTACLES.map((item) => (
                    <div
                      key={item.obstacle}
                      className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-3.5 space-y-1.5"
                    >
                      <div className="font-display text-[14px] font-semibold text-[#1C1917]">
                        {item.obstacle}
                      </div>
                      <p className="text-[12px] text-[#991B1B]">
                        <span className="font-semibold">Obstacle: </span>
                        {item.risk}
                      </p>
                      <p className="text-[12.5px] text-[#44403C] leading-relaxed">
                        <span className="font-semibold text-[#0F766E]">Solution: </span>
                        {item.solution}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Subtle Phone Hotline & Medical Disclaimer Footer */}
        <footer className="text-center text-[12px] text-[#78716C] pb-6 space-y-1.5 px-1">
          <div className="leading-relaxed">
            No smartphone or internet? Call our US demo hotline:{" "}
            <a
              href={CLEARRX_HOTLINE_TEL}
              className="font-semibold text-[#0F766E] hover:underline whitespace-nowrap"
            >
              {CLEARRX_HOTLINE_DISPLAY}
            </a>{" "}
            (powered by Vapi, AssemblyAI Universal 3.6 Pro & Gemini Flash, grounded in live OpenFDA data).
          </div>
          <div>
            <strong>Medical Disclaimer:</strong> ClearRx is an educational medication-literacy and safety-prep tool designed to help patients and caregivers prepare better questions for licensed healthcare professionals. It does not provide medical advice or replace a doctor or pharmacist.
          </div>
        </footer>
      </main>
    </div>
  );
}
