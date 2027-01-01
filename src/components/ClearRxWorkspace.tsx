"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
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
  Trash2,
  User,
  Utensils,
  X,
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
import {
  CLEARRX_HOTLINE_DISPLAY,
  CLEARRX_HOTLINE_TEL,
  VoiceCopilotCommand,
  VoiceHotlineButton,
} from "@/components/VoiceHotlineButton";
import { VoiceCopilotOverlay } from "@/components/VoiceCopilotOverlay";
import {
  CLINICAL_CITATIONS,
  FEASIBILITY_OBSTACLES,
  PATIENT_SCENARIOS,
} from "@/lib/scenarios";
import {
  AnalysisResult,
  MedicationInput,
  PatientProfile,
  ScheduleLang,
} from "@/lib/types";

type GuideStep = 1 | 2 | 3;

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

const KNOWN_OTC_KEYWORDS = [
  "ibuprofen",
  "advil",
  "motrin",
  "naproxen",
  "aleve",
  "aspirin",
  "excedrin",
  "tylenol",
  "acetaminophen",
  "paracetamol",
  "nyquil",
  "dayquil",
  "tums",
  "calcium",
  "iron",
  "benadryl",
  "diphenhydramine",
  "omeprazole",
  "pepto",
  "mucinex",
  "robitussin",
  "sudafed",
  "claritin",
  "zyrtec",
  "allegra",
  "melatonin",
  "vitamin",
];

function isKnownOtcName(name: string): boolean {
  const lower = name.toLowerCase();
  return KNOWN_OTC_KEYWORDS.some((k) => lower.includes(k));
}

function computeMixSafetyScore(result: AnalysisResult): {
  score: number;
  label: string;
  tone: "red" | "amber" | "teal";
  breakdown: string;
} {
  const criticalCount = result.alerts.filter((a) => a.severity === "CRITICAL").length;
  const cautionCount = result.alerts.filter((a) => a.severity === "CAUTION").length;

  let score = 100 - criticalCount * 45 - cautionCount * 15;
  if (criticalCount > 0) {
    score = Math.min(score, 35);
    score = Math.max(score, 5);
  } else {
    score = Math.max(score, 40);
  }
  score = Math.min(100, score);

  const tone: "red" | "amber" | "teal" =
    criticalCount > 0 ? "red" : cautionCount > 0 ? "amber" : "teal";
  const label =
    tone === "red" ? "High Risk Mix" : tone === "amber" ? "Use Caution" : "Safe Mix";

  const parts: string[] = [];
  if (criticalCount > 0) parts.push(`${criticalCount} critical`);
  if (cautionCount > 0) parts.push(`${cautionCount} caution`);
  const breakdown =
    parts.length > 0
      ? `Mix Safety Score: ${score}/100 (${parts.join(", ")})`
      : "Mix Safety Score: 100/100 (no major conflicts found)";

  return { score, label, tone, breakdown };
}

const STEP_ITEMS: { id: GuideStep; short: string; label: string }[] = [
  { id: 1, short: "Add", label: "Add Medicines" },
  { id: 2, short: "Check", label: "Safety Check" },
  { id: 3, short: "Card", label: "Daily Card" },
];

export function ClearRxWorkspace() {
  const [step, setStep] = useState<GuideStep>(1);
  const [activeScenarioId, setActiveScenarioId] = useState<string>("custom");
  const [patientProfile, setPatientProfile] = useState<PatientProfile>("adult");
  const [profileSelected, setProfileSelected] = useState<boolean>(false);
  const [medications, setMedications] = useState<MedicationInput[]>([]);
  const drugInputRef = useRef<HTMLInputElement | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [expandedEvidence, setExpandedEvidence] = useState<boolean>(false);
  const [expandedStep2Details, setExpandedStep2Details] = useState<boolean>(false);
  const [isVoiceCallActive, setIsVoiceCallActive] = useState<boolean>(false);
  const [copilotTarget, setCopilotTarget] = useState<string | null>(null);
  const [copilotStatus, setCopilotStatus] = useState<string | null>(null);
  const [copilotNonce, setCopilotNonce] = useState<number>(0);
  const [expandQrSignal, setExpandQrSignal] = useState<number>(0);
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
      setProfileSelected(true);
    }
    if (modeParam === "patient") {
      setStep(3);
    }
    if (medsParam) {
      const parsed = medsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12);
      if (parsed.length > 0) {
        setActiveScenarioId("custom");
        setProfileSelected(true);
        setMedications(
          parsed.map((name, i) => ({
            id: `qr-${name.toLowerCase().replace(/\s+/g, "-")}-${i}`,
            rawName: name,
            isOtc: isKnownOtcName(name),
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

  const goToStep = (next: GuideStep) => {
    setStep(next);
    if (typeof window !== "undefined") {
      requestAnimationFrame(() => {
        window.scrollTo(0, 0);
      });
    }
  };

  const handleCopyCaregiverSummary = () => {
    if (!result || typeof navigator === "undefined" || !navigator.clipboard) return;
    const safety = computeMixSafetyScore(result);
    const profileLabel =
      result.patientProfile === "pregnant"
        ? "Pregnant"
        : result.patientProfile === "child"
        ? "Child"
        : "Adult";
    const lines: string[] = [
      `ClearRx Medication Safety Summary (${result.overallSeverity})`,
      `Checked For: ${profileLabel} | Mix Safety: ${safety.score}/100 (${safety.label})`,
      `Active Meds: ${result.drugs
        .map((d) => `${d.normalizedName} [${d.isOtc ? "OTC" : "Rx"}] (${d.dose})`)
        .join(", ")}`,
    ];
    if (result.alerts.length > 0) {
      lines.push(
        "Safety Alerts:",
        ...result.alerts.map((a) => `- [${a.severity}] ${a.title}: ${a.actionStep}`)
      );
    } else {
      lines.push("No major drug conflicts detected.");
    }
    const recalls = result.drugs.filter((d) => d.activeRecall);
    if (recalls.length > 0) {
      lines.push(
        "Active FDA Recall Notices:",
        ...recalls.map(
          (r) =>
            `- ${r.normalizedName} (${r.activeRecall?.classification}, ${r.activeRecall?.date}): ${r.activeRecall?.reason}`
        )
      );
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

  const handleSelectProfile = (nextProfile: PatientProfile) => {
    setPatientProfile(nextProfile);
    setProfileSelected(true);
    if (activeScenarioId !== "custom") {
      const sc = PATIENT_SCENARIOS.find((s) => s.id === activeScenarioId);
      if (sc && sc.patientProfile !== nextProfile) {
        setActiveScenarioId("custom");
      }
    }
    if (step === 1 && medications.length === 0) {
      requestAnimationFrame(() => {
        drugInputRef.current?.focus();
      });
    }
  };

  const handleLoadScenario = (scenarioId: string, jumpToResults = true) => {
    const sc = PATIENT_SCENARIOS.find((s) => s.id === scenarioId);
    if (!sc) return;
    setActiveScenarioId(sc.id);
    setPatientProfile(sc.patientProfile);
    setProfileSelected(true);
    setResult(null);
    setMedications(sc.medications);
    setOcrStatus(null);
    if (jumpToResults) {
      goToStep(2);
    }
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
        setProfileSelected(true);
        if (data.detectedProfile) setPatientProfile(data.detectedProfile);
        setMedications(data.medications);
        setShowNoteParser(false);
        setOcrStatus(
          `Found ${data.medications.length} medicine(s)${
            data.discoveredLiveCount
              ? ` (${data.discoveredLiveCount} verified live via NIH RxTerms)`
              : ""
          }${data.detectedProfile ? ` for ${data.detectedProfile}` : ""}. Opening your safety answer.`
        );
        goToStep(2);
      } else {
        setOcrStatus(
          "No known medicines recognized in that note. Try typing the name (e.g., Ibuprofen, Warfarin, Iron)."
        );
      }
    } catch {
      setOcrStatus("Could not read that note right now. Please type the medicine name above.");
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
    setProfileSelected(true);
    setMedications((prev) => [
      ...prev,
      {
        id: `med-${Date.now()}`,
        rawName: cleaned,
        dose: newDrugDose.trim() || undefined,
        isOtc: isKnownOtcName(cleaned),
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
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRec) {
      setOcrStatus(
        "Voice typing needs standard Chrome or Edge. You can also tap Call Voice above for free voice help."
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognitionRef.current = recognition;
      recognition.lang = "en-US";
      recognition.interimResults = false;
      setIsListening(true);
      setOcrStatus("Listening... say a medicine name (like Warfarin or Ibuprofen).");

      recognition.onresult = (event) => {
        const spoken = event.results[0]?.[0]?.transcript?.trim();
        if (spoken) {
          setNewDrugName(spoken);
          setShowSuggestions(true);
          setOcrStatus(`Heard "${spoken}". Tap Add to include it.`);
        }
      };
      recognition.onerror = (ev) => {
        setIsListening(false);
        const reason = ev?.error || "unavailable";
        setOcrStatus(
          reason === "not-allowed"
            ? "Microphone permission was blocked. Allow mic access or type the medicine name."
            : reason === "network"
            ? "Browser speech service could not connect. Try typing or tap Call Voice above."
            : `Voice capture ended (${reason}). Try again or type the medicine name.`
        );
      };
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch {
      setIsListening(false);
      setOcrStatus("Could not start microphone. Type the medicine name or tap Call Voice above.");
    }
  };

  // 100% On-Device Prescription Photo OCR via Tesseract.js WebAssembly -> Dynamic /api/parse-note (NIH RxTerms)
  const handlePrescriptionUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrStatus("Scanning label privately on your device (photo never leaves your browser)...");
    try {
      const Tesseract = await import("tesseract.js");
      const {
        data: { text },
      } = await Tesseract.recognize(file, "eng");

      const cleanedText = text.replace(/\s+/g, " ").trim();
      if (!cleanedText) {
        setOcrStatus("Could not read clear text from that photo. Try a sharper shot or type the name above.");
        return;
      }

      setOcrStatus("Matching medicine names live with NIH RxTerms...");
      const res = await fetch("/api/parse-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: cleanedText }),
      });
      if (!res.ok) throw new Error("Parse failed");

      const data = await res.json();
      const matched: MedicationInput[] = Array.isArray(data?.medications) ? data.medications : [];

      if (matched.length > 0) {
        setProfileSelected(true);
        if (data.detectedProfile) setPatientProfile(data.detectedProfile);

        // If user is still on a preloaded demo scenario, start fresh with their scanned bottle.
        // If user already built a custom list, merge cleanly so Bottle #2 adds to Bottle #1!
        const shouldMerge = activeScenarioId === "custom" && medications.length > 0;
        const tagged = matched.map((m, i) => ({
          ...m,
          id: `ocr-${m.rawName.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}-${i}`,
        }));

        if (shouldMerge) {
          setMedications((prev) => {
            const existing = new Set(prev.map((d) => d.rawName.toLowerCase()));
            const additions = tagged.filter((d) => !existing.has(d.rawName.toLowerCase()));
            return [...prev, ...additions];
          });
        } else {
          setMedications(tagged);
        }
        setActiveScenarioId("custom");

        const namesSummary = matched.map((m) => m.rawName).join(", ");
        const liveNote = data.discoveredLiveCount
          ? ` (${data.discoveredLiveCount} verified live via NIH RxTerms)`
          : "";
        setOcrStatus(
          `${shouldMerge ? "Added" : "Detected"} ${matched.length} medicine(s): ${namesSummary}${liveNote}. Opening your safety answer.`
        );
        goToStep(2);
      } else {
        const snippet = cleanedText.slice(0, 90);
        setOcrStatus(
          `Read "${snippet}...", no recognized medicine names matched yet. Type a name above to add it.`
        );
      }
    } catch {
      setOcrStatus("Could not scan that photo. You can type medicine names directly above.");
    } finally {
      // Allow re-uploading the exact same photo file to re-trigger onChange
      e.target.value = "";
    }
  };

  const triggerCopilotGuide = useCallback((targetId: string, statusText: string) => {
    setCopilotTarget(targetId);
    setCopilotStatus(statusText);
    setCopilotNonce((n) => n + 1);
  }, []);

  const handleVoiceCommand = useCallback(
    async (cmd: VoiceCopilotCommand) => {
      if (cmd.type === "check_meds") {
        const nextProfile: PatientProfile = cmd.patientProfile ?? patientProfile;
        setPatientProfile(nextProfile);
        setProfileSelected(true);
        setActiveScenarioId("custom");
        setResult(null);

        if (cmd.medications.length > 0) {
          const mapped: MedicationInput[] = cmd.medications.slice(0, 10).map((name, i) => ({
            id: `voice-${name.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}-${i}`,
            rawName: name,
            isOtc: isKnownOtcName(name),
          }));
          setMedications(mapped);
          triggerCopilotGuide(
            step === 1 ? `profile-${nextProfile}` : "step-2",
            `Checking ${mapped.length} medicine${mapped.length === 1 ? "" : "s"} (${nextProfile})...`
          );
          setTimeout(() => {
            triggerCopilotGuide("step-2", "Opening Safety Check");
            goToStep(2);
          }, 550);
          return;
        }

        if (cmd.note) {
          triggerCopilotGuide("step-2", "Reading spoken medicines...");
          try {
            const res = await fetch("/api/parse-note", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ note: cmd.note }),
            });
            if (res.ok) {
              const data = await res.json();
              if (Array.isArray(data?.medications) && data.medications.length > 0) {
                if (data.detectedProfile) setPatientProfile(data.detectedProfile);
                setMedications(data.medications);
                goToStep(2);
              }
            }
          } catch {
            // ignore parse error during live call
          }
        }
        return;
      }

      if (cmd.type === "navigate") {
        if (cmd.step !== 1 && medications.length === 0) return;
        const labels: Record<1 | 2 | 3, string> = {
          1: "Returning to Add Medicines",
          2: "Opening Safety Check",
          3: "Opening Daily Card",
        };
        triggerCopilotGuide(`step-${cmd.step}`, labels[cmd.step]);
        setTimeout(() => goToStep(cmd.step), 420);
        return;
      }

      if (cmd.type === "set_profile") {
        setPatientProfile(cmd.profile);
        setProfileSelected(true);
        triggerCopilotGuide(`profile-${cmd.profile}`, `Selected ${cmd.profile}`);
        return;
      }

      if (cmd.type === "set_lang") {
        const langNames: Record<ScheduleLang, string> = {
          en: "English",
          es: "Español",
          fr: "Français",
          hi: "हिन्दी",
        };
        setInitialScheduleLang(cmd.lang);
        if (medications.length > 0 && step !== 3) {
          goToStep(3);
        }
        setTimeout(() => {
          triggerCopilotGuide(`lang-${cmd.lang}`, `Switching card to ${langNames[cmd.lang]}`);
        }, 200);
        return;
      }

      if (cmd.type === "open_qr") {
        if (medications.length === 0) return;
        if (step !== 3) goToStep(3);
        setExpandQrSignal((n) => n + 1);
        setTimeout(() => {
          triggerCopilotGuide("btn-qr-handoff", "Opening QR Phone Handoff");
        }, 250);
        return;
      }

      if (cmd.type === "open_details") {
        if (medications.length === 0) return;
        if (step !== 2) goToStep(2);
        setExpandedStep2Details(true);
        setTimeout(() => {
          triggerCopilotGuide("btn-step2-details", "Opening FDA & Pharmacist Details");
        }, 250);
      }
    },
    [medications.length, patientProfile, step, triggerCopilotGuide]
  );

  const activeScenario = PATIENT_SCENARIOS.find((s) => s.id === activeScenarioId);
  const selectedAlert =
    result?.alerts.find((a) => a.id === selectedAlertId) ?? result?.alerts[0] ?? null;
  const criticalCount = result?.alerts.filter((a) => a.severity === "CRITICAL").length ?? 0;
  const mixSafety = result ? computeMixSafetyScore(result) : null;

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        step === 3 ? "bg-[#F7F5F0]" : "bg-[#FAF9F6]"
      }`}
    >
      {/* Calm, Uncluttered Sticky Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E7E5E0] no-print">
        <div className="max-w-[1260px] mx-auto px-3 sm:px-6 min-h-[54px] py-1.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => goToStep(1)}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0 cursor-pointer text-left"
          >
            <ClearRxLogo className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 shadow-xs" />
            <div className="leading-tight min-w-0">
              <span className="font-display text-[19px] sm:text-[21px] font-semibold tracking-[-0.02em] text-[#1C1917] whitespace-nowrap">
                Clear<span className="text-[#0F766E]">Rx</span>
              </span>
              <p className="text-[11px] font-medium text-[#78716C] hidden sm:block">
                Guided Medication Safety & Daily Pill Guide
              </p>
            </div>
          </button>

          <VoiceHotlineButton
            variant="header"
            onVoiceCommand={handleVoiceCommand}
            onCallStateChange={setIsVoiceCallActive}
          />
        </div>
      </header>

      <VoiceCopilotOverlay
        isCallActive={isVoiceCallActive}
        targetId={copilotTarget}
        statusText={copilotStatus}
        actionNonce={copilotNonce}
      />

      {/* Calm 3-Step Guided Progress Bar */}
      <nav
        aria-label="ClearRx steps"
        className="bg-white/80 border-b border-[#E7E5E0] no-print"
      >
        <div className="max-w-[1260px] mx-auto px-3 sm:px-6 py-1.5 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-2">
          {/* Left slot: Back button on Step 2 and Step 3 */}
          <div className="hidden md:flex items-center justify-start">
            {step === 2 && (
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E7E5E0] hover:border-[#0F766E] px-3 py-1 text-[12.5px] font-semibold text-[#44403C] cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                Edit Medicines
              </button>
            )}
            {step === 3 && (
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E7E5E0] hover:border-[#0F766E] px-3 py-1 text-[12.5px] font-semibold text-[#44403C] cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                Safety Check
              </button>
            )}
          </div>

          {/* Center slot: 3-Step Progress Pills (always centered) */}
          <div className="flex items-center justify-center gap-1 sm:gap-2">
            {STEP_ITEMS.map((item, idx) => {
              const isActive = step === item.id;
              const isDone = item.id < step && medications.length > 0;
              const canClick = item.id === 1 || medications.length > 0;

              return (
                <React.Fragment key={item.id}>
                  <button
                    type="button"
                    data-guide-target={`step-${item.id}`}
                    disabled={!canClick}
                    onClick={() => goToStep(item.id)}
                    className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 text-[12.5px] sm:text-[13px] font-semibold transition-all whitespace-nowrap border ${
                      isActive
                        ? "bg-[#0F766E] border-[#0F766E] text-white shadow-xs cursor-pointer"
                        : isDone
                        ? "bg-[#F0FDFA] border-[#99F6E4] text-[#115E59] hover:border-[#0F766E] cursor-pointer"
                        : canClick
                        ? "bg-white border-[#E7E5E0] text-[#57534E] hover:border-[#0F766E] hover:text-[#1C1917] cursor-pointer"
                        : "bg-[#FAF9F6] border-[#E7E5E0] text-[#A8A29E] cursor-not-allowed"
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : isDone
                          ? "bg-[#0F766E] text-white"
                          : "bg-[#F5F4F0] text-[#57534E]"
                      }`}
                    >
                      {isDone ? <Check className="h-3 w-3" /> : item.id}
                    </span>
                    <span className="sm:hidden">{item.short}</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                  {idx < STEP_ITEMS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="h-[1px] w-2.5 sm:w-6 bg-[#D6D3CD] shrink-0"
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Right slot: Copy Summary on desktop (and Back + Copy on mobile) */}
          <div
            className={
              step === 2 || step === 3
                ? "flex items-center justify-between md:justify-end gap-2"
                : "hidden md:flex items-center justify-end"
            }
          >
            {(step === 2 || step === 3) && (
              <>
                <button
                  type="button"
                  onClick={() => goToStep(step === 2 ? 1 : 2)}
                  className="md:hidden min-h-[34px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E7E5E0] hover:border-[#0F766E] px-3 py-1 text-[12.5px] font-semibold text-[#44403C] cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  {step === 2 ? "Edit Medicines" : "Safety Check"}
                </button>
                <button
                  type="button"
                  onClick={handleCopyCaregiverSummary}
                  className="min-h-[34px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E7E5E0] hover:border-[#0F766E] px-3 py-1 text-[12.5px] font-semibold text-[#44403C] cursor-pointer whitespace-nowrap"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                      Copy Summary
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main
        className={`w-full max-w-[1260px] mx-auto px-4 sm:px-6 flex-1 flex flex-col justify-start ${
          step === 1
            ? "pt-4 lg:pt-[max(1rem,calc((100vh-765px)/2))] pb-4 gap-5"
            : "pt-5 sm:pt-6 pb-6 gap-4"
        }`}
      >
        {/* ===============================================================
            STEP 1: CALM 2-COLUMN VIEWPORT-FIT SETUP (No Scroll on Desktop!)
           =============================================================== */}
        {step === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch no-print">
            {/* Left Column: Focused 2-Input Setup Card */}
            <section className="lg:col-span-7 clinical-card rounded-[24px] p-5 sm:p-6 space-y-5 flex flex-col justify-between">
              <div className="space-y-6">
                {/* 1A. Who is this for? */}
                <div
                  className={`rounded-2xl transition-all space-y-2.5 ${
                    !profileSelected
                      ? "bg-[#F0FDFA]/55 border border-[#99F6E4] p-3.5"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1C1917]">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                          profileSelected
                            ? "bg-[#0F766E] text-white"
                            : "bg-[#1C1917] text-white"
                        }`}
                      >
                        {profileSelected ? <Check className="h-3 w-3" /> : "1"}
                      </span>
                      <span>Who is this medicine check for?</span>
                    </label>
                    {!profileSelected ? (
                      <span className="inline-flex items-center rounded-full bg-[#0F766E] px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                        Start here
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 text-[10.5px] font-semibold text-[#115E59] capitalize">
                        <Check className="h-3 w-3" />
                        {patientProfile}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "adult", label: "Adult", hint: "Standard check", Icon: User },
                        { id: "pregnant", label: "Pregnant", hint: "Pregnancy risks", Icon: Baby },
                        { id: "child", label: "Child", hint: "Child safety", Icon: Baby },
                      ] as const
                    ).map(({ id, label, hint, Icon }) => {
                      const active = profileSelected && patientProfile === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-guide-target={`profile-${id}`}
                          onClick={() => handleSelectProfile(id)}
                          className={`min-h-[70px] flex flex-col items-center justify-center gap-1 rounded-2xl border p-2.5 transition-all cursor-pointer text-center ${
                            active
                              ? "bg-[#F0FDFA] border-[#0F766E] text-[#115E59] ring-2 ring-[#0F766E]/15"
                              : "bg-white border-[#E7E5E0] text-[#44403C] hover:border-[#0F766E]"
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? "text-[#0F766E]" : "text-[#78716C]"
                            }`}
                          />
                          <span className="text-[13px] font-semibold leading-tight">{label}</span>
                          <span className="hidden sm:block text-[10.5px] text-[#78716C]">{hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 1B. Add or paste medicines */}
                <div
                  className={`space-y-2.5 rounded-2xl transition-all ${
                    !profileSelected && medications.length === 0
                      ? "opacity-60 hover:opacity-100 focus-within:opacity-100 pt-1"
                      : profileSelected && medications.length === 0
                      ? "bg-[#F0FDFA]/45 border border-[#99F6E4] p-3.5"
                      : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1C1917]">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                          medications.length > 0
                            ? "bg-[#0F766E] text-white"
                            : profileSelected
                            ? "bg-[#1C1917] text-white"
                            : "bg-[#E7E5E0] text-[#57534E]"
                        }`}
                      >
                        {medications.length > 0 ? <Check className="h-3 w-3" /> : "2"}
                      </span>
                      <span>What medicines are being taken?</span>
                      {profileSelected && medications.length === 0 && (
                        <span className="inline-flex items-center rounded-full bg-[#0F766E] px-2 py-0.5 text-[10.5px] font-semibold text-white">
                          Next
                        </span>
                      )}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileSelected(true);
                        setShowNoteParser((v) => !v);
                      }}
                      className="min-h-[30px] inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0F766E] hover:underline cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" />
                      {showNoteParser ? "Hide note box" : "Paste clinic or WhatsApp note"}
                    </button>
                  </div>

                  {showNoteParser && (
                    <div className="rounded-2xl bg-[#FAF9F6] border border-[#E7E5E0] p-3 space-y-2">
                      <textarea
                        rows={2}
                        value={clinicNote}
                        onChange={(e) => setClinicNote(e.target.value)}
                        placeholder='Example: "6 months pregnant taking iron and levothyroxine, can I take ibuprofen?"'
                        className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 text-[13.5px] text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#0F766E]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const s =
                                "6 months pregnant taking prenatal iron and levothyroxine, can I take ibuprofen?";
                              setClinicNote(s);
                              handleParseNote(s);
                            }}
                            className="min-h-[30px] rounded-full bg-white border border-[#D6D3CD] px-2.5 py-0.5 text-[11px] font-medium text-[#57534E] hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
                          >
                            Try pregnancy note
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const s =
                                "7 year old child with fever, gave tylenol and asking about aspirin or nyquil";
                              setClinicNote(s);
                              handleParseNote(s);
                            }}
                            className="min-h-[30px] rounded-full bg-white border border-[#D6D3CD] px-2.5 py-0.5 text-[11px] font-medium text-[#57534E] hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
                          >
                            Try child fever note
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={isParsingNote || !clinicNote.trim()}
                          onClick={() => handleParseNote()}
                          className="min-h-[34px] rounded-full bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white px-3.5 py-1 text-[12px] font-semibold cursor-pointer"
                        >
                          {isParsingNote ? "Checking..." : "Read Note & Check"}
                        </button>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleAddManual} className="space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2 relative">
                      <div className="flex-1 relative">
                        <input
                          ref={drugInputRef}
                          type="text"
                          value={newDrugName}
                          onFocus={() => {
                            setProfileSelected(true);
                            setShowSuggestions(true);
                          }}
                          onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                          onChange={(e) => {
                            setNewDrugName(e.target.value);
                            setShowSuggestions(true);
                          }}
                          placeholder="Search medicine (e.g., Warfarin, Ibuprofen)"
                          className="w-full min-h-[42px] rounded-xl border border-[#D6D3CD] bg-white px-3.5 py-2 text-[14px] text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#0F766E]"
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
                                className="w-full min-h-[40px] text-left px-3.5 py-2 hover:bg-[#F0FDFA] transition-colors flex items-center justify-between gap-2 cursor-pointer"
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
                        className="w-full sm:w-32 min-h-[42px] rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 text-[13.5px] text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#0F766E]"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="submit"
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white px-3 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5 shrink-0" />
                        <span>Add</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleVoiceInput}
                        className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isListening
                            ? "bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]"
                            : "bg-white border-[#D6D3CD] text-[#1C1917] hover:border-[#0F766E]"
                        }`}
                      >
                        {isListening ? (
                          <MicOff className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Mic className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                        )}
                        <span>{isListening ? "Stop" : "Speak"}</span>
                      </button>
                      <label
                        title="Scans your label privately inside your browser. Photos are never uploaded."
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FAF9F6] border border-[#D6D3CD] hover:border-[#0F766E] px-3 py-1.5 text-[12.5px] font-semibold text-[#1C1917] cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <Camera className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                        <span className="sm:hidden">Photo</span>
                        <span className="hidden sm:inline">Scan Label</span>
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
                    <p className="text-[12px] font-medium text-[#115E59] bg-[#F0FDFA] border border-[#99F6E4] rounded-xl px-3 py-2">
                      {ocrStatus}
                    </p>
                  )}

                  {/* Clean Selected Medicines Queue */}
                  {medications.length > 0 && (
                    <div className="rounded-2xl bg-[#FAF9F6] border border-[#E7E5E0] p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-semibold text-[#57534E]">
                          On your list ({medications.length}):
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveScenarioId("custom");
                            setMedications([]);
                          }}
                          className="min-h-[26px] inline-flex items-center gap-1 text-[11px] font-semibold text-[#78716C] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Clear list
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {medications.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleRemoveDrug(m.id)}
                            title={`Remove ${m.rawName}`}
                            className="min-h-[32px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#D6D3CD] px-2.5 py-0.5 text-[12.5px] font-semibold text-[#1C1917] hover:border-[#DC2626] hover:text-[#991B1B] transition-colors cursor-pointer"
                          >
                            <span
                              className={`rounded px-1.5 py-0.2 text-[10px] font-bold ${
                                m.isOtc
                                  ? "bg-[#F0FDFA] text-[#0F766E]"
                                  : "bg-[#F5F4F0] text-[#57534E]"
                              }`}
                            >
                              {m.isOtc ? "OTC" : "Rx"}
                            </span>
                            <span>{m.rawName}</span>
                            {m.dose && (
                              <span className="text-[11px] font-medium text-[#78716C]">
                                {m.dose.replace(/\([^)]*\)/g, "").trim()}
                              </span>
                            )}
                            <X className="h-3 w-3 text-[#78716C] shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Single Unmistakable Primary Action */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  data-guide-target="btn-check-meds"
                  disabled={medications.length === 0}
                  onClick={() => goToStep(2)}
                  className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-45 disabled:cursor-not-allowed text-white px-6 py-2.5 text-[15px] font-semibold transition-all cursor-pointer shadow-sm ${
                    medications.length > 0 ? "ring-4 ring-[#0F766E]/15" : ""
                  }`}
                >
                  {medications.length > 0 ? (
                    <>
                      <span>
                        Check {medications.length}{" "}
                        {medications.length === 1 ? "Medicine" : "Medicines"}
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </>
                  ) : (
                    <>
                      <span>Add a medicine or tap an example to check</span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </>
                  )}
                </button>

                <p className="text-center text-[11.5px] text-[#78716C] flex items-center justify-center gap-1.5">
                  <HeartHandshake className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                  Checked live against official NIH & FDA databases. Zero data saved.
                </p>
              </div>
            </section>

            {/* Right Column: Editorial Welcome + 4 Instant 1-Click Auto-Load Examples */}
            <aside className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3.5 px-1">
                <img
                  src="/images/hero-clearrx.png"
                  alt="Caregiver and older adult organizing daily medicines"
                  width={88}
                  height={82}
                  className="hidden sm:block w-[88px] h-[82px] flex-none object-contain"
                />
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-[23px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#1C1917] leading-tight">
                    Let&apos;s check your medicines together.
                  </h1>
                  <p className="text-[13px] text-[#57534E] mt-1 leading-snug">
                    3 calm steps. Free, private, no account needed.
                  </p>
                </div>
              </div>

              <div className="rounded-[22px] bg-[#F5F4F0]/80 border border-[#E7E5E0] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2 px-0.5">
                  <div className="space-y-0.5">
                    <div className="text-[12px] font-bold text-[#0F766E]">
                      Quick Demo: 1-Click Auto-Load
                    </div>
                    <p className="text-[11.5px] text-[#57534E] leading-snug">
                      Want to test fast? Tap any real case below to auto-fill profile &amp; medicines.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {PATIENT_SCENARIOS.map((sc) => {
                    const isSelected = activeScenarioId === sc.id;
                    const dotColor =
                      sc.badgeTone === "critical" ? "bg-[#DC2626]" : "bg-[#D97706]";
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => handleLoadScenario(sc.id, false)}
                        className={`min-h-[62px] flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer group ${
                          isSelected
                            ? "bg-[#F0FDFA] border-[#0F766E] ring-2 ring-[#0F766E]/15"
                            : "bg-white border-[#E7E5E0] hover:border-[#0F766E]"
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1C1917] group-hover:text-[#0F766E]">
                            <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
                            <span>{sc.label}</span>
                          </div>
                          <p className="text-[11.5px] text-[#78716C] leading-snug">{sc.subtitle}</p>
                        </div>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            isSelected
                              ? "bg-[#0F766E] text-white"
                              : "bg-[#FAF9F6] border border-[#E7E5E0] text-[#57534E] group-hover:border-[#0F766E] group-hover:text-[#0F766E]"
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3 w-3" />
                              Loaded
                            </>
                          ) : (
                            <>
                              Auto-load
                              <ArrowRight className="h-3 w-3" />
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* ===============================================================
            STEP 2: FOCUSED SAFETY CHECK (Verdict + Map + Next Steps)
           =============================================================== */}
        {step === 2 && (
          <div className="space-y-4 sm:space-y-5">
            {isLoading && !result ? (
              <div className="clinical-card rounded-[24px] p-10 text-center space-y-2">
                <Loader2 className="h-7 w-7 animate-spin text-[#0F766E] mx-auto" />
                <p className="text-[14.5px] font-medium text-[#57534E]">
                  Checking your medicines against official FDA & NIH records...
                </p>
              </div>
            ) : result ? (
              <>
                <section
                  className={`rounded-[20px] border p-3.5 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    result.overallSeverity === "CRITICAL"
                      ? "bg-[#FEF2F2] border-[#FECACA]"
                      : result.overallSeverity === "CAUTION"
                      ? "bg-[#FFFBEB] border-[#FDE68A]"
                      : "bg-[#F0FDFA] border-[#99F6E4]"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {mixSafety && (
                      <div
                        title={mixSafety.breakdown}
                        className="relative h-[58px] w-[58px] shrink-0 flex items-center justify-center rounded-full bg-white shadow-xs"
                      >
                        <svg
                          viewBox="0 0 64 64"
                          className="h-[58px] w-[58px] -rotate-90"
                          role="img"
                          aria-label={mixSafety.breakdown}
                        >
                          <circle
                            cx="32"
                            cy="32"
                            r="26"
                            fill="none"
                            stroke={
                              mixSafety.tone === "red"
                                ? "#FEE2E2"
                                : mixSafety.tone === "amber"
                                ? "#FEF3C7"
                                : "#CCFBF1"
                            }
                            strokeWidth="6"
                          />
                          <circle
                            cx="32"
                            cy="32"
                            r="26"
                            fill="none"
                            stroke={
                              mixSafety.tone === "red"
                                ? "#DC2626"
                                : mixSafety.tone === "amber"
                                ? "#D97706"
                                : "#0F766E"
                            }
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeDasharray={2 * Math.PI * 26}
                            strokeDashoffset={2 * Math.PI * 26 * (1 - mixSafety.score / 100)}
                            className="transition-all duration-700 ease-out"
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                          <span
                            className={`text-[15px] font-bold tracking-tight ${
                              mixSafety.tone === "red"
                                ? "text-[#991B1B]"
                                : mixSafety.tone === "amber"
                                ? "text-[#92400E]"
                                : "text-[#115E59]"
                            }`}
                          >
                            {mixSafety.score}
                          </span>
                          <span className="text-[8.5px] font-semibold text-[#78716C] mt-0.5">
                            / 100
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="min-w-0">
                      <h1
                        className={`font-display text-[20px] sm:text-[23px] font-semibold leading-tight ${
                          result.overallSeverity === "CRITICAL"
                            ? "text-[#991B1B]"
                            : result.overallSeverity === "CAUTION"
                            ? "text-[#92400E]"
                            : "text-[#115E59]"
                        }`}
                      >
                        {result.overallSeverity === "CRITICAL"
                          ? `Hold on. ${criticalCount} serious warning${
                              criticalCount === 1 ? "" : "s"
                            } found.`
                          : result.overallSeverity === "CAUTION"
                          ? `${result.alerts.length} timing or caution note${
                              result.alerts.length === 1 ? "" : "s"
                            } to review.`
                          : "Looks clear. No major conflicts found."}
                      </h1>
                      <p className="text-[13px] text-[#44403C] mt-0.5 leading-snug">
                        {activeScenario?.patientContext ??
                          `Checked ${result.drugs.length} medicine(s) for ${result.patientProfile} safety with live FDA & NIH data.`}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className="min-h-[44px] w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-[#0F766E] hover:bg-[#115E59] text-white px-5 py-2.5 text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <span>Build My Daily Card</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                </section>

                {/* Core 12-Col Bento: Conflict Map + Safety Guidance */}
                <div className="grid gap-4 lg:grid-cols-12 items-start">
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

                  <div className="lg:col-span-5">
                    <div className="clinical-card rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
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
                        <div className="space-y-2.5 lg:max-h-[410px] lg:overflow-y-auto lg:pr-1">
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
                                <div className="p-3.5 space-y-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF9F6] border border-[#E7E5E0] pr-1.5 p-0.5">
                                      <MedicineFormIcon
                                        form={detectMedicineForm(
                                          drugA?.normalizedName ?? alert.drugNames[0],
                                          drugA?.dose ?? "",
                                          Boolean(drugA?.isOtc)
                                        )}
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
                                            form={detectMedicineForm(
                                              drugB?.normalizedName ?? alert.drugNames[1],
                                              drugB?.dose ?? "",
                                              Boolean(drugB?.isOtc)
                                            )}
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
                                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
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
                                    <h3 className="font-display text-[15px] font-semibold text-[#1C1917] leading-snug">
                                      {alert.title}
                                    </h3>
                                    <p className="text-[12.5px] text-[#57534E] mt-0.5 leading-snug">
                                      {alert.plainExplanation}
                                    </p>
                                  </div>
                                </div>

                                <div className="bg-[#FAF9F6] border-t border-[#E7E5E0] px-3.5 py-2 space-y-1">
                                  <p className="text-[12px] text-[#1C1917] leading-snug">
                                    <span className="font-semibold">Next step: </span>
                                    <span className="text-[#44403C]">{alert.actionStep}</span>
                                  </p>
                                  <details
                                    onClick={(e) => e.stopPropagation()}
                                    className="group"
                                  >
                                    <summary className="min-h-[28px] text-[11.5px] font-semibold text-[#0F766E] cursor-pointer list-none inline-flex items-center gap-1 hover:underline">
                                      Official FDA note
                                      <ChevronDown className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180" />
                                    </summary>
                                    <p className="mt-1 text-[11.5px] text-[#57534E] leading-relaxed">
                                      {alert.fdaCitation}
                                    </p>
                                  </details>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {mixSafety && (
                        <div
                          title={mixSafety.breakdown}
                          className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12px] ${
                            mixSafety.tone === "red"
                              ? "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]"
                              : mixSafety.tone === "amber"
                              ? "bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]"
                              : "bg-[#F0FDFA] border-[#99F6E4] text-[#115E59]"
                          }`}
                        >
                          <span className="font-semibold">
                            Mix Safety: {mixSafety.score}% · {mixSafety.label}
                          </span>
                          <span className="text-[11px] opacity-85 whitespace-nowrap">
                            {result.alerts.length === 0
                              ? "0 conflicts"
                              : `${result.alerts.length} alert${result.alerts.length === 1 ? "" : "s"}`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expandable Details Drawer: Pharmacist Questions, Plain-English Medicines & FDA Recalls */}
                <section className="clinical-card rounded-2xl overflow-hidden no-print">
                  <button
                    type="button"
                    data-guide-target="btn-step2-details"
                    onClick={() => setExpandedStep2Details((v) => !v)}
                    className="w-full min-h-[48px] px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <BookOpen className="h-4 w-4 text-[#0F766E] shrink-0" />
                      <span className="font-display text-[15px] font-semibold text-[#1C1917]">
                        Pharmacist Questions, Plain-English Medicines &amp; FDA Recalls
                      </span>
                      <span className="text-[12px] text-[#78716C]">
                        {result.pharmacistQuestions.length} questions · {result.drugs.length} medicines
                      </span>
                      {result.drugs.some((d) => d.activeRecall) && (
                        <span className="rounded-full bg-[#FEF2F2] border border-[#FECACA] px-2 py-0.5 text-[11px] font-bold text-[#991B1B]">
                          Active FDA Recall
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F766E] shrink-0">
                      <span className="hidden sm:inline">
                        {expandedStep2Details ? "Hide details" : "Expand"}
                      </span>
                      {expandedStep2Details ? (
                        <ChevronUp className="h-4 w-4 shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0" />
                      )}
                    </span>
                  </button>

                  {expandedStep2Details && (
                    <div className="border-t border-[#E7E5E0] p-4 sm:p-5 space-y-5 bg-[#FAF9F6]/60">
                      {/* Pharmacist Questions */}
                      <div className="rounded-2xl bg-white border border-[#E7E5E0] p-4 sm:p-5">
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <h3 className="font-display text-[17px] font-semibold text-[#1C1917]">
                            Questions to Ask Your Pharmacist
                          </h3>
                          <button
                            type="button"
                            onClick={() => goToStep(3)}
                            className="min-h-[34px] inline-flex items-center text-[12.5px] font-semibold text-[#0F766E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Open Daily Card →
                          </button>
                        </div>
                        <ol className="space-y-1.5 list-decimal list-inside text-[13px] text-[#44403C] leading-relaxed">
                          {result.pharmacistQuestions.map((q, idx) => (
                            <li key={idx}>{q}</li>
                          ))}
                        </ol>
                      </div>

                      {/* Plain-Language Medicine Breakdown & Official FDA Recalls */}
                      <div className="space-y-3">
                        <div>
                          <h2 className="font-display text-[18px] font-semibold text-[#1C1917]">
                            Your Medicines in Plain English
                          </h2>
                          <p className="text-[12.5px] text-[#57534E]">
                            Active ingredients, food tips, and live FDA recall checks for every item.
                          </p>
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
                                className="rounded-2xl border border-[#E7E5E0] bg-white p-4 flex flex-col justify-between gap-3"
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
                                        <span className="shrink-0 rounded-lg bg-[#FAF9F6] border border-[#E7E5E0] px-2 py-0.5 text-[11.5px] font-semibold text-[#1C1917]">
                                          {drug.dose}
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                        <span
                                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${purpose.bg} ${purpose.color}`}
                                        >
                                          <PurposeIcon className="h-3 w-3" />
                                          {purpose.label}
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F6] border border-[#E7E5E0] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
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
                                            : "bg-[#FAF9F6] border-[#E7E5E0] text-[#44403C]"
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
                                      <span className="font-medium text-[#7F1D1D]">
                                        {drug.activeRecall.date}
                                      </span>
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

                                {(drug.fdaWarnings.boxedWarning ||
                                  drug.fdaWarnings.interactionsSnippet) && (
                                  <details className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] px-3 py-1.5 text-[12px] text-[#57534E] group">
                                    <summary className="min-h-[34px] cursor-pointer list-none flex items-center justify-between gap-2 font-semibold text-[12px] text-[#1C1917]">
                                      <span>Official FDA warning</span>
                                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#78716C] transition-transform group-open:rotate-180" />
                                    </summary>
                                    <p className="mt-2 leading-relaxed">
                                      {drug.fdaWarnings.boxedWarning ??
                                        drug.fdaWarnings.interactionsSnippet}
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
                      </div>
                    </div>
                  )}
                </section>
              </>
            ) : (
              <div className="clinical-card rounded-[24px] p-8 text-center space-y-3">
                <p className="text-[15px] text-[#57534E]">
                  Add at least one medicine first to run a safety check.
                </p>
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-[#0F766E] text-white px-5 py-2.5 text-[14px] font-semibold cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Step 1
                </button>
              </div>
            )}
          </div>
        )}

        {/* ===============================================================
            STEP 3: SIMPLE TAKE-HOME CARD (Schedule, Audio, Alarms, QR)
           =============================================================== */}
        {step === 3 && result && (
          <div className="space-y-4">
            <PatientPictogramView
              result={result}
              initialLang={initialScheduleLang}
              onSwitchToCaregiver={() => goToStep(2)}
              expandHandoffSignal={expandQrSignal}
            />
          </div>
        )}

        {/* Public-Health Evidence, Cited Sources & Real-World Feasibility Drawer */}
        <section className="clinical-card rounded-2xl overflow-hidden no-print w-full max-w-[1260px] mx-auto">
          <button
            type="button"
            onClick={() => setExpandedEvidence((v) => !v)}
            className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="h-4 w-4 shrink-0 text-[#0F766E]" />
              <div className="min-w-0 flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-[14px] font-semibold text-[#1C1917] leading-snug">
                  How ClearRx Works, Medical Sources & Testing
                </span>
                <span className="text-[11.5px] text-[#78716C]">
                  WHO, CDC, NIH & OpenFDA · 77/77 verified
                </span>
              </div>
            </div>
            {expandedEvidence ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-[#78716C]" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-[#78716C]" />
            )}
          </button>

          {expandedEvidence && (
            <div className="px-5 pb-5 pt-3 border-t border-[#E7E5E0] space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                {CLINICAL_CITATIONS.map((c) => (
                  <div
                    key={c.org}
                    className="rounded-xl bg-[#FAF9F6] border border-[#E7E5E0] p-4"
                  >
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
                    77/77 Safety Cases Verified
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
      </main>

      <footer className="text-center text-[11.5px] text-[#78716C] py-3 border-t border-[#E7E5E0]/70 bg-white/50 px-4 mt-auto">
        <div className="max-w-[1260px] mx-auto leading-snug">
          Hotline:{" "}
          <a
            href={CLEARRX_HOTLINE_TEL}
            className="font-semibold text-[#0F766E] hover:underline whitespace-nowrap"
          >
            {CLEARRX_HOTLINE_DISPLAY}
          </a>{" "}
          (Vapi, AssemblyAI Universal 3.6 Pro & Gemini Flash) · Educational safety-prep tool, not medical advice. Confirm with a doctor or pharmacist.
        </div>
      </footer>
    </div>
  );
}
