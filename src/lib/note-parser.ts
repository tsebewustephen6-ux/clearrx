import { KNOWN_DRUG_MAP } from "./fda";
import { MedicationInput, PatientProfile } from "./types";

export interface ParsedNoteResult {
  detectedProfile: PatientProfile | null;
  medications: MedicationInput[];
  discoveredLiveCount?: number;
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
  "loratadine",
  "cetirizine",
  "famotidine",
]);

// Common English words and prescription-bottle boilerplate skipped during dynamic NIH RxTerms discovery.
const STOP_WORDS = new Set([
  "about", "above", "aches", "active", "address", "adult", "adults", "advice",
  "after", "again", "allergy", "along", "always", "another", "answer", "anyone",
  "april", "arthritis", "asking", "asthma", "august", "avenue", "avoid", "bacteria",
  "batch", "because", "bedtime", "before", "better", "between", "black", "blood",
  "bottle", "bought", "brand", "brother", "cannot", "capsule", "capsules", "caution",
  "check", "checking", "chewable", "child", "children", "cholesterol", "chronic",
  "clear", "clinic", "coated", "common", "consult", "contains", "contents", "control",
  "cough", "could", "counter", "cream", "currently", "daily", "danger", "dangerous",
  "daughter", "december", "delayed", "depression", "diabetes", "directions", "dizzy",
  "doctor", "dosage", "doses", "double", "drops", "drugs", "during", "either",
  "elderly", "evening", "every", "evident", "expecting", "expires", "expiry",
  "extended", "extra", "family", "father", "february", "federal", "feeling", "fever",
  "first", "force", "friday", "fresh", "generic", "given", "grandma", "grandpa",
  "green", "headache", "health", "heart", "hello", "hospital", "hours", "hurts",
  "inactive", "infant", "infection", "ingredient", "ingredients", "inhaler", "inject",
  "injection", "instead", "january", "kidney", "kitchen", "label", "large", "later",
  "least", "leave", "leaves", "letter", "liquid", "liver", "lozenge", "march",
  "maternal", "maybe", "meals", "medical", "medication", "medications", "medicine",
  "medicines", "medium", "migraine", "might", "minor", "missed", "mixed", "mixing",
  "moderate", "monday", "month", "months", "morning", "mother", "mouth", "multi",
  "names", "nasal", "nausea", "needed", "neither", "never", "night", "normal",
  "nothing", "november", "number", "nurse", "obstetric", "october", "often", "ophthalmic",
  "orange", "original", "other", "ounces", "pains", "parent", "parents", "patch",
  "patient", "pediatric", "people", "pharmacist", "pharmacy", "phone", "physician",
  "pills", "please", "powder", "pregnant", "pregnancy", "prenatal", "prescribed",
  "prescription", "pressure", "print", "prohibits", "provider", "purchased", "quantity",
  "question", "reach", "really", "recently", "refill", "refills", "regular", "release",
  "relief", "right", "round", "safely", "safety", "saturday", "sealed", "second",
  "senior", "september", "serious", "severe", "should", "since", "single", "sister",
  "sleep", "small", "someone", "something", "sometimes", "spray", "started", "still",
  "stomach", "stopped", "store", "street", "strength", "strong", "sugar", "sunday",
  "support", "suspension", "swollen", "syringe", "syrup", "tablet", "tablets", "taking",
  "tamper", "temperature", "thank", "thanks", "their", "there", "these", "think",
  "those", "though", "throat", "through", "thursday", "thyroid", "times", "today",
  "toddler", "together", "tomorrow", "topical", "transfer", "trimester", "trying",
  "tuesday", "twice", "under", "unsafe", "until", "using", "usually", "virus",
  "vitamin", "walgreens", "walmart", "warning", "warnings", "water", "wednesday",
  "weeks", "weight", "where", "which", "while", "white", "whole", "within", "without",
  "worked", "working", "works", "worse", "would", "years", "yellow", "yesterday",
  // Short non-drug English nouns that sometimes share Rx brand nicknames in RxTerms
  "apple", "bread", "chair", "clean", "close", "color", "count", "drink", "drive",
  "earth", "empty", "enjoy", "equal", "exact", "focus", "front", "glass", "great",
  "group", "guide", "happy", "heavy", "house", "image", "issue", "items", "joint",
  "juice", "keep", "light", "lines", "local", "lower", "lunch", "major", "meals",
  "metal", "money", "music", "notes", "order", "paper", "parts", "peace", "photo",
  "place", "plant", "point", "power", "press", "price", "quick", "quiet", "ready",
  "saved", "scale", "score", "sense", "share", "sheet", "shelf", "short", "shown",
  "sides", "signs", "simple", "smart", "solid", "sound", "space", "speak", "speed",
  "spicy", "spoon", "stage", "start", "state", "steps", "still", "study", "sugar",
  "sweet", "table", "taste", "terms", "tests", "thing", "third", "three", "tight",
  "title", "total", "touch", "track", "treat", "truth", "turns", "types", "upper",
  "usage", "valid", "value", "visit", "voice", "watch", "whole", "woman", "women",
  "words", "world", "wrong", "young",
]);

// Strong pharmaceutical INN stem regex so uncommon real drugs are prioritized cleanly.
const DRUG_SUFFIX_REGEX =
  /(cillin|mycin|cycline|sartan|pril|olol|statin|prazole|tinib|zole|xaban|parin|tidine|setron|triptan|dipine|fibrate|gliptin|gliflozin|glutide|semide|thiazide|olone|sone|pine|done|idol|mine|zine|phylline|lukast|terol|profen|fenac|coxib|formin|parib|mab|vir|pam|lam)$/i;

/**
 * Deterministic, zero-hallucination clinical note & discharge-text parser.
 * Extracts patient profile (pregnant / child / adult), recognized medications, and doses
 * directly on the server with zero paid API dependency.
 */
export function parseMessyClinicalNote(rawNote: string): ParsedNoteResult {
  const text = rawNote.trim();
  const lower = text.toLowerCase();

  let detectedProfile: PatientProfile | null = null;
  if (
    /\b(pregnant|pregnancy|prenatal|trimester|expecting|weeks?\s+pregnant|obstetric|maternal)\b/i.test(
      lower
    )
  ) {
    detectedProfile = "pregnant";
  } else if (
    /\b(child|kid|toddler|baby|infant|pediatric|son|daughter|([0-9]|1[0-5])\s*(-?\s*)?(yo|yr|yrs|year|years)\s*old|months?\s+old)\b/i.test(
      lower
    )
  ) {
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

  const medications: MedicationInput[] = Array.from(foundKeys.entries()).map(
    ([, key], idx) => {
      const entry = KNOWN_DRUG_MAP[key];
      const doseMatch = new RegExp(
        `\\b${key}\\b\\s+(\\d+(?:\\.\\d+)?\\s*(?:mg|mcg|ml|g|meq))`,
        "i"
      ).exec(text);
      return {
        id: `note-${key}-${idx}`,
        rawName: key.charAt(0).toUpperCase() + key.slice(1),
        dose: doseMatch?.[1] ?? entry.defaultDose,
        frequency: entry.defaultFrequency,
        isOtc: OTC_KEYWORDS.has(key),
      };
    }
  );

  return { detectedProfile, medications, discoveredLiveCount: 0 };
}

function extractDoseAfterToken(text: string, token: string): string | undefined {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(
    `\\b${escaped}\\b[^\\n,;]{0,18}?(\\d+(?:\\.\\d+)?\\s*(?:mg|mcg|ml|g|meq|iu))`,
    "i"
  ).exec(text);
  return m?.[1];
}

function extractCandidateTokens(text: string, alreadyMatched: Set<string>): string[] {
  const matches = text.match(/\b[A-Za-z]{5,}\b/g) ?? [];
  const seen = new Set<string>();
  const priority: string[] = [];
  const fallback: string[] = [];

  for (const raw of matches) {
    const lower = raw.toLowerCase();
    if (seen.has(lower) || alreadyMatched.has(lower) || STOP_WORDS.has(lower)) continue;
    if (lower in KNOWN_DRUG_MAP) continue;
    seen.add(lower);

    const hasDose = Boolean(extractDoseAfterToken(text, raw));
    const hasDrugSuffix = DRUG_SUFFIX_REGEX.test(lower);
    const looksTitleOrCaps = raw[0] === raw[0].toUpperCase();

    if (hasDose || hasDrugSuffix) {
      priority.push(lower);
    } else if (looksTitleOrCaps || lower.length >= 7) {
      fallback.push(lower);
    }
  }

  return [...priority, ...fallback].slice(0, 10);
}

interface NihCandidateResult {
  token: string;
  canonicalName: string;
  defaultStrength?: string;
}

async function verifyTokenWithNihRxTerms(
  token: string,
  text: string,
  fetchImpl: typeof fetch
): Promise<NihCandidateResult | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const url = `https://clinicaltables.nlm.nih.gov/api/rxterms/v3/search?terms=${encodeURIComponent(
      token
    )}&ef=STRENGTHS_AND_FORMS&maxList=5`;
    const res = await fetchImpl(url, { signal: controller.signal, cache: "no-store" });
    if (!res.ok) return null;

    const data = await res.json();
    const names: string[] = Array.isArray(data?.[1]) ? data[1] : [];
    const strengthsList: string[][] = Array.isArray(data?.[2]?.STRENGTHS_AND_FORMS)
      ? data[2].STRENGTHS_AND_FORMS
      : [];

    const hasDoseContext = Boolean(extractDoseAfterToken(text, token));
    const hasDrugSuffix = DRUG_SUFFIX_REGEX.test(token);

    for (let i = 0; i < names.length; i++) {
      const displayName = names[i];
      // Strip "(Oral Pill)" etc. so we compare strictly against the real medication base name.
      const baseName = displayName.split("(")[0].trim();
      const baseLower = baseName.toLowerCase();

      const isExactBaseMatch = baseLower === token.toLowerCase();
      const isPrefixWordWithStrongSignal =
        (hasDoseContext || hasDrugSuffix) &&
        baseLower.startsWith(`${token.toLowerCase()} `);

      if (isExactBaseMatch || isPrefixWordWithStrongSignal) {
        const cleanDisplay = baseName
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(" ");
        return {
          token,
          canonicalName: cleanDisplay,
          defaultStrength: Array.isArray(strengthsList[i]) ? strengthsList[i][0] : undefined,
        };
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Dynamic clinical note & OCR label parser:
 * 1. Runs fast deterministic KNOWN_DRUG_MAP parsing (brands, combos, doses, pregnant/child profile).
 * 2. For any remaining candidate words, queries live NIH ClinicalTables RxTerms (free, zero API keys)
 *    to discover real FDA/NIH medications outside the curated map so they flow straight into OpenFDA
 *    cross-label interaction scanning and recall checking.
 */
export async function parseMessyClinicalNoteWithNih(
  rawNote: string,
  options?: { fetchImpl?: typeof fetch; enableLiveLookup?: boolean }
): Promise<ParsedNoteResult> {
  const base = parseMessyClinicalNote(rawNote);
  if (options?.enableLiveLookup === false) {
    return base;
  }

  const fetchImpl = options?.fetchImpl ?? fetch;
  const alreadyMatched = new Set(base.medications.map((m) => m.rawName.toLowerCase()));
  const candidates = extractCandidateTokens(rawNote, alreadyMatched);

  if (candidates.length === 0) {
    return base;
  }

  const verified = await Promise.all(
    candidates.map((token) => verifyTokenWithNihRxTerms(token, rawNote, fetchImpl))
  );

  const extraMeds: MedicationInput[] = [];
  const seenNames = new Set(alreadyMatched);

  for (const hit of verified) {
    if (!hit) continue;
    const lowerName = hit.canonicalName.toLowerCase();
    if (seenNames.has(lowerName)) continue;
    seenNames.add(lowerName);

    const parsedDose = extractDoseAfterToken(rawNote, hit.token);
    extraMeds.push({
      id: `nih-${hit.token}-${extraMeds.length}`,
      rawName: hit.canonicalName,
      dose: parsedDose ?? hit.defaultStrength,
      isOtc: OTC_KEYWORDS.has(hit.token) || OTC_KEYWORDS.has(lowerName),
    });
  }

  return {
    detectedProfile: base.detectedProfile,
    medications: [...base.medications, ...extraMeds],
    discoveredLiveCount: extraMeds.length,
  };
}
