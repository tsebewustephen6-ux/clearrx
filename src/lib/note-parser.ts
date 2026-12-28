import { KNOWN_DRUG_MAP } from "./fda";
import { MedicationInput, PatientProfile } from "./types";

export interface ParsedNoteResult {
  detectedProfile: PatientProfile | null;
  medications: MedicationInput[];
}

const OTC_KEYWORDS = new Set([
  "ibuprofen",
  "advil",
  "motrin",
  "naproxen",
  "aleve",
  "aspirin",
  "tylenol",
  "acetaminophen",
  "paracetamol",
  "nyquil",
  "dayquil",
  "excedrin",
  "tums",
  "calcium",
  "iron",
  "benadryl",
  "diphenhydramine",
  "omeprazole",
]);

/**
 * Deterministic, zero-hallucination clinical note & discharge-text parser.
 * Extracts patient profile (pregnant / child / adult), recognized medications, and doses
 * directly on the server with zero paid API dependency.
 */
export function parseMessyClinicalNote(rawNote: string): ParsedNoteResult {
  const text = rawNote.trim();
  const lower = text.toLowerCase();

  let detectedProfile: PatientProfile | null = null;
  if (/\b(pregnant|pregnancy|prenatal|trimester|expecting|weeks?\s+pregnant|obstetric|maternal)\b/i.test(lower)) {
    detectedProfile = "pregnant";
  } else if (/\b(child|kid|toddler|baby|infant|pediatric|son|daughter|([0-9]|1[0-5])\s*(-?\s*)?(yo|yr|yrs|year|years)\s*old|months?\s+old)\b/i.test(lower)) {
    detectedProfile = "child";
  } else if (/\b(adult|elderly|senior|grandma|grandpa|mother|father|parent)\b/i.test(lower)) {
    detectedProfile = "adult";
  }

  const foundKeys = new Map<string, string>(); // canonicalName -> matched raw key
  const keys = Object.keys(KNOWN_DRUG_MAP).sort((a, b) => b.length - a.length);

  for (const key of keys) {
    const regex = new RegExp(`\\b${key}\\b`, "i");
    if (regex.test(lower)) {
      const entry = KNOWN_DRUG_MAP[key];
      if (!foundKeys.has(entry.canonicalName)) {
        foundKeys.set(entry.canonicalName, key);
      }
    }
  }

  const medications: MedicationInput[] = Array.from(foundKeys.entries()).map(([canonical, key], idx) => {
    const entry = KNOWN_DRUG_MAP[key];
    // Look for an optional dose right after the drug keyword (e.g., "warfarin 5mg")
    const doseMatch = new RegExp(`\\b${key}\\b\\s+(\\d+(?:\\.\\d+)?\\s*(?:mg|mcg|ml|g|meq))`, "i").exec(text);
    return {
      id: `note-${key}-${idx}`,
      rawName: key.charAt(0).toUpperCase() + key.slice(1),
      dose: doseMatch?.[1] ?? entry.defaultDose,
      frequency: entry.defaultFrequency,
      isOtc: OTC_KEYWORDS.has(key),
    };
  });

  return { detectedProfile, medications };
}
