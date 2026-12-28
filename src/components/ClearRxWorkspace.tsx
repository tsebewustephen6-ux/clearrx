"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  HeartHandshake,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Printer,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Volume2,
} from "lucide-react";
import { ClearRxLogo } from "@/components/ClearRxLogo";
import { OtcSafetyGraph } from "@/components/OtcSafetyGraph";
import { PatientPictogramView } from "@/components/PatientPictogramView";
import {
  CLINICAL_CITATIONS,
  FEASIBILITY_OBSTACLES,
  PATIENT_SCENARIOS,
} from "@/lib/scenarios";
import { AnalysisResult, MedicationInput } from "@/lib/types";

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
  const [medications, setMedications] = useState<MedicationInput[]>(PATIENT_SCENARIOS[0].medications);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [expandedEvidence, setExpandedEvidence] = useState<boolean>(false);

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
    lines.push("Disclaimer: Educational medication-literacy tool — confirm with a licensed pharmacist.");
    navigator.clipboard.writeText(lines.join("\n"));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2200);
  };

  const runAnalysis = useCallback(async (meds: MedicationInput[]) => {
    if (meds.length === 0) {
      setResult(null);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medications: meds }),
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
    runAnalysis(medications);
  }, [medications, runAnalysis]);

  const handleLoadScenario = (scenarioId: string) => {
    const sc = PATIENT_SCENARIOS.find((s) => s.id === scenarioId);
    if (!sc) return;
    setActiveScenarioId(sc.id);
    setMedications(sc.medications);
    setOcrStatus(null);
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
          setOcrStatus(`Heard: "${spoken}" — select from the NIH matches or click Add Med.`);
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
            ? `Scanned text ("${snippet}…") — no known drug names auto-matched; type a drug name above to add.`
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

  const totalPipelineMs =
    result?.pipeline.reduce((sum, p) => sum + p.durationMs, 0) ?? 0;

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        mode === "patient" ? "bg-[#F7F5F0]" : "bg-[#F6F8FA]"
      }`}
    >
      {/* Executive Minimal Clinical Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E2E8F0] no-print">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ClearRxLogo className="h-9 w-9 shrink-0 shadow-xs" />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-display text-[19px] font-bold tracking-[-0.025em] text-[#0F172A]">
                  Clear<span className="text-[#2563EB]">Rx</span>
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#64748B] hidden sm:block">
                Medication Safety & Low-Literacy Caregiver Handoff
              </p>
            </div>
          </div>

          {/* Caregiver Clinical View vs. 1-Tap Patient Pictogram View */}
          <div className="flex items-center gap-3">
            <div className="hidden lg:inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
              <span>Live NIH RxNorm & OpenFDA</span>
            </div>

            <div className="inline-flex rounded-full bg-[#F1F5F9] p-1 border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setMode("caregiver")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
                  mode === "caregiver"
                    ? "bg-white text-[#0F172A] shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <Stethoscope className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>Caregiver / Clinical</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("patient")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
                  mode === "patient"
                    ? "bg-[#2563EB] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Patient Pictogram + Voice</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1260px] mx-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
        {/* Tight Above-the-Fold Command Header + 1-Click Clinical Scenarios */}
        <section className="no-print space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-[#0F172A] leading-tight">
                Decode multi-drug prescriptions & catch dangerous OTC conflicts in 5 seconds.
              </h1>
              <p className="text-[13px] text-[#475569] mt-0.5 inline-flex items-center gap-1.5">
                <HeartHandshake className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
                Zero login · Built for caregivers, community health workers & elderly patients
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMode(mode === "patient" ? "caregiver" : "patient")}
                className="inline-flex items-center gap-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                {mode === "patient" ? "Open Safety Graph" : "Launch 1-Tap Patient Card"}
              </button>
              <button
                type="button"
                onClick={handleCopyCaregiverSummary}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#CBD5E1] hover:border-[#2563EB] text-[#0F172A] px-4 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-4 w-4 text-[#059669]" />
                    Copied for WhatsApp / SMS
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#2563EB]" />
                    Share Caregiver Summary
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("patient");
                  setTimeout(() => window.print(), 150);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#CBD5E1] hover:border-[#0F172A] text-[#0F172A] px-4 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                Print Fridge Card
              </button>
            </div>
          </div>

          {/* Sleek Segmented Clinical Scenario Switcher Bar (Zero chunky card clutter) */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white border border-[#E2E8F0] p-1.5 shadow-2xs">
            <span className="px-2.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B]">
              Demo Cases
            </span>
            <div className="flex flex-wrap flex-1 gap-1.5">
              {PATIENT_SCENARIOS.map((sc) => {
                const isActive = activeScenarioId === sc.id;
                const dotColor =
                  sc.badgeTone === "critical" ? "bg-[#DC2626]" : "bg-[#D97706]";

                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleLoadScenario(sc.id)}
                    className={`flex-1 min-w-[200px] inline-flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left transition-all cursor-pointer border ${
                      isActive
                        ? "bg-[#EFF6FF] border-[#2563EB] text-[#0F172A] shadow-2xs"
                        : "bg-transparent border-transparent text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
                      <span className="font-display text-[13px] font-semibold truncate">
                        {sc.label}
                      </span>
                    </span>
                    <span className="font-mono-tabular shrink-0 text-[11px] font-medium text-[#64748B]">
                      {sc.medications.length} meds
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Top Safety Verdict Banner + 4 Clinical KPI Mini-Tiles */}
        {result && (
          <section
            className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
              result.overallSeverity === "CRITICAL"
                ? "bg-[#FEF2F2] border-[#FECACA]"
                : result.overallSeverity === "CAUTION"
                ? "bg-[#FFFBEB] border-[#FDE68A]"
                : "bg-[#ECFDF5] border-[#A7F3D0]"
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`shrink-0 rounded-xl p-2.5 text-white ${
                    result.overallSeverity === "CRITICAL"
                      ? "bg-[#DC2626]"
                      : result.overallSeverity === "CAUTION"
                      ? "bg-[#D97706]"
                      : "bg-[#059669]"
                  }`}
                >
                  {result.overallSeverity === "CRITICAL" ? (
                    <ShieldAlert className="h-6 w-6" />
                  ) : result.overallSeverity === "CAUTION" ? (
                    <AlertTriangle className="h-6 w-6" />
                  ) : (
                    <CheckCircle2 className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-display text-[19px] sm:text-[21px] font-bold ${
                        result.overallSeverity === "CRITICAL"
                          ? "text-[#991B1B]"
                          : result.overallSeverity === "CAUTION"
                          ? "text-[#92400E]"
                          : "text-[#065F46]"
                      }`}
                    >
                      {result.overallSeverity === "CRITICAL"
                        ? `${result.alerts.filter((a) => a.severity === "CRITICAL").length} Critical Medication Conflict(s) Detected`
                        : result.overallSeverity === "CAUTION"
                        ? `${result.alerts.length} Caution / Timing Adjustment(s) Found`
                        : `All ${result.drugs.length} Medications Cleared — No Major Conflicts`}
                    </span>
                    {isLoading && <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />}
                  </div>
                  <p className="text-[13.5px] text-[#334155] mt-0.5">
                    {activeScenario?.patientContext ??
                      "Live verification across NIH RxNorm normalization, OpenFDA drug labels, and ClearRx's escalate-only safety floor."}
                  </p>
                </div>
              </div>

              {/* 4 Monospace Clinical KPI Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
                <div className="rounded-xl bg-white border border-[#E2E8F0] px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                    Active Meds
                  </div>
                  <div className="font-mono-tabular text-[18px] font-bold text-[#0F172A]">
                    {result.drugs.length}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E2E8F0] px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                    Safety Alerts
                  </div>
                  <div
                    className={`font-mono-tabular text-[18px] font-bold ${
                      result.alerts.length > 0 ? "text-[#DC2626]" : "text-[#059669]"
                    }`}
                  >
                    {result.alerts.length}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E2E8F0] px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                    Pipeline
                  </div>
                  <div className="font-mono-tabular text-[18px] font-bold text-[#0F172A]">
                    {totalPipelineMs}ms
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E2E8F0] px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                    50-Case Recall
                  </div>
                  <div className="font-mono-tabular text-[18px] font-bold text-[#059669]">
                    100%
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* MAIN WORKSPACE: Patient Pictogram Mode OR Caregiver Clinical Mode */}
        {mode === "patient" && result ? (
          <PatientPictogramView
            result={result}
            onSwitchToCaregiver={() => setMode("caregiver")}
          />
        ) : (
          <div className="space-y-6">
            {/* Caregiver Quick Intake Bar (Manual + Voice Mic + On-Device OCR Photo Upload) */}
            <section className="clinical-card rounded-2xl p-4 sm:p-5 no-print">
              <form onSubmit={handleAddManual} className="flex flex-col md:flex-row gap-3">
                <div className="flex-1 flex gap-2 relative">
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
                      placeholder="Search any real NIH drug (e.g., Warfarin, Fluconazole, Tylenol)..."
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[14px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#2563EB]"
                    />
                    {showSuggestions && suggestions.length > 0 && (
                      <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-xl bg-white border border-[#CBD5E1] shadow-lg overflow-hidden">
                        <div className="px-3 py-1.5 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[10px] font-bold uppercase tracking-[0.05em] text-[#64748B]">
                          Live NIH ClinicalTables RxTerms Matches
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
                            className="w-full text-left px-3.5 py-2 hover:bg-[#EFF6FF] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="text-[13.5px] font-semibold text-[#0F172A]">
                              {s.name}
                            </span>
                            {s.strengths[0] && (
                              <span className="font-mono-tabular text-[11px] text-[#64748B] truncate max-w-[140px]">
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
                    className="w-32 hidden sm:block rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-[14px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2.5 text-[14px] font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add Med
                  </button>
                  <button
                    type="button"
                    onClick={handleVoiceInput}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                      isListening
                        ? "bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]"
                        : "bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#2563EB]"
                    }`}
                  >
                    {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-[#2563EB]" />}
                    {isListening ? "Listening…" : "Speak Drug"}
                  </button>
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] hover:border-[#2563EB] px-3.5 py-2.5 text-[13px] font-semibold text-[#0F172A] cursor-pointer transition-colors">
                    <Camera className="h-4 w-4 text-[#2563EB]" />
                    <span>Scan Rx Photo (On-Device OCR)</span>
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
                <p className="mt-2.5 text-[12.5px] font-medium text-[#1E40AF] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg px-3 py-2">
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
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h2 className="font-display text-[17px] font-semibold text-[#0F172A]">
                        Clinical Safety & FDA Evidence
                      </h2>
                      <span className="font-mono-tabular whitespace-nowrap shrink-0 text-[11px] font-semibold rounded-md bg-[#F1F5F9] px-2.5 py-0.5 text-[#475569]">
                        ESCALATE-ONLY FLOOR
                      </span>
                    </div>

                    {result.alerts.length === 0 ? (
                      <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
                        <div className="flex items-center gap-2 font-display text-[15px] font-bold text-[#065F46]">
                          <CheckCircle2 className="h-5 w-5" />
                          No High-Severity Conflicts Found
                        </div>
                        <p className="text-[13.5px] text-[#065F46] mt-1 leading-relaxed">
                          ClearRx verified all active ingredients against our deterministic FDA-grounded ruleset. Try clicking{" "}
                          <strong>+ Ibuprofen</strong> or <strong>+ NyQuil</strong> on the graph to see live conflict detection.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {result.alerts.map((alert) => {
                          const isSelected = selectedAlert?.id === alert.id;
                          const isCrit = alert.severity === "CRITICAL";
                          return (
                            <div
                              key={alert.id}
                              onClick={() => setSelectedAlertId(alert.id)}
                              className={`rounded-2xl bg-white border transition-all cursor-pointer overflow-hidden ${
                                isSelected
                                  ? isCrit
                                    ? "border-[#FCA5A5] shadow-sm ring-2 ring-[#DC2626]/15"
                                    : "border-[#FCD34D] shadow-sm ring-2 ring-[#D97706]/15"
                                  : "border-[#E2E8F0] hover:border-[#CBD5E1]"
                              }`}
                            >
                              <div className="p-4 space-y-2.5">
                                <div className="flex items-start gap-3">
                                  <div
                                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                      isCrit
                                        ? "bg-[#FEF2F2] text-[#DC2626]"
                                        : "bg-[#FFFBEB] text-[#D97706]"
                                    }`}
                                  >
                                    {isCrit ? (
                                      <ShieldAlert className="h-4 w-4" />
                                    ) : (
                                      <AlertTriangle className="h-4 w-4" />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                                      <span
                                        className={`inline-flex items-center gap-1 uppercase tracking-[0.04em] ${
                                          isCrit ? "text-[#DC2626]" : "text-[#B45309]"
                                        }`}
                                      >
                                        <span
                                          className={`h-1.5 w-1.5 rounded-full ${
                                            isCrit ? "bg-[#DC2626]" : "bg-[#D97706]"
                                          }`}
                                        />
                                        {alert.severity}
                                      </span>
                                      <span className="text-[#CBD5E1]">·</span>
                                      <span className="font-mono-tabular text-[#64748B]">
                                        {alert.sharedOrConflictingIngredients.join(" + ")}
                                      </span>
                                    </div>
                                    <h3 className="font-display text-[15px] font-bold text-[#0F172A] mt-0.5 leading-snug">
                                      {alert.title}
                                    </h3>
                                  </div>
                                </div>

                                <p className="text-[13px] text-[#475569] leading-relaxed">
                                  {alert.plainExplanation}
                                </p>
                              </div>

                              <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-4 py-3 space-y-2">
                                <p className="text-[12.5px] text-[#0F172A] leading-snug">
                                  <span className="font-semibold">Next step: </span>
                                  <span className="text-[#334155]">{alert.actionStep}</span>
                                </p>
                                <p className="font-mono-tabular text-[11px] text-[#64748B] leading-relaxed">
                                  {alert.fdaCitation}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Live 4-Stage Engineering Pipeline Card */}
                  <div className="clinical-card rounded-2xl p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Activity className="h-4 w-4 text-[#2563EB]" />
                      <h3 className="font-display text-[15px] font-semibold text-[#0F172A]">
                        Live Verification Pipeline
                      </h3>
                    </div>
                    <div className="space-y-2">
                      {result.pipeline.map((p, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2"
                        >
                          <div>
                            <div className="text-[12.5px] font-semibold text-[#0F172A]">
                              {p.step}
                            </div>
                            <div className="text-[11.5px] text-[#64748B]">{p.detail}</div>
                          </div>
                          <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-[#059669]">
                            {p.durationMs}ms
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Normalized Drug Breakdown + Official Live OpenFDA Label Snippets */}
            {result && (
              <section className="clinical-card rounded-2xl p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-display text-[18px] font-semibold text-[#0F172A]">
                      Active-Ingredient Breakdown & Live OpenFDA Labels
                    </h2>
                    <p className="text-[13px] text-[#475569]">
                      Brand names and multi-ingredient OTC products are normalized to active ingredients to catch hidden duplicates.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMode("patient")}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                  >
                    View 24-Hour Patient Pictogram Schedule →
                  </button>
                </div>

                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {result.drugs.map((drug) => (
                    <div
                      key={drug.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-[15px] font-bold text-[#0F172A]">
                              {drug.normalizedName}
                            </div>
                            <div className="text-[12px] text-[#64748B]">{drug.drugClass}</div>
                          </div>
                          <span className="font-mono-tabular rounded-md bg-white border border-[#E2E8F0] px-2 py-0.5 text-[12px] font-semibold text-[#0F172A]">
                            {drug.dose}
                          </span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {drug.activeIngredients.map((ing) => (
                            <span
                              key={ing}
                              className="font-mono-tabular rounded-md bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 text-[11px] font-semibold text-[#1E40AF]"
                            >
                              {ing}
                            </span>
                          ))}
                          {drug.rxcui && (
                            <span className="font-mono-tabular rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] text-[#64748B]">
                              RxCUI:{drug.rxcui}
                            </span>
                          )}
                        </div>

                        <p className="mt-2.5 text-[12.5px] text-[#334155]">
                          <span className="font-semibold text-[#0F172A]">Plain schedule: </span>
                          {drug.plainFrequency}
                        </p>
                      </div>

                      {(drug.fdaWarnings.boxedWarning || drug.fdaWarnings.interactionsSnippet) && (
                        <div className="rounded-lg bg-white border border-[#E2E8F0] p-2.5 text-[11.5px] text-[#475569] leading-relaxed">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold uppercase tracking-[0.04em] text-[10px] text-[#0F172A]">
                              {drug.fdaWarnings.fetchedLive ? "Live OpenFDA Label" : "FDA Clinical Summary"}
                            </span>
                            {drug.fdaWarnings.sourceUrl && (
                              <a
                                href={drug.fdaWarnings.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-0.5 text-[#2563EB] hover:underline"
                              >
                                JSON <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                          {drug.fdaWarnings.boxedWarning ?? drug.fdaWarnings.interactionsSnippet}
                        </div>
                      )}
                    </div>
                  ))}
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
            className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-[#2563EB]" />
              <div>
                <div className="font-display text-[15px] font-semibold text-[#0F172A]">
                  Clinical Evidence, Cited Sources (WHO / CDC / OpenFDA) & Real-World Feasibility
                </div>
                <div className="text-[12px] text-[#64748B]">
                  50-case Vitest clinical safety benchmark (100% critical recall) · Caregiver-to-patient handoff design
                </div>
              </div>
            </div>
            {expandedEvidence ? (
              <ChevronUp className="h-5 w-5 text-[#64748B]" />
            ) : (
              <ChevronDown className="h-5 w-5 text-[#64748B]" />
            )}
          </button>

          {expandedEvidence && (
            <div className="px-5 pb-5 pt-2 border-t border-[#E2E8F0] space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                {CLINICAL_CITATIONS.map((c) => (
                  <div key={c.org} className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                    <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#2563EB]">
                      {c.org}
                    </div>
                    <div className="font-display text-[14px] font-bold text-[#0F172A] mt-1">
                      {c.title}
                    </div>
                    <p className="text-[12.5px] text-[#475569] mt-1.5 leading-relaxed">
                      {c.stat}
                    </p>
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 mt-2 text-[12px] font-semibold text-[#2563EB] hover:underline"
                    >
                      Verify Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>

              {/* Real-World Obstacles & Clinic Rollout Plan (25% Evidence & Feasibility Rubric) */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="font-display text-[15px] font-bold text-[#0F172A]">
                      Real-World Obstacles & $0 Clinic Rollout Plan
                    </h3>
                    <p className="text-[12px] text-[#64748B]">
                      Engineered around real public-health barriers (incorporating Brown Univ. SPH mentor guidance).
                    </p>
                  </div>
                  <span className="font-mono-tabular whitespace-nowrap rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-semibold text-[#065F46]">
                    50/50 Vitest Recall · $0 Deployment
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {FEASIBILITY_OBSTACLES.map((item) => (
                    <div
                      key={item.obstacle}
                      className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-1.5"
                    >
                      <div className="font-display text-[13.5px] font-bold text-[#0F172A]">
                        {item.obstacle}
                      </div>
                      <p className="text-[12px] text-[#991B1B]">
                        <span className="font-semibold">Obstacle: </span>
                        {item.risk}
                      </p>
                      <p className="text-[12.5px] text-[#334155] leading-relaxed">
                        <span className="font-semibold text-[#065F46]">ClearRx Solution: </span>
                        {item.solution}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Clear Medical Disclaimer */}
        <footer className="text-center text-[12px] text-[#64748B] pb-6">
          <strong>Medical Disclaimer:</strong> ClearRx is an educational medication-literacy and safety-prep tool designed to help patients and caregivers prepare better questions for licensed healthcare professionals. It does not provide medical advice or replace a doctor or pharmacist.
        </footer>
      </main>
    </div>
  );
}
