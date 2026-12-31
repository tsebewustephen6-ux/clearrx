# ClearRx

**A calm 3-step medication safety guide, pregnancy and pediatric FDA safety floor, take-home QR fridge card, and live voice guide.**

Built from scratch for **HackTheCure 2026** (Tracks: **Healthcare Access & Equity** and **Maternal, Child & Reproductive Health**).

**Live App:** https://clearrx-one.vercel.app/
**US Demo Hotline:** +1 (346) 287-7175 (free worldwide WebRTC call button built right into the header)

---

## Why ClearRx?
Preventable adverse drug events send roughly **1.3 million people to emergency departments every year in the US alone** (CDC) and cost an estimated **\$42 billion globally** (WHO *Medication Without Harm*). The breakdown often happens at home when elderly, low-literacy, pregnant, or caregiving families cannot decode medical shorthand (`BID`, `PO`, `PRN`) or accidentally mix everyday pharmacy OTC medicines (like *Ibuprofen*, *NyQuil*, or *Aspirin*) with active prescriptions.

Instead of dumping charts and warnings onto one crowded dashboard, ClearRx walks families calmly through **3 clear steps** with **zero login wall** and **\$0 marginal cost**:
1. **Step 1, Add Medicines:** Pick who you are checking for (**Adult**, **Pregnant**, or **Child**). Search via live NIH RxTerms autocomplete, speak a name, paste a messy clinic/WhatsApp note, scan a bottle photo 100% on-device (merged cleanly across multiple bottles and verified live via NIH RxTerms), or tap one of 4 instant real examples.
2. **Step 2, Safety Check:** See a plain-English verdict banner, an interactive **Medication Conflict Map** (bipartite SVG graph on desktop, crisp stacked cards on mobile), plain-English next steps with expandable FDA notes, pharmacist questions, hidden active ingredients, food/nutrient tips, and live **OpenFDA Class I/II recall notices**.
3. **Step 3, Daily Card (Patient Handoff):** Flip the safe routine into a warm-paper high-contrast daily schedule with distinct medicine-form icons, Morning/Midday/Evening/Bedtime slots, **4 languages (`English`, `Español`, `Français`, `हिन्दी`)**, spoken browser audio read-aloud, offline `.ics` phone alarms, a **1-click printable Fridge Card**, and a scannable **QR handoff code**.

---

## Key Capabilities
- **2-Tier Clinical Safety Engine (Never Trusts a Blind LLM):**
  - **NIH RxNorm Normalization API** (`rxnav.nlm.nih.gov`) resolves brand and combination drugs to canonical active ingredients and RxCUI IDs. *(Note: NIH discontinued its legacy RxNorm Interaction endpoint in 2024, so ClearRx uses RxNorm strictly for normalization.)*
  - **Live OpenFDA Drug Labeling API** (`api.fda.gov/drug/label.json`) retrieves official FDA boxed warnings, interactions, contraindications, `pregnancy` / `pregnancy_or_breast_feeding`, and `pediatric_use` sections.
  - **Live OpenFDA Enforcement Recalls** (`api.fda.gov/drug/enforcement.json`) flags active Class I/II drug recalls.
  - **Tier 1 Escalate-Only Safety Floor:** Duplicate active-ingredient detector, 15 FDA-cited adult drug-pair/timing rules, **Pregnancy safety rules** (FDA Oct 2020 NSAID 20+ wk warning, Warfarin, ACEi/ARB, Methotrexate, Statins), **Pediatric safety rules** (FDA/CDC Aspirin Reye's Syndrome warning, Opioids, multi-symptom cold syrups), and food/nutrient notes (Warfarin Vitamin K, Metformin B12, Iron/Vitamin C vs. dairy, Statin grapefruit).
  - **Tier 2 Dynamic OpenFDA Cross-Label & Profile Scanner:** Dynamically scans live FDA `contraindications`, `drug_interactions`, `pregnancy`, and `pediatric_use` label text across 1,000+ FDA-approved drugs.
- **Dynamic Clinic Note & On-Device OCR Parser (`POST /api/parse-note`):** Uses `tesseract.js` WebAssembly so prescription photos never leave the browser, extracts brands/combos/doses and `adult`/`pregnant`/`child` profile, merges multiple bottles, and verifies unknown candidate words live against **NIH ClinicalTables RxTerms** with strict exact-match filtering so bottle boilerplate never produces false positives.
- **Scannable QR Fridge Card Handoff:** Encodes the patient's regimen, profile, and language directly inside the URL as a teal-branded QR code so any family phone can scan and hear the schedule with zero database or login.
- **1-Click `.ics` Phone Alarms:** Exports standard daily repeating calendar alarms that work 100% offline on iPhone, Android, and Google Calendar with zero SMS bills.
- **Offline-First PWA:** Includes `manifest.webmanifest`, branded ClearRx icon, and Service Worker shell caching for low-connectivity clinics.
- **Live Voice Agent (`POST /api/vapi/check-meds`):** Powered by Vapi, **AssemblyAI Universal 3.6 Pro** (`en`, `es`, `fr`, `hi` language codes, 19 boosted drug keyterms, background denoising enabled), and **Google Gemini 3.5 Flash**. Calls ClearRx's deterministic OpenFDA + NIH RxNorm safety engine as a tool (omitting daily schedule suggestions whenever a `CRITICAL` conflict exists) so the voice AI never guesses drug safety. Includes a free browser **Talk to ClearRx** button (WebRTC worldwide) and an inbound US demo hotline (`+1 (346) 287-7175`).

---

## Automated Clinical Safety Benchmark
ClearRx includes a reproducible **77-test Vitest clinical safety suite** (`tests/safety-benchmark.test.ts`) covering:
- **50 curated adult clinical scenarios** (bleeding conflicts, hidden duplicate Acetaminophen/NSAIDs, serotonin syndrome, hyperkalemia, rhabdomyolysis, absorption-blocking timing conflicts, and 10 safe multi-drug regimens)
- **11 pregnancy and pediatric safety tests** + **3 dynamic OpenFDA `pregnancy`/`pediatric_use` scanning tests**
- **2 multilingual localization tests** (verifying ES, FR, and HI translations across all 15 adult rules, 9 pregnancy/pediatric rules, duplicate Acetaminophen alerts, risk tags, and pharmacist questions)
- **Escalate-only severity monotonicity**, **4-hour Levothyroxine/Calcium auto-spacing**, **Tier-2 Dynamic OpenFDA Cross-Label matching**, **food/nutrient notes**, **RFC-5545 `.ics` alarm export**
- **6 messy note & dynamic NIH RxTerms discovery tests** (verifying live discovery of non-curated drugs like Azithromycin, Furosemide, Prednisone, and Gabapentin, multi-brand OTCs, offline fallback, and rejection of bottle boilerplate)

```bash
npm test
# tests/safety-benchmark.test.ts (77 tests): 100% critical recall, 0 false positives
```

---

## Tech Stack (\$0 Forever, Zero API Keys Required for Core Web App)
- **Framework:** Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **Public Government APIs:** NIH RxNorm, NIH ClinicalTables RxTerms, OpenFDA Drug Labeling, OpenFDA Enforcement Recalls
- **On-Device & Browser APIs:** `tesseract.js` WebAssembly OCR, Web Speech APIs, `qrcode`
- **Voice Agent (Optional Layer):** Vapi + AssemblyAI Universal 3.6 Pro + Google Gemini 3.5 Flash
- **Testing:** Vitest

---

## Run Locally
```bash
npm install
npm test        # Run the 77-test clinical safety benchmark
npm run dev     # Launch at http://localhost:3000
```

---

## Honest Limitations & Phase 2 Path
- ClearRx is an educational prototype, not a cleared medical device. Real clinic rollout would require a licensed interaction database (e.g., DrugBank or First Databank), ongoing pharmacist review, and HIPAA BAA compliance.
- Dynamic alert descriptions and pharmacist questions currently remain in English when toggling the static card UI to `ES`/`FR`/`हिन्दी` (while the live voice agent translates dynamically).

## Medical Disclaimer
ClearRx is an educational medication-literacy and safety-prep tool designed to help patients and caregivers prepare better questions for licensed healthcare professionals. It does not provide medical advice or replace a licensed doctor or pharmacist.
