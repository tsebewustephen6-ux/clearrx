# ClearRx

**Zero-login medication safety decoder, pregnancy & pediatric FDA safety floor, and multilingual pictogram & voice daily pill guide.**

Built from scratch for **HackTheCure 2026** (Tracks: **Healthcare Access & Equity** and **Maternal, Child & Reproductive Health**).

---

## Why ClearRx?
Preventable adverse drug events send roughly **1.3 million people to emergency departments every year in the US alone** (CDC) and cost an estimated **\$42 billion globally** (WHO *Medication Without Harm*). The breakdown often happens at home when elderly, low-literacy, pregnant, or caregiving families cannot decode medical shorthand (`BID`, `PO`, `PRN`) or accidentally mix everyday pharmacy OTC medicines (like *Ibuprofen*, *NyQuil*, or *Aspirin*) with active prescriptions.

ClearRx closes that gap with **zero login wall**, **\$0 marginal cost**, and a **2-Step Caregiver to Patient Handoff** built around public-health feasibility:
1. **Safety Checker (Caregiver / Health Worker Mode):** Select who you are checking for (**Adult**, **Pregnant**, or **Child**), search via live NIH RxTerms autocomplete, speak a drug name, paste a messy clinic/family note, or scan a prescription label photo 100% on-device. Test everyday pharmacy medicines live on an interactive **Medication Conflict Map**.
2. **Simple Schedule & Voice (Patient Mode):** Flips complex prescriptions into a warm-paper high-contrast daily schedule with distinct medicine-form pictograms (capsule, scored tablet, round pill, combo, liquid bottle), Morning/Midday/Evening/Bedtime icons, **4-language switching (`English`, `Español`, `Français`, `हिन्दी`)**, spoken browser audio read-aloud, and a **1-click printable Fridge/Pharmacist Card**.

---

## Key Capabilities
- **2-Tier Clinical Safety Engine (Never Trusts a Blind LLM):**
  - **NIH RxNorm Normalization API** (`rxnav.nlm.nih.gov`) resolves brand and combination drugs to canonical active ingredients and RxCUI IDs. *(Note: NIH discontinued its legacy RxNorm Interaction endpoint in 2024, so ClearRx uses RxNorm strictly for normalization.)*
  - **Live OpenFDA Drug Labeling API** (`api.fda.gov/drug/label.json`) retrieves official FDA boxed warnings, interactions, and contraindications.
  - **Tier 1 Escalate-Only Safety Floor:** Duplicate active-ingredient detector, 15 FDA-cited drug-pair interaction/timing rules, **Pregnancy safety rules** (FDA Oct 2020 NSAID 20+ wk warning, Warfarin, ACEi/ARB, Methotrexate, Statins), **Pediatric safety rules** (FDA/CDC Aspirin Reye's Syndrome warning, Opioids, multi-symptom cold syrups), and key **food/nutrient notes** (Warfarin Vitamin K, Metformin B12, Iron/Vitamin C vs. dairy, Statin grapefruit).
  - **Tier 2 Dynamic OpenFDA Cross-Label Scanner:** Dynamically scans live FDA `contraindications` and `drug_interactions` text across 1,000+ FDA-approved drugs for normalized active ingredients.
- **Deterministic Clinic / Family Note Parser (`POST /api/parse-note`):** Extracts `Adult` / `Pregnant` / `Child` profile, recognized medicines, and doses with zero hallucinations and zero paid API keys.
- **Privacy-First On-Device Photo OCR:** Uses `tesseract.js` WebAssembly so prescription photos never leave the browser.
- **Scannable QR Fridge Card Handoff:** Encodes the patient's regimen, profile (`Adult`/`Pregnant`/`Child`), and language directly inside the URL as a teal-branded QR code so any family phone can scan and hear the schedule with zero database or login.
- **Live OpenFDA Active Drug Recall Check:** Queries `api.fda.gov/drug/enforcement.json` to flag ongoing Class I/II FDA drug recalls.
- **1-Click `.ics` Phone Alarms:** Exports standard daily repeating calendar alarms that work 100% offline on iPhone, Android, and Google Calendar with zero SMS bills.
- **Offline-First PWA:** Includes `manifest.webmanifest`, branded ClearRx icon, and Service Worker shell caching for low-connectivity clinics.
- **Vapi Phone Hotline & Worldwide WebRTC Voice Agent (`POST /api/vapi/check-meds`):** Powered by Deepgram Nova 3 (Multilingual + drug-name keyterm boosting) and Google Gemini Flash, calling ClearRx's deterministic OpenFDA + NIH RxNorm safety engine as a tool so the LLM never guesses drug safety. Includes a free browser **Talk to ClearRx** button (WebRTC, zero carrier cost worldwide) and an inbound US demo hotline (`+1 (346) 287-7175`) for callers without a smartphone. *(Core web app stays 100% free forever even without Vapi credits.)*
- **4-Language Accessible Schedule & Print Card:** `English`, `Español`, `Français`, and `हिन्दी` with matching audio read-aloud and `@media print` 1-page fridge sheet formatting.

---

## Automated Clinical Safety Benchmark
ClearRx includes a reproducible **68-test Vitest clinical safety suite** (`tests/safety-benchmark.test.ts`) covering:
- **50 curated adult clinical scenarios** (bleeding conflicts, hidden duplicate Acetaminophen/NSAIDs, serotonin syndrome, hyperkalemia, rhabdomyolysis, absorption-blocking timing conflicts, and 10 safe multi-drug regimens)
- **11 pregnancy & pediatric safety tests** (NSAIDs in pregnancy, Warfarin, Lisinopril, Methotrexate, Statins, safe prenatal Iron + Tylenol, pediatric Aspirin/Reye's Syndrome, Excedrin, Tramadol, NyQuil, safe Amoxicillin + Tylenol)
- **Escalate-only severity monotonicity**, **4-hour Levothyroxine/Calcium auto-spacing**, **Tier-2 Dynamic OpenFDA Cross-Label matching**, **2 messy note parser tests**, **food/nutrient note verification**, and **RFC-5545 `.ics` phone alarm export validation**

```bash
npm test
# tests/safety-benchmark.test.ts (68 tests): 100% critical recall, 0 false positives
```

---

## Tech Stack (\$0 Forever, Zero API Keys Required)
- **Framework:** Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **APIs (Free Public Government Data):** NIH RxNorm, NIH ClinicalTables RxTerms, OpenFDA Drug Labeling
- **On-Device & Browser APIs:** `tesseract.js` WebAssembly OCR, Web Speech APIs
- **Testing:** Vitest

---

## Run Locally
```bash
npm install
npm test        # Run the 67-test clinical safety benchmark
npm run dev     # Launch at http://localhost:3000
```

---

## Medical Disclaimer
ClearRx is an educational medication-literacy and safety-prep tool designed to help patients and caregivers prepare better questions for licensed healthcare professionals. It does not provide medical advice or replace a licensed doctor or pharmacist.
