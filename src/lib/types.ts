export type Severity = "SAFE" | "CAUTION" | "CRITICAL";

export type TimeSlot = "morning" | "midday" | "evening" | "bedtime";

export interface MedicationInput {
  id: string;
  rawName: string;
  dose?: string;
  frequency?: string; // e.g., "Once daily", "BID", "With meals", "At bedtime", "PRN"
  isOtc?: boolean;
}

export interface NormalizedDrug {
  id: string;
  rawName: string;
  normalizedName: string;
  rxcui: string | null;
  activeIngredients: string[]; // lowercase canonical generic ingredients
  drugClass: string;
  dose: string;
  frequency: string;
  plainFrequency: string;
  isOtc: boolean;
  fdaWarnings: {
    boxedWarning?: string;
    interactionsSnippet?: string;
    contraindicationsSnippet?: string;
    fullInteractionsText?: string;
    fullContraindicationsText?: string;
    sourceUrl?: string;
    fetchedLive: boolean;
  };
}

export interface SafetyAlert {
  id: string;
  severity: Exclude<Severity, "SAFE">;
  type: "INTERACTION" | "DUPLICATE_INGREDIENT" | "TIMING_CONFLICT";
  drugIds: [string, string];
  drugNames: [string, string];
  sharedOrConflictingIngredients: string[];
  title: string;
  plainExplanation: string;
  clinicalMechanism: string;
  actionStep: string;
  fdaCitation: string;
  source: "DETERMINISTIC_SAFETY_FLOOR" | "OPENFDA_LABEL";
}

export interface ScheduleItem {
  drugId: string;
  drugName: string;
  dose: string;
  slot: TimeSlot;
  pillsPerDose: number;
  withFood: "WITH_FOOD" | "EMPTY_STOMACH" | "ANY";
  simpleInstruction: string;
  spacingNote?: string;
  hasCriticalAlert: boolean;
}

export interface PipelineStep {
  step: string;
  status: "done" | "fallback";
  detail: string;
  durationMs: number;
}

export interface AnalysisResult {
  overallSeverity: Severity;
  drugs: NormalizedDrug[];
  alerts: SafetyAlert[];
  schedule: ScheduleItem[];
  pharmacistQuestions: string[];
  pipeline: PipelineStep[];
  analyzedAt: string;
}

export interface PatientScenario {
  id: string;
  label: string;
  subtitle: string;
  badge: string;
  badgeTone: "critical" | "caution" | "safe";
  patientContext: string;
  medications: MedicationInput[];
  suggestedOtcToTest: string[];
}
