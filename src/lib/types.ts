export type Severity = "SAFE" | "CAUTION" | "CRITICAL";

export type TimeSlot = "morning" | "midday" | "evening" | "bedtime";

export type PatientProfile = "adult" | "pregnant" | "child";

export type ScheduleLang = "en" | "es" | "fr" | "hi";

export interface FoodNutrientNote {
  badge: string;
  tip: string;
  tone: "teal" | "amber" | "red";
}

export interface MedicationInput {
  id: string;
  rawName: string;
  dose?: string;
  frequency?: string; // e.g., "Once daily", "BID", "With meals", "At bedtime", "PRN"
  isOtc?: boolean;
}

export interface DrugRecallInfo {
  classification: string;
  reason: string;
  date: string;
  recallingFirm: string;
  url: string;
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
  foodNutrientNote?: FoodNutrientNote;
  activeRecall?: DrugRecallInfo;
  fdaWarnings: {
    boxedWarning?: string;
    interactionsSnippet?: string;
    contraindicationsSnippet?: string;
    pregnancySnippet?: string;
    pediatricSnippet?: string;
    fullInteractionsText?: string;
    fullContraindicationsText?: string;
    fullPregnancyText?: string;
    fullPediatricText?: string;
    sourceUrl?: string;
    fetchedLive: boolean;
  };
}

export interface SafetyAlert {
  id: string;
  severity: Exclude<Severity, "SAFE">;
  type:
    | "INTERACTION"
    | "DUPLICATE_INGREDIENT"
    | "TIMING_CONFLICT"
    | "PREGNANCY_SAFETY"
    | "PEDIATRIC_SAFETY";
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
  patientProfile: PatientProfile;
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
  patientProfile: PatientProfile;
  patientContext: string;
  medications: MedicationInput[];
  suggestedOtcToTest: string[];
}
