import { PatientScenario } from "./types";

export const PATIENT_SCENARIOS: PatientScenario[] = [
  {
    id: "warfarin-elderly",
    label: "Blood Thinner + Everyday Painkiller",
    subtitle: "Elderly patient on Warfarin. Test adding OTC Ibuprofen or Aspirin.",
    badge: "CRITICAL DEMO",
    badgeTone: "critical",
    patientProfile: "adult",
    patientContext:
      "68-year-old discharged on daily Warfarin (blood thinner) and Lisinopril. Caregiver checks if grabbing OTC Ibuprofen at the pharmacy for knee pain is safe.",
    medications: [
      {
        id: "rx-warfarin",
        rawName: "Warfarin",
        dose: "5 mg",
        frequency: "Once daily in the evening",
        isOtc: false,
      },
      {
        id: "rx-lisinopril",
        rawName: "Lisinopril",
        dose: "10 mg",
        frequency: "Once daily in the morning",
        isOtc: false,
      },
      {
        id: "otc-ibuprofen",
        rawName: "Ibuprofen",
        dose: "400 mg",
        frequency: "As needed (PRN) with food",
        isOtc: true,
      },
    ],
    suggestedOtcToTest: ["Aspirin", "NyQuil", "Tums", "Tylenol"],
  },
  {
    id: "hidden-acetaminophen",
    label: "Hidden Double Acetaminophen",
    subtitle: "Post-surgery Percocet + OTC NyQuil / Tylenol liver overdose trap",
    badge: "LIVER OVERDOSE",
    badgeTone: "critical",
    patientProfile: "adult",
    patientContext:
      "Post-dental-surgery patient prescribed Percocet (contains hidden Acetaminophen 325mg) who takes OTC NyQuil at night for a cold without realizing both contain Acetaminophen + sedatives.",
    medications: [
      {
        id: "rx-percocet",
        rawName: "Percocet",
        dose: "5 mg / 325 mg",
        frequency: "Every 6 hours as needed",
        isOtc: false,
      },
      {
        id: "otc-nyquil",
        rawName: "NyQuil",
        dose: "30 mL (650 mg Acetaminophen)",
        frequency: "At bedtime as needed",
        isOtc: true,
      },
    ],
    suggestedOtcToTest: ["Tylenol", "Ibuprofen", "Benadryl", "Aspirin"],
  },
  {
    id: "thyroid-spacing",
    label: "Daily Schedule + Timing Fix",
    subtitle: "Levothyroxine + Metformin + Atorvastatin + Calcium spacing",
    badge: "AUTO-SCHEDULED",
    badgeTone: "caution",
    patientProfile: "adult",
    patientContext:
      "Patient managing thyroid, diabetes, and cholesterol prescriptions plus daily Calcium. ClearRx catches the absorption conflict and auto-spaces Calcium 4+ hours away from Levothyroxine.",
    medications: [
      {
        id: "rx-levothyroxine",
        rawName: "Levothyroxine",
        dose: "50 mcg",
        frequency: "Once daily on an empty stomach",
        isOtc: false,
      },
      {
        id: "rx-metformin",
        rawName: "Metformin",
        dose: "500 mg",
        frequency: "Twice daily (BID) with meals",
        isOtc: false,
      },
      {
        id: "rx-atorvastatin",
        rawName: "Atorvastatin",
        dose: "20 mg",
        frequency: "Once daily at bedtime",
        isOtc: false,
      },
      {
        id: "otc-calcium",
        rawName: "Calcium Carbonate",
        dose: "600 mg",
        frequency: "Once daily with lunch",
        isOtc: true,
      },
    ],
    suggestedOtcToTest: ["Ibuprofen", "Tums", "Iron", "Aspirin"],
  },
  {
    id: "prenatal-safety",
    label: "Pregnancy + Painkiller Check",
    subtitle: "Expecting mom on prenatal Iron & Levothyroxine asking about OTC Ibuprofen.",
    badge: "PREGNANCY SAFETY",
    badgeTone: "critical",
    patientProfile: "pregnant",
    patientContext:
      "6-month-pregnant patient taking prenatal Iron and Levothyroxine. Checks if OTC Ibuprofen is safe and how to space Iron from milk.",
    medications: [
      {
        id: "rx-levothyroxine-p",
        rawName: "Levothyroxine",
        dose: "50 mcg",
        frequency: "Once daily on an empty stomach",
        isOtc: false,
      },
      {
        id: "otc-iron-p",
        rawName: "Iron",
        dose: "325 mg",
        frequency: "Once daily at midday",
        isOtc: true,
      },
      {
        id: "otc-ibuprofen-p",
        rawName: "Ibuprofen",
        dose: "400 mg",
        frequency: "As needed (PRN) with food",
        isOtc: true,
      },
    ],
    suggestedOtcToTest: ["Tylenol", "Tums", "Aspirin"],
  },
];

export const COMMON_OTC_CHIPS = [
  { name: "Ibuprofen", dose: "400 mg", frequency: "As needed (PRN) with food" },
  { name: "NyQuil", dose: "30 mL", frequency: "At bedtime as needed" },
  { name: "Aspirin", dose: "81 mg", frequency: "Once daily in the morning" },
  { name: "Tylenol", dose: "500 mg", frequency: "Every 6 hours as needed" },
  { name: "Tums", dose: "1000 mg", frequency: "As needed after meals" },
  { name: "Benadryl", dose: "25 mg", frequency: "At bedtime as needed" },
  { name: "Omeprazole", dose: "20 mg", frequency: "Once daily before breakfast" },
];

export const CLINICAL_CITATIONS = [
  {
    org: "World Health Organization (WHO)",
    title: "Medication Without Harm: Global Patient Safety Challenge",
    stat: "Unsafe medication practices and errors cost an estimated $42 billion USD annually worldwide and are a leading cause of avoidable harm in healthcare systems.",
    url: "https://www.who.int/initiatives/medication-without-harm",
  },
  {
    org: "U.S. Centers for Disease Control & Prevention (CDC)",
    title: "Medication Safety Program: Adverse Drug Events",
    stat: "Adverse drug events cause roughly 1.3 million emergency department visits and 350,000 hospitalizations each year in the US alone, with blood thinners, diabetes meds, and opioids driving the majority of elderly ER visits.",
    url: "https://www.cdc.gov/medication-safety/about/index.html",
  },
  {
    org: "NIH National Library of Medicine & OpenFDA",
    title: "RxNorm Normalization + OpenFDA Official Drug Labeling",
    stat: "ClearRx uses NIH RxNorm strictly for active-ingredient normalization (since NIH discontinued its legacy interaction endpoint in 2024) paired with live OpenFDA Drug Label warnings and an escalate-only deterministic safety engine.",
    url: "https://open.fda.gov/apis/drug/label/",
  },
];

export const FEASIBILITY_OBSTACLES = [
  {
    obstacle: "Low Phone & Digital Literacy",
    risk: "Many elderly or low-literacy patients cannot navigate web apps or smartphones independently.",
    solution:
      "2-Step Caregiver / Health Worker Handoff: a family member, pharmacist, or community health worker enters the regimen once and prints a 1-page Visual Fridge Card (Sun/Meal/Moon + pill counts) or opens the 1-Tap Listen Aloud mode.",
  },
  {
    obstacle: "AI Hallucination & Safety Liability",
    risk: "Generic LLMs can falsely label dangerous drug combinations as safe or miss hidden duplicate active ingredients.",
    solution:
      "Escalate-Only Deterministic Safety Floor: drug safety is never left to an LLM. ClearRx normalizes active ingredients via NIH RxNorm, pulls live OpenFDA labels, and enforces hard-coded FDA-cited rules verified at 100% critical recall across 50 automated clinical test cases.",
  },
  {
    obstacle: "Patient Health Privacy (PHI)",
    risk: "Uploading prescription photos to cloud servers exposes sensitive medical records.",
    solution:
      "Zero login, zero database storage of patient records, and 100% on-device OCR via Tesseract.js WebAssembly. Prescription photos never leave your browser.",
  },
  {
    obstacle: "$0 Clinic & Pharmacy Rollout",
    risk: "Under-resourced clinics and local pharmacies cannot afford expensive EHR plugins or paid SaaS subscriptions.",
    solution:
      "Runs at $0 marginal cost on open government APIs (NIH RxNorm + OpenFDA) and static/serverless web hosting. Clinics can deploy immediately via a discharge-sheet QR code or print the 1-page Pharmacist Card at pickup.",
  },
];
