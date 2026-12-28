# ClearRx

**Zero-login prescription safety decoder, live interactive OTC drug-conflict graph, and caregiver-to-patient low-literacy pictogram & voice schedule.**

Built from scratch for **HackTheCure 2026 (Track 03: Healthcare Access & Equity)**.

---

## Why ClearRx?
Preventable adverse drug events send roughly **1.3 million people to emergency departments every year in the US alone** (CDC) and cost an estimated **\$42 billion globally** (WHO *Medication Without Harm*). The breakdown rarely happens in the exam room—it happens at home when elderly, multi-prescription, or low-literacy patients cannot decode medical shorthand (`BID`, `PO`, `PRN`) or accidentally mix everyday pharmacy OTC medicines (like *Ibuprofen*, *NyQuil*, or *Tums*) with active prescriptions.

ClearRx closes that gap with **zero login wall**, **\$0 marginal cost**, and a **2-Step Caregiver → Patient Handoff** designed around public-health feasibility:
1. **Caregiver / Clinical Mode:** A family member, pharmacist, or community health worker enters prescriptions (via live NIH RxTerms autocomplete, voice input, or 100% on-device photo OCR) and tests OTC additions on an interactive **Bipartite Clinical Safety Graph**.
2. **1-Tap Patient Pictogram + Voice Mode:** Converts complex instructions into a warm-paper high-contrast schedule with Sun/Meal/Moon visual blocks, pill counts, spoken browser read-aloud, and a **1-click printable Fridge/Pharmacist Card** so patients who cannot operate a smartphone still stay safe.

---

## Architecture (2-Tier Clinical Safety Engine — Not a Blind LLM Wrapper)

```
User Input (NIH RxTerms Autocomplete / Voice Mic / On-Device Tesseract.js OCR / 1-Click Demo)
        │
        ▼
[Stage 1] NIH RxNorm Normalization API (rxnav.nlm.nih.gov)
          → Resolves brand & combination drugs to canonical active ingredients + RxCUI
            (Note: NIH discontinued its legacy RxNorm Interaction endpoint in 2024;
             ClearRx uses RxNorm strictly for normalization.)
        │
        ▼
[Stage 2] Live OpenFDA Drug Labeling API (api.fda.gov/drug/label.json)
          → Fetches official FDA boxed_warning, drug_interactions & contraindications
        │
        ▼
[Stage 3] 2-Tier Escalate-Only Safety Engine (src/lib/safety-engine.ts)
          • Tier 1: Deterministic Safety Floor (hidden duplicate active ingredients +
            FDA-cited high-severity drug-pair contraindications; escalate-only monotonicity)
          • Tier 2: Dynamic Live OpenFDA Cross-Label Scanner (cross-checks live FDA
            label text across 1,000+ FDA-approved drugs for normalized active ingredients)
        │
        ▼
[Stage 4] 24-Hour Conflict-Free Pictogram Scheduler + Voice Read-Aloud + Printable Card
```

---

## Automated Clinical Safety Benchmark
ClearRx includes a reproducible **53-test Vitest clinical safety suite** (`tests/safety-benchmark.test.ts`) covering:
- **50 curated clinical scenarios** (anticoagulant bleeding conflicts, hidden duplicate Acetaminophen/NSAIDs, serotonin syndrome, hyperkalemia, rhabdomyolysis, absorption-blocking timing conflicts, and 10 safe multi-drug regimens)
- **Escalate-only severity monotonicity** (rules can only escalate `SAFE → CAUTION → CRITICAL`, never downgrade)
- **Automatic 4-hour mineral/thyroid dose spacing** (`Levothyroxine` morning → `Calcium` midday)
- **Tier-2 Dynamic OpenFDA Cross-Label interaction detection**

```bash
npm test
# ✓ tests/safety-benchmark.test.ts (53 tests) — 100% critical recall, 0 false positives
```

---

## Tech Stack (\$0 Forever)
- **Framework:** Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **APIs (100% Free Public Government Data):** NIH RxNorm, NIH ClinicalTables RxTerms, OpenFDA Drug Labeling
- **Privacy-First OCR & Voice:** `tesseract.js` WebAssembly (100% on-device; prescription photos never leave the browser) + Browser Web Speech APIs
- **Testing:** Vitest

---

## Run Locally
```bash
npm install
npm test        # Run the 53-test clinical safety benchmark
npm run dev     # Launch at http://localhost:3000
```

---

## Medical Disclaimer
ClearRx is an educational medication-literacy and safety-prep tool designed to help patients and caregivers prepare better questions for licensed healthcare professionals. It does not provide medical advice or replace a licensed doctor or pharmacist.
