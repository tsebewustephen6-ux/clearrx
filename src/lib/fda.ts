import { DrugRecallInfo, FoodNutrientNote, MedicationInput, NormalizedDrug } from "./types";

interface KnownDrugEntry {
  canonicalName: string;
  activeIngredients: string[];
  drugClass: string;
  defaultDose: string;
  defaultFrequency: string;
  foodNutrientNote?: FoodNutrientNote;
  fdaFallbackWarning?: string;
  fdaFallbackInteraction?: string;
}

/**
 * Curated active-ingredient normalization dictionary for common brand, combination,
 * and OTC medications. Used alongside live NIH RxNorm normalization so multi-ingredient
 * brands (e.g., Percocet, NyQuil, Excedrin) always resolve accurately even if external APIs throttle.
 */
export const KNOWN_DRUG_MAP: Record<string, KnownDrugEntry> = {
  warfarin: {
    canonicalName: "Warfarin",
    activeIngredients: ["warfarin"],
    drugClass: "Anticoagulant (Blood Thinner)",
    defaultDose: "5 mg",
    defaultFrequency: "Once daily in the evening",
    foodNutrientNote: {
      badge: "Vitamin K steady",
      tip: "Eat a consistent amount of leafy greens (spinach, kale) each week. Sudden spikes can weaken Warfarin.",
      tone: "amber",
    },
    fdaFallbackWarning:
      "FDA Boxed Warning: Warfarin sodium can cause major or fatal bleeding. Perform regular INR monitoring.",
    fdaFallbackInteraction:
      "Concomitant use with NSAIDs (ibuprofen, naproxen), aspirin, or antiplatelets markedly increases serious GI bleeding risk.",
  },
  coumadin: {
    canonicalName: "Coumadin (Warfarin)",
    activeIngredients: ["warfarin"],
    drugClass: "Anticoagulant (Blood Thinner)",
    defaultDose: "5 mg",
    defaultFrequency: "Once daily in the evening",
    fdaFallbackWarning:
      "FDA Boxed Warning: Warfarin sodium can cause major or fatal bleeding.",
  },
  ibuprofen: {
    canonicalName: "Ibuprofen",
    activeIngredients: ["ibuprofen"],
    drugClass: "NSAID Pain Reliever",
    defaultDose: "400 mg",
    defaultFrequency: "As needed (PRN) with food",
    foodNutrientNote: {
      badge: "Take with food",
      tip: "Take with a meal or milk to help protect your stomach lining.",
      tone: "teal",
    },
    fdaFallbackWarning:
      "FDA Boxed Warning: NSAIDs cause increased risk of serious cardiovascular thrombotic events and serious GI bleeding/ulceration.",
  },
  advil: {
    canonicalName: "Advil (Ibuprofen)",
    activeIngredients: ["ibuprofen"],
    drugClass: "NSAID Pain Reliever",
    defaultDose: "200 mg",
    defaultFrequency: "As needed with food",
  },
  motrin: {
    canonicalName: "Motrin (Ibuprofen)",
    activeIngredients: ["ibuprofen"],
    drugClass: "NSAID Pain Reliever",
    defaultDose: "400 mg",
    defaultFrequency: "As needed with food",
  },
  naproxen: {
    canonicalName: "Naproxen",
    activeIngredients: ["naproxen"],
    drugClass: "NSAID Pain Reliever",
    defaultDose: "500 mg",
    defaultFrequency: "Twice daily (BID) with food",
    fdaFallbackWarning:
      "FDA Boxed Warning: NSAIDs increase risk of serious GI bleeding and cardiovascular events.",
  },
  aleve: {
    canonicalName: "Aleve (Naproxen)",
    activeIngredients: ["naproxen"],
    drugClass: "NSAID Pain Reliever",
    defaultDose: "220 mg",
    defaultFrequency: "Every 12 hours with food",
  },
  aspirin: {
    canonicalName: "Aspirin",
    activeIngredients: ["aspirin"],
    drugClass: "Antiplatelet / NSAID",
    defaultDose: "81 mg",
    defaultFrequency: "Once daily in the morning",
    fdaFallbackInteraction:
      "Increases bleeding risk when combined with anticoagulants (warfarin, apixaban) or other NSAIDs.",
  },
  percocet: {
    canonicalName: "Percocet (Oxycodone / Acetaminophen)",
    activeIngredients: ["oxycodone", "acetaminophen"],
    drugClass: "Opioid + Acetaminophen Analgesic",
    defaultDose: "5 mg / 325 mg",
    defaultFrequency: "Every 6 hours as needed for pain",
    fdaFallbackWarning:
      "FDA Boxed Warning: Contains Acetaminophen, which is linked to acute liver failure if daily intake exceeds 4,000 mg.",
  },
  vicodin: {
    canonicalName: "Vicodin (Hydrocodone / Acetaminophen)",
    activeIngredients: ["hydrocodone", "acetaminophen"],
    drugClass: "Opioid + Acetaminophen Analgesic",
    defaultDose: "5 mg / 300 mg",
    defaultFrequency: "Every 6 hours as needed",
    fdaFallbackWarning:
      "FDA Boxed Warning: Hepatotoxicity risk from Acetaminophen; avoid combining with other acetaminophen-containing drugs.",
  },
  tylenol: {
    canonicalName: "Tylenol Extra Strength (Acetaminophen)",
    activeIngredients: ["acetaminophen"],
    drugClass: "Analgesic / Antipyretic",
    defaultDose: "500 mg",
    defaultFrequency: "Every 6 hours as needed",
    fdaFallbackWarning:
      "FDA Liver Warning: Severe liver damage may occur if you take more than 4,000 mg of acetaminophen in 24 hours or take with other drugs containing acetaminophen.",
  },
  acetaminophen: {
    canonicalName: "Acetaminophen",
    activeIngredients: ["acetaminophen"],
    drugClass: "Analgesic / Antipyretic",
    defaultDose: "500 mg",
    defaultFrequency: "Every 6 hours as needed",
    fdaFallbackWarning:
      "FDA Liver Warning: Do not combine with other products containing acetaminophen/paracetamol.",
  },
  paracetamol: {
    canonicalName: "Paracetamol (Acetaminophen)",
    activeIngredients: ["acetaminophen"],
    drugClass: "Analgesic / Antipyretic",
    defaultDose: "500 mg",
    defaultFrequency: "Every 6 hours as needed",
  },
  nyquil: {
    canonicalName: "NyQuil Cold & Flu",
    activeIngredients: ["acetaminophen", "dextromethorphan", "doxylamine"],
    drugClass: "Multi-Symptom OTC Cold Medicine",
    defaultDose: "30 mL (650 mg Acetaminophen)",
    defaultFrequency: "At bedtime as needed",
    fdaFallbackWarning:
      "Contains Acetaminophen (650 mg per dose) and Dextromethorphan. Do not use with other acetaminophen products or serotonergic antidepressants without medical guidance.",
  },
  dayquil: {
    canonicalName: "DayQuil Cold & Flu",
    activeIngredients: ["acetaminophen", "dextromethorphan", "phenylephrine"],
    drugClass: "Multi-Symptom OTC Cold Medicine",
    defaultDose: "2 LiquiCaps",
    defaultFrequency: "Every 4 hours as needed",
  },
  excedrin: {
    canonicalName: "Excedrin Extra Strength",
    activeIngredients: ["acetaminophen", "aspirin", "caffeine"],
    drugClass: "Combination Pain Reliever",
    defaultDose: "2 tablets",
    defaultFrequency: "Every 6 hours as needed",
  },
  lisinopril: {
    canonicalName: "Lisinopril",
    activeIngredients: ["lisinopril"],
    drugClass: "ACE Inhibitor (Blood Pressure)",
    defaultDose: "10 mg",
    defaultFrequency: "Once daily in the morning",
    fdaFallbackInteraction:
      "Coadministration with potassium supplements or spironolactone can cause hyperkalemia; NSAIDs may reduce antihypertensive effect and impair renal function.",
  },
  spironolactone: {
    canonicalName: "Spironolactone",
    activeIngredients: ["spironolactone"],
    drugClass: "Potassium-Sparing Diuretic",
    defaultDose: "25 mg",
    defaultFrequency: "Once daily in the morning",
    fdaFallbackInteraction:
      "Monitor serum potassium closely when combined with ACE inhibitors (lisinopril) or ARBs (losartan).",
  },
  metformin: {
    canonicalName: "Metformin",
    activeIngredients: ["metformin"],
    drugClass: "Antidiabetic (Biguanide)",
    defaultDose: "500 mg",
    defaultFrequency: "Twice daily (BID) with meals",
    foodNutrientNote: {
      badge: "With meal · Check B12",
      tip: "Take with food to reduce stomach upset. Long-term use can lower Vitamin B12 levels.",
      tone: "amber",
    },
    fdaFallbackWarning:
      "FDA Boxed Warning: Lactic acidosis is a rare but serious complication; take with meals to reduce stomach upset.",
  },
  atorvastatin: {
    canonicalName: "Atorvastatin",
    activeIngredients: ["atorvastatin"],
    drugClass: "Statin (Cholesterol)",
    defaultDose: "20 mg",
    defaultFrequency: "Once daily at bedtime",
  },
  simvastatin: {
    canonicalName: "Simvastatin",
    activeIngredients: ["simvastatin"],
    drugClass: "Statin (Cholesterol)",
    defaultDose: "40 mg",
    defaultFrequency: "Once daily at bedtime",
    foodNutrientNote: {
      badge: "Avoid grapefruit",
      tip: "Grapefruit juice raises Simvastatin blood levels and increases muscle-injury risk.",
      tone: "red",
    },
    fdaFallbackInteraction:
      "Strong CYP3A4 inhibitors (clarithromycin, erythromycin) are contraindicated due to severe rhabdomyolysis risk.",
  },
  clarithromycin: {
    canonicalName: "Clarithromycin",
    activeIngredients: ["clarithromycin"],
    drugClass: "Macrolide Antibiotic",
    defaultDose: "500 mg",
    defaultFrequency: "Twice daily (BID)",
  },
  sertraline: {
    canonicalName: "Sertraline (Zoloft)",
    activeIngredients: ["sertraline"],
    drugClass: "SSRI Antidepressant",
    defaultDose: "50 mg",
    defaultFrequency: "Once daily in the morning",
    fdaFallbackInteraction:
      "Combining with other serotonergic agents (tramadol, dextromethorphan, MAOIs) increases risk of potentially life-threatening Serotonin Syndrome.",
  },
  fluoxetine: {
    canonicalName: "Fluoxetine (Prozac)",
    activeIngredients: ["fluoxetine"],
    drugClass: "SSRI Antidepressant",
    defaultDose: "20 mg",
    defaultFrequency: "Once daily in the morning",
  },
  tramadol: {
    canonicalName: "Tramadol",
    activeIngredients: ["tramadol"],
    drugClass: "Opioid Analgesic",
    defaultDose: "50 mg",
    defaultFrequency: "Every 6 hours as needed",
    fdaFallbackWarning:
      "Increases risk of Serotonin Syndrome and seizures when combined with SSRIs/SNRIs.",
  },
  clopidogrel: {
    canonicalName: "Clopidogrel (Plavix)",
    activeIngredients: ["clopidogrel"],
    drugClass: "Antiplatelet",
    defaultDose: "75 mg",
    defaultFrequency: "Once daily in the morning",
    fdaFallbackWarning:
      "FDA Boxed Warning: Avoid concomitant use with omeprazole or esomeprazole, which significantly reduce clopidogrel's antiplatelet activity.",
  },
  omeprazole: {
    canonicalName: "Omeprazole (Prilosec)",
    activeIngredients: ["omeprazole"],
    drugClass: "Proton Pump Inhibitor (Acid Reflux)",
    defaultDose: "20 mg",
    defaultFrequency: "Once daily before breakfast",
  },
  sildenafil: {
    canonicalName: "Sildenafil",
    activeIngredients: ["sildenafil"],
    drugClass: "PDE5 Inhibitor",
    defaultDose: "50 mg",
    defaultFrequency: "As needed",
    fdaFallbackInteraction:
      "Contraindicated with organic nitrates (nitroglycerin, isosorbide) due to severe, potentially fatal drop in blood pressure.",
  },
  nitroglycerin: {
    canonicalName: "Nitroglycerin",
    activeIngredients: ["nitroglycerin"],
    drugClass: "Nitrate Vasodilator",
    defaultDose: "0.4 mg",
    defaultFrequency: "As needed for chest pain",
  },
  levothyroxine: {
    canonicalName: "Levothyroxine",
    activeIngredients: ["levothyroxine"],
    drugClass: "Thyroid Hormone",
    defaultDose: "50 mcg",
    defaultFrequency: "Once daily on an empty stomach (30-60 min before breakfast)",
    foodNutrientNote: {
      badge: "Skip milk / iron 4 hrs",
      tip: "Dairy, calcium, iron, and coffee block absorption. Keep 4 hours apart.",
      tone: "amber",
    },
    fdaFallbackInteraction:
      "Calcium carbonate, iron supplements, and antacids bind levothyroxine in the gut and block absorption. Separate by at least 4 hours.",
  },
  tums: {
    canonicalName: "Tums (Calcium Carbonate Antacid)",
    activeIngredients: ["calcium carbonate"],
    drugClass: "OTC Antacid / Calcium",
    defaultDose: "1000 mg",
    defaultFrequency: "As needed after meals",
  },
  calcium: {
    canonicalName: "Calcium Carbonate",
    activeIngredients: ["calcium carbonate"],
    drugClass: "Mineral Supplement / Antacid",
    defaultDose: "600 mg",
    defaultFrequency: "Once daily with lunch",
  },
  iron: {
    canonicalName: "Ferrous Sulfate (Iron)",
    activeIngredients: ["iron"],
    drugClass: "Iron Supplement",
    defaultDose: "325 mg",
    defaultFrequency: "Once daily at midday",
    foodNutrientNote: {
      badge: "Vitamin C helps · Skip milk",
      tip: "Orange juice / Vitamin C boosts iron absorption. Milk and antacids block it.",
      tone: "teal",
    },
  },
  ciprofloxacin: {
    canonicalName: "Ciprofloxacin",
    activeIngredients: ["ciprofloxacin"],
    drugClass: "Fluoroquinolone Antibiotic",
    defaultDose: "500 mg",
    defaultFrequency: "Twice daily (BID)",
    foodNutrientNote: {
      badge: "Avoid milk / yogurt 2 hrs",
      tip: "Calcium-rich dairy products sharply reduce how much antibiotic enters your blood.",
      tone: "amber",
    },
    fdaFallbackInteraction:
      "Antacids containing calcium, magnesium, or aluminum and iron supplements dramatically reduce ciprofloxacin absorption.",
  },
  apixaban: {
    canonicalName: "Apixaban (Eliquis)",
    activeIngredients: ["apixaban"],
    drugClass: "Direct Oral Anticoagulant (Blood Thinner)",
    defaultDose: "5 mg",
    defaultFrequency: "Twice daily (BID)",
    fdaFallbackWarning:
      "FDA Boxed Warning: Increases bleeding risk, especially when combined with NSAIDs or antiplatelets.",
  },
  amoxicillin: {
    canonicalName: "Amoxicillin",
    activeIngredients: ["amoxicillin"],
    drugClass: "Penicillin Antibiotic",
    defaultDose: "500 mg",
    defaultFrequency: "Three times daily (TID)",
  },
  losartan: {
    canonicalName: "Losartan",
    activeIngredients: ["losartan"],
    drugClass: "ARB (Blood Pressure)",
    defaultDose: "50 mg",
    defaultFrequency: "Once daily in the morning",
  },
  amlodipine: {
    canonicalName: "Amlodipine",
    activeIngredients: ["amlodipine"],
    drugClass: "Calcium Channel Blocker (Blood Pressure)",
    defaultDose: "5 mg",
    defaultFrequency: "Once daily in the morning",
  },
  potassium: {
    canonicalName: "Potassium Chloride",
    activeIngredients: ["potassium"],
    drugClass: "Electrolyte Supplement",
    defaultDose: "20 mEq",
    defaultFrequency: "Once daily with food",
  },
  digoxin: {
    canonicalName: "Digoxin",
    activeIngredients: ["digoxin"],
    drugClass: "Cardiac Glycoside",
    defaultDose: "0.125 mg",
    defaultFrequency: "Once daily in the morning",
  },
  amiodarone: {
    canonicalName: "Amiodarone",
    activeIngredients: ["amiodarone"],
    drugClass: "Antiarrhythmic",
    defaultDose: "200 mg",
    defaultFrequency: "Once daily",
  },
  lithium: {
    canonicalName: "Lithium",
    activeIngredients: ["lithium"],
    drugClass: "Mood Stabilizer",
    defaultDose: "300 mg",
    defaultFrequency: "Twice daily (BID) with food",
  },
  methotrexate: {
    canonicalName: "Methotrexate",
    activeIngredients: ["methotrexate"],
    drugClass: "Immunosuppressant / DMARD",
    defaultDose: "15 mg",
    defaultFrequency: "Once WEEKLY",
  },
  diphenhydramine: {
    canonicalName: "Benadryl (Diphenhydramine)",
    activeIngredients: ["diphenhydramine"],
    drugClass: "Sedating Antihistamine (OTC)",
    defaultDose: "25 mg",
    defaultFrequency: "At bedtime as needed",
  },
  benadryl: {
    canonicalName: "Benadryl (Diphenhydramine)",
    activeIngredients: ["diphenhydramine"],
    drugClass: "Sedating Antihistamine (OTC)",
    defaultDose: "25 mg",
    defaultFrequency: "At bedtime as needed",
  },
};

export function decodeMedicalShorthand(freq?: string): string {
  if (!freq) return "Once a day";
  const f = freq.trim();
  const upper = f.toUpperCase();
  if (upper.includes("BID") || upper.includes("TWICE")) return "2 times a day (morning & evening)";
  if (upper.includes("TID") || upper.includes("THREE")) return "3 times a day (morning, midday & evening)";
  if (upper.includes("QID") || upper.includes("FOUR")) return "4 times a day";
  if (upper.includes("QHS") || upper.includes("BEDTIME")) return "Once a day at bedtime";
  if (upper.includes("PRN") || upper.includes("AS NEEDED")) return "Only when needed";
  if (upper.includes("WEEKLY")) return "Once a week (NOT daily)";
  if (upper.includes("EMPTY STOMACH")) return "Once every morning before eating";
  if (upper.includes("MORNING")) return "Once every morning";
  if (upper.includes("EVENING")) return "Once every evening";
  return f;
}

function cleanLookupKey(rawName: string): string {
  return rawName
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/\b\d+(\.\d+)?\s*(mg|mcg|ml|g|meq|%)\b/gi, "")
    .replace(/[^a-z\s]/g, " ")
    .trim()
    .split(/\s+/)[0] || rawName.toLowerCase().trim();
}

function findKnownEntry(rawName: string): KnownDrugEntry | null {
  const lower = rawName.toLowerCase();
  for (const [key, entry] of Object.entries(KNOWN_DRUG_MAP)) {
    if (lower.includes(key)) {
      return entry;
    }
  }
  const firstWord = cleanLookupKey(rawName);
  return KNOWN_DRUG_MAP[firstWord] ?? null;
}

async function fetchWithTimeout(url: string, timeoutMs = 4000): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    return res.ok ? res : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Live NIH RxNorm normalization (Note: only name/RxCUI/active-ingredient lookup;
 * NIH discontinued its interaction endpoint in 2024, so interactions use OpenFDA + our Safety Floor).
 */
async function lookupRxNorm(drugQuery: string): Promise<{ rxcui: string | null; ingredients: string[] }> {
  const encoded = encodeURIComponent(drugQuery);
  const res = await fetchWithTimeout(
    `https://rxnav.nlm.nih.gov/REST/rxcui.json?name=${encoded}&search=2`,
    3500
  );
  if (!res) return { rxcui: null, ingredients: [] };

  try {
    const data = await res.json();
    const rxcui: string | null = data?.idGroup?.rxnormId?.[0] ?? null;
    if (!rxcui) return { rxcui: null, ingredients: [] };

    const relRes = await fetchWithTimeout(
      `https://rxnav.nlm.nih.gov/REST/rxcui/${rxcui}/related.json?tty=IN`,
      3500
    );
    if (!relRes) return { rxcui, ingredients: [] };

    const relData = await relRes.json();
    const groups = relData?.relatedGroup?.conceptGroup ?? [];
    const ingredients: string[] = [];
    for (const group of groups) {
      for (const prop of group?.conceptProperties ?? []) {
        if (prop?.name) ingredients.push(String(prop.name).toLowerCase());
      }
    }
    return { rxcui, ingredients };
  } catch {
    return { rxcui: null, ingredients: [] };
  }
}

/**
 * Live OpenFDA Official Drug Labeling API lookup.
 */
async function lookupOpenFdaLabel(
  ingredientOrName: string
): Promise<{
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
}> {
  const cleanTerm = ingredientOrName.replace(/[^a-zA-Z0-9\s-]/g, "").trim();
  const encodedTerm = encodeURIComponent(`"${cleanTerm}"`);
  const url = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:${encodedTerm}+OR+openfda.brand_name:${encodedTerm}&limit=1`;
  const res = await fetchWithTimeout(url, 4500);
  if (!res) return { fetchedLive: false };

  try {
    const data = await res.json();
    const label = data?.results?.[0];
    if (!label) return { fetchedLive: false };

    const trim = (arr?: string[]) =>
      arr?.[0] ? arr[0].replace(/\s+/g, " ").trim().slice(0, 340) + (arr[0].length > 340 ? "…" : "") : undefined;

    const fullText = (arr?: string[], max = 18000) =>
      arr?.length ? arr.join(" ").replace(/\s+/g, " ").trim().slice(0, max) : undefined;

    const rawPregnancy = label.pregnancy ?? label.pregnancy_or_breast_feeding;

    return {
      boxedWarning: trim(label.boxed_warning),
      interactionsSnippet: trim(label.drug_interactions),
      contraindicationsSnippet: trim(label.contraindications),
      pregnancySnippet: trim(rawPregnancy),
      pediatricSnippet: trim(label.pediatric_use),
      fullInteractionsText: fullText(label.drug_interactions),
      fullContraindicationsText: fullText(label.contraindications),
      fullPregnancyText: fullText(rawPregnancy, 4000),
      fullPediatricText: fullText(label.pediatric_use, 4000),
      sourceUrl: `https://api.fda.gov/drug/label.json?search=openfda.generic_name:${encodedTerm}&limit=1`,
      fetchedLive: true,
    };
  } catch {
    return { fetchedLive: false };
  }
}

/**
 * Live OpenFDA Enforcement API recall lookup (100% free, no API key required).
 * Flags active Class I / Class II ongoing drug recalls.
 */
async function lookupOpenFdaRecall(ingredient: string): Promise<DrugRecallInfo | undefined> {
  const cleanTerm = ingredient.replace(/[^a-zA-Z0-9\s-]/g, "").trim();
  if (cleanTerm.length < 4) return undefined;
  const encodedTerm = encodeURIComponent(`"${cleanTerm}"`);
  const url = `https://api.fda.gov/drug/enforcement.json?search=product_description:${encodedTerm}+AND+status:"Ongoing"&sort=recall_initiation_date:desc&limit=1`;
  const res = await fetchWithTimeout(url, 3800);
  if (!res) return undefined;

  try {
    const data = await res.json();
    const rec = data?.results?.[0];
    if (!rec) return undefined;
    const cls = String(rec.classification || "");
    if (!cls.includes("Class I") && !cls.includes("Class II")) return undefined;

    const rawDate = String(rec.recall_initiation_date || "");
    const dateFmt =
      rawDate.length === 8
        ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
        : rawDate;

    return {
      classification: cls,
      reason: String(rec.reason_for_recall || "Active FDA enforcement recall.").trim().slice(0, 220),
      date: dateFmt,
      recallingFirm: String(rec.recalling_firm || "Manufacturer").trim(),
      url: `https://api.fda.gov/drug/enforcement.json?search=product_description:${encodedTerm}+AND+status:"Ongoing"&limit=1`,
    };
  } catch {
    return undefined;
  }
}

export async function normalizeAndEnrichDrug(
  input: MedicationInput,
  options: { liveApi?: boolean } = { liveApi: true }
): Promise<NormalizedDrug> {
  const known = findKnownEntry(input.rawName);
  const baseQuery = known?.activeIngredients[0] ?? cleanLookupKey(input.rawName);

  let rxcui: string | null = null;
  let liveIngredients: string[] = [];
  let activeRecall: DrugRecallInfo | undefined;
  let fdaData: NormalizedDrug["fdaWarnings"] = {
    boxedWarning: known?.fdaFallbackWarning,
    interactionsSnippet: known?.fdaFallbackInteraction,
    fetchedLive: false,
  };

  if (options.liveApi !== false) {
    const [rx, fda, recall] = await Promise.all([
      lookupRxNorm(cleanLookupKey(input.rawName)),
      lookupOpenFdaLabel(baseQuery),
      lookupOpenFdaRecall(baseQuery),
    ]);
    rxcui = rx.rxcui;
    liveIngredients = rx.ingredients;
    activeRecall = recall;
    if (fda.fetchedLive) {
      fdaData = {
        boxedWarning: fda.boxedWarning ?? known?.fdaFallbackWarning,
        interactionsSnippet: fda.interactionsSnippet ?? known?.fdaFallbackInteraction,
        contraindicationsSnippet: fda.contraindicationsSnippet,
        pregnancySnippet: fda.pregnancySnippet,
        pediatricSnippet: fda.pediatricSnippet,
        fullInteractionsText: fda.fullInteractionsText,
        fullContraindicationsText: fda.fullContraindicationsText,
        fullPregnancyText: fda.fullPregnancyText,
        fullPediatricText: fda.fullPediatricText,
        sourceUrl: fda.sourceUrl,
        fetchedLive: true,
      };
    }
  }

  const activeIngredients = Array.from(
    new Set(
      (known?.activeIngredients?.length ? known.activeIngredients : liveIngredients.length ? liveIngredients : [baseQuery]).map(
        (x) => x.toLowerCase().trim()
      )
    )
  );

  const frequency = input.frequency?.trim() || known?.defaultFrequency || "Once daily";

  return {
    id: input.id,
    rawName: input.rawName,
    normalizedName: known?.canonicalName ?? input.rawName.trim(),
    rxcui,
    activeIngredients,
    drugClass: known?.drugClass ?? (input.isOtc ? "Over-the-Counter (OTC)" : "Prescription Medication"),
    dose: input.dose?.trim() || known?.defaultDose || "As prescribed",
    frequency,
    plainFrequency: decodeMedicalShorthand(frequency),
    isOtc: Boolean(input.isOtc),
    foodNutrientNote: known?.foodNutrientNote,
    activeRecall,
    fdaWarnings: fdaData,
  };
}
