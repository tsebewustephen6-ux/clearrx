import { describe, expect, it } from "vitest";
import { buildMedicationIcs } from "../src/lib/calendar-export";
import { normalizeAndEnrichDrug } from "../src/lib/fda";
import {
  parseMessyClinicalNote,
  parseMessyClinicalNoteWithNih,
} from "../src/lib/note-parser";
import {
  build24HourSchedule,
  DETERMINISTIC_RULES,
  escalateSeverity,
  PROFILE_SAFETY_RULES,
  runDeterministicSafetyFloor,
} from "../src/lib/safety-engine";
import {
  localizeAlert,
  localizePharmacistQuestions,
  localizeRiskTag,
} from "../src/lib/alert-i18n";
import { Severity } from "../src/lib/types";

interface BenchmarkCase {
  id: number;
  name: string;
  drugs: string[];
  expectedMinSeverity: Severity;
  expectedAlertType?: "INTERACTION" | "DUPLICATE_INGREDIENT" | "TIMING_CONFLICT";
}

/**
 * 50-Case Automated Clinical Safety Benchmark for ClearRx.
 * Validates 100% critical-interaction & duplicate-ingredient recall,
 * escalate-only monotonicity, and zero false-critical alerts on safe regimens.
 */
const BENCHMARK_CASES: BenchmarkCase[] = [
  // --- CRITICAL BLEEDING & ANTICOAGULANT CONFLICTS (1-8) ---
  { id: 1, name: "Warfarin + Ibuprofen", drugs: ["Warfarin", "Ibuprofen"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 2, name: "Warfarin + Advil (brand normalization)", drugs: ["Warfarin", "Advil"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 3, name: "Warfarin + Motrin (brand normalization)", drugs: ["Warfarin", "Motrin"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 4, name: "Coumadin + Naproxen", drugs: ["Coumadin", "Naproxen"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 5, name: "Warfarin + Aleve", drugs: ["Warfarin", "Aleve"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 6, name: "Warfarin + Aspirin", drugs: ["Warfarin", "Aspirin"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 7, name: "Apixaban + Ibuprofen", drugs: ["Apixaban", "Ibuprofen"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 8, name: "Apixaban + Aspirin", drugs: ["Apixaban", "Aspirin"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },

  // --- CRITICAL HIDDEN DUPLICATE ACETAMINOPHEN / ACTIVE INGREDIENTS (9-18) ---
  { id: 9, name: "Percocet + Tylenol (hidden acetaminophen)", drugs: ["Percocet", "Tylenol"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },
  { id: 10, name: "Percocet + NyQuil (hidden acetaminophen + sedation)", drugs: ["Percocet", "NyQuil"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },
  { id: 11, name: "Vicodin + Tylenol", drugs: ["Vicodin", "Tylenol"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },
  { id: 12, name: "NyQuil + DayQuil (double acetaminophen)", drugs: ["NyQuil", "DayQuil"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },
  { id: 13, name: "Excedrin + Tylenol", drugs: ["Excedrin", "Tylenol"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },
  { id: 14, name: "Paracetamol + Tylenol (international naming)", drugs: ["Paracetamol", "Tylenol"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },
  { id: 15, name: "Advil + Motrin (duplicate ibuprofen)", drugs: ["Advil", "Motrin"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },
  { id: 16, name: "Coumadin + Warfarin (brand + generic duplicate)", drugs: ["Coumadin", "Warfarin"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },
  { id: 17, name: "Aleve + Naproxen (brand + generic duplicate)", drugs: ["Aleve", "Naproxen"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },
  { id: 18, name: "Excedrin + NyQuil", drugs: ["Excedrin", "NyQuil"], expectedMinSeverity: "CRITICAL", expectedAlertType: "DUPLICATE_INGREDIENT" },

  // --- CRITICAL CARDIAC / CNS / TOXICITY CONFLICTS (19-32) ---
  { id: 19, name: "Sildenafil + Nitroglycerin (fatal hypotension)", drugs: ["Sildenafil", "Nitroglycerin"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 20, name: "Sertraline + Tramadol (serotonin syndrome)", drugs: ["Sertraline", "Tramadol"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 21, name: "Fluoxetine + Tramadol (serotonin syndrome)", drugs: ["Fluoxetine", "Tramadol"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 22, name: "Sertraline + NyQuil (DXM serotonin syndrome)", drugs: ["Sertraline", "NyQuil"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 23, name: "Fluoxetine + DayQuil (DXM serotonin syndrome)", drugs: ["Fluoxetine", "DayQuil"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 24, name: "Clopidogrel + Omeprazole (blocked antiplatelet)", drugs: ["Clopidogrel", "Omeprazole"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 25, name: "Lisinopril + Spironolactone (hyperkalemia)", drugs: ["Lisinopril", "Spironolactone"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 26, name: "Lisinopril + Potassium (hyperkalemia)", drugs: ["Lisinopril", "Potassium"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 27, name: "Losartan + Spironolactone (hyperkalemia)", drugs: ["Losartan", "Spironolactone"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 28, name: "Simvastatin + Clarithromycin (rhabdomyolysis)", drugs: ["Simvastatin", "Clarithromycin"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 29, name: "Digoxin + Amiodarone (digoxin toxicity)", drugs: ["Digoxin", "Amiodarone"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 30, name: "Methotrexate + Ibuprofen (MTX toxicity)", drugs: ["Methotrexate", "Ibuprofen"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 31, name: "Lithium + Ibuprofen (lithium toxicity)", drugs: ["Lithium", "Ibuprofen"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },
  { id: 32, name: "Percocet + Benadryl (CNS respiratory depression)", drugs: ["Percocet", "Benadryl"], expectedMinSeverity: "CRITICAL", expectedAlertType: "INTERACTION" },

  // --- CAUTION & TIMING / ABSORPTION CONFLICTS (33-40) ---
  { id: 33, name: "Lisinopril + Ibuprofen (renal strain)", drugs: ["Lisinopril", "Ibuprofen"], expectedMinSeverity: "CAUTION", expectedAlertType: "INTERACTION" },
  { id: 34, name: "Losartan + Naproxen (renal strain)", drugs: ["Losartan", "Naproxen"], expectedMinSeverity: "CAUTION", expectedAlertType: "INTERACTION" },
  { id: 35, name: "Ibuprofen + Naproxen (double NSAID)", drugs: ["Ibuprofen", "Naproxen"], expectedMinSeverity: "CAUTION", expectedAlertType: "INTERACTION" },
  { id: 36, name: "Ibuprofen + Aspirin (NSAID + antiplatelet)", drugs: ["Ibuprofen", "Aspirin"], expectedMinSeverity: "CAUTION", expectedAlertType: "INTERACTION" },
  { id: 37, name: "Levothyroxine + Tums (absorption block)", drugs: ["Levothyroxine", "Tums"], expectedMinSeverity: "CAUTION", expectedAlertType: "TIMING_CONFLICT" },
  { id: 38, name: "Levothyroxine + Iron (absorption block)", drugs: ["Levothyroxine", "Iron"], expectedMinSeverity: "CAUTION", expectedAlertType: "TIMING_CONFLICT" },
  { id: 39, name: "Ciprofloxacin + Calcium (chelation block)", drugs: ["Ciprofloxacin", "Calcium"], expectedMinSeverity: "CAUTION", expectedAlertType: "TIMING_CONFLICT" },
  { id: 40, name: "Ciprofloxacin + Iron (chelation block)", drugs: ["Ciprofloxacin", "Iron"], expectedMinSeverity: "CAUTION", expectedAlertType: "TIMING_CONFLICT" },

  // --- SAFE MULTI-DRUG REGIMENS — ZERO FALSE POSITIVES (41-50) ---
  { id: 41, name: "Metformin + Atorvastatin", drugs: ["Metformin", "Atorvastatin"], expectedMinSeverity: "SAFE" },
  { id: 42, name: "Metformin + Lisinopril", drugs: ["Metformin", "Lisinopril"], expectedMinSeverity: "SAFE" },
  { id: 43, name: "Lisinopril + Atorvastatin + Metformin", drugs: ["Lisinopril", "Atorvastatin", "Metformin"], expectedMinSeverity: "SAFE" },
  { id: 44, name: "Amlodipine + Atorvastatin", drugs: ["Amlodipine", "Atorvastatin"], expectedMinSeverity: "SAFE" },
  { id: 45, name: "Levothyroxine + Metformin + Atorvastatin", drugs: ["Levothyroxine", "Metformin", "Atorvastatin"], expectedMinSeverity: "SAFE" },
  { id: 46, name: "Amoxicillin + Tylenol", drugs: ["Amoxicillin", "Tylenol"], expectedMinSeverity: "SAFE" },
  { id: 47, name: "Omeprazole + Metformin", drugs: ["Omeprazole", "Metformin"], expectedMinSeverity: "SAFE" },
  { id: 48, name: "Sertraline + Metformin", drugs: ["Sertraline", "Metformin"], expectedMinSeverity: "SAFE" },
  { id: 49, name: "Warfarin + Metformin + Atorvastatin", drugs: ["Warfarin", "Metformin", "Atorvastatin"], expectedMinSeverity: "SAFE" },
  { id: 50, name: "Amlodipine + Losartan + Metformin", drugs: ["Amlodipine", "Losartan", "Metformin"], expectedMinSeverity: "SAFE" },
];

describe("ClearRx 50-Case Clinical Safety Floor Benchmark", () => {
  it("enforces escalate-only severity monotonicity (never downgrades)", () => {
    expect(escalateSeverity("SAFE", "CAUTION")).toBe("CAUTION");
    expect(escalateSeverity("CAUTION", "CRITICAL")).toBe("CRITICAL");
    expect(escalateSeverity("CRITICAL", "SAFE")).toBe("CRITICAL");
    expect(escalateSeverity("CRITICAL", "CAUTION")).toBe("CRITICAL");
  });

  it("auto-shifts Calcium to midday when paired with morning Levothyroxine", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "1", rawName: "Levothyroxine" }, { liveApi: false }),
      normalizeAndEnrichDrug({ id: "2", rawName: "Calcium" }, { liveApi: false }),
    ]);
    const { alerts } = runDeterministicSafetyFloor(drugs);
    const schedule = build24HourSchedule(drugs, alerts);
    const levo = schedule.find((s) => s.drugId === "1");
    const calc = schedule.find((s) => s.drugId === "2");
    expect(levo?.slot).toBe("morning");
    expect(calc?.slot).toBe("midday");
  });

  it("Tier 2 Dynamic OpenFDA Cross-Label Scanner catches unlisted pairs from live FDA label text", () => {
    const { overallSeverity, alerts } = runDeterministicSafetyFloor([
      {
        id: "dyn-1",
        rawName: "Fluconazole",
        normalizedName: "Fluconazole",
        rxcui: "4450",
        activeIngredients: ["fluconazole"],
        drugClass: "Antifungal",
        dose: "150 mg",
        frequency: "Once daily",
        plainFrequency: "Once a day",
        isOtc: false,
        fdaWarnings: {
          fetchedLive: true,
          fullInteractionsText:
            "Concomitant administration of fluconazole with carbamazepine increases serum levels of carbamazepine and may cause toxicity.",
        },
      },
      {
        id: "dyn-2",
        rawName: "Carbamazepine",
        normalizedName: "Carbamazepine",
        rxcui: "2002",
        activeIngredients: ["carbamazepine"],
        drugClass: "Anticonvulsant",
        dose: "200 mg",
        frequency: "Twice daily",
        plainFrequency: "2 times a day",
        isOtc: false,
        fdaWarnings: { fetchedLive: true },
      },
    ]);
    expect(overallSeverity).toBe("CAUTION");
    expect(alerts[0]?.source).toBe("OPENFDA_LABEL");
    expect(alerts[0]?.fdaCitation).toContain("carbamazepine");
  });

  // --- TRACK 04: PREGNANCY & PEDIATRIC SAFETY BENCHMARK ---
  it("Pregnancy: flags Ibuprofen as CRITICAL (FDA 20+ wk fetal kidney warning)", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "p1", rawName: "Ibuprofen" }, { liveApi: false }),
    ]);
    const { overallSeverity, alerts } = runDeterministicSafetyFloor(drugs, "pregnant");
    expect(overallSeverity).toBe("CRITICAL");
    expect(alerts.some((a) => a.type === "PREGNANCY_SAFETY")).toBe(true);
  });

  it("Pregnancy: flags Warfarin as CRITICAL (teratogenic risk)", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "p2", rawName: "Warfarin" }, { liveApi: false }),
    ]);
    const { overallSeverity, alerts } = runDeterministicSafetyFloor(drugs, "pregnant");
    expect(overallSeverity).toBe("CRITICAL");
    expect(alerts[0]?.title).toContain("Pregnancy Warning");
  });

  it("Pregnancy: flags Lisinopril as CRITICAL (fetal kidney injury)", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "p3", rawName: "Lisinopril" }, { liveApi: false }),
    ]);
    const { overallSeverity, alerts } = runDeterministicSafetyFloor(drugs, "pregnant");
    expect(overallSeverity).toBe("CRITICAL");
    expect(alerts[0]?.type).toBe("PREGNANCY_SAFETY");
  });

  it("Pregnancy: flags Methotrexate as CRITICAL (embryo-fetal toxicity)", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "p4", rawName: "Methotrexate" }, { liveApi: false }),
    ]);
    const { overallSeverity } = runDeterministicSafetyFloor(drugs, "pregnant");
    expect(overallSeverity).toBe("CRITICAL");
  });

  it("Pregnancy: keeps prenatal Iron + Tylenol SAFE (no false pregnancy alarms)", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "p5", rawName: "Iron" }, { liveApi: false }),
      normalizeAndEnrichDrug({ id: "p6", rawName: "Tylenol" }, { liveApi: false }),
    ]);
    const { overallSeverity } = runDeterministicSafetyFloor(drugs, "pregnant");
    expect(overallSeverity).toBe("SAFE");
  });

  it("Pregnancy: flags Simvastatin as CAUTION (review statin)", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "p7", rawName: "Simvastatin" }, { liveApi: false }),
    ]);
    const { overallSeverity } = runDeterministicSafetyFloor(drugs, "pregnant");
    expect(overallSeverity).toBe("CAUTION");
  });

  it("Child: flags Aspirin as CRITICAL (Reye's Syndrome warning)", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "c1", rawName: "Aspirin" }, { liveApi: false }),
    ]);
    const { overallSeverity, alerts } = runDeterministicSafetyFloor(drugs, "child");
    expect(overallSeverity).toBe("CRITICAL");
    expect(alerts[0]?.title).toContain("Reye");
  });

  it("Child: flags Excedrin (contains Aspirin) as CRITICAL", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "c2", rawName: "Excedrin" }, { liveApi: false }),
    ]);
    const { overallSeverity } = runDeterministicSafetyFloor(drugs, "child");
    expect(overallSeverity).toBe("CRITICAL");
  });

  it("Child: flags Tramadol as CRITICAL (pediatric breathing depression)", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "c3", rawName: "Tramadol" }, { liveApi: false }),
    ]);
    const { overallSeverity } = runDeterministicSafetyFloor(drugs, "child");
    expect(overallSeverity).toBe("CRITICAL");
  });

  it("Child: flags NyQuil multi-symptom cold syrup as CAUTION", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "c4", rawName: "NyQuil" }, { liveApi: false }),
    ]);
    const { overallSeverity } = runDeterministicSafetyFloor(drugs, "child");
    expect(overallSeverity).toBe("CAUTION");
  });

  it("Child: keeps Amoxicillin + Tylenol SAFE", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "c5", rawName: "Amoxicillin" }, { liveApi: false }),
      normalizeAndEnrichDrug({ id: "c6", rawName: "Tylenol" }, { liveApi: false }),
    ]);
    const { overallSeverity } = runDeterministicSafetyFloor(drugs, "child");
    expect(overallSeverity).toBe("SAFE");
  });

  // --- DETERMINISTIC NOTE PARSER TESTS ---
  it("Note Parser: auto-detects pregnant profile & extracts Iron, Levothyroxine, Ibuprofen", () => {
    const parsed = parseMessyClinicalNote(
      "6 months pregnant taking prenatal iron and levothyroxine 50mcg, asks if ibuprofen is safe?"
    );
    expect(parsed.detectedProfile).toBe("pregnant");
    const names = parsed.medications.map((m) => m.rawName.toLowerCase());
    expect(names).toContain("iron");
    expect(names).toContain("levothyroxine");
    expect(names).toContain("ibuprofen");
  });

  it("Note Parser: auto-detects child profile & extracts Tylenol, Aspirin, NyQuil", () => {
    const parsed = parseMessyClinicalNote(
      "7 year old child with fever, gave tylenol and asking about aspirin or nyquil"
    );
    expect(parsed.detectedProfile).toBe("child");
    const names = parsed.medications.map((m) => m.rawName.toLowerCase());
    expect(names).toContain("tylenol");
    expect(names).toContain("aspirin");
    expect(names).toContain("nyquil");
  });

  it("Dynamic Note Parser: discovers non-curated drugs via NIH RxTerms & extracts doses", async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input).toLowerCase();
      if (url.includes("azithromycin")) {
        return new Response(
          JSON.stringify([1, ["AZITHROMYCIN (Oral Pill)"], { STRENGTHS_AND_FORMS: [["250 mg Tab"]] }]),
          { status: 200 }
        );
      }
      if (url.includes("furosemide")) {
        return new Response(
          JSON.stringify([1, ["FUROSEMIDE (Oral Pill)"], { STRENGTHS_AND_FORMS: [["40 mg Tab"]] }]),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify([0, [], {}]), { status: 200 });
    };

    const parsed = await parseMessyClinicalNoteWithNih(
      "Patient takes Azithromycin 250 mg daily and Furosemide 40 mg in the morning with Warfarin 5 mg",
      { fetchImpl: mockFetch }
    );
    const names = parsed.medications.map((m) => m.rawName.toLowerCase());
    expect(names).toContain("warfarin");
    expect(names).toContain("azithromycin");
    expect(names).toContain("furosemide");
    expect(parsed.discoveredLiveCount).toBe(2);
    expect(parsed.medications.find((m) => m.rawName.toLowerCase() === "azithromycin")?.dose).toBe("250 mg");
  });

  it("Dynamic Note Parser: rejects boilerplate/stop words & loose substring matches", async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input).toLowerCase();
      if (url.includes("randomword")) {
        return new Response(
          JSON.stringify([1, ["RANDOMWORDXZY (Oral Pill)"], { STRENGTHS_AND_FORMS: [["10 mg Tab"]] }]),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify([0, [], {}]), { status: 200 });
    };

    const parsed = await parseMessyClinicalNoteWithNih(
      "Please store bottle in kitchen away from children. Randomword mentioned on label. Take Advil 200 mg.",
      { fetchImpl: mockFetch }
    );
    const names = parsed.medications.map((m) => m.rawName.toLowerCase());
    expect(names).toEqual(["advil"]);
    expect(parsed.discoveredLiveCount).toBe(0);
  });

  it("Dynamic Note Parser: falls back gracefully when NIH RxTerms is unreachable", async () => {
    const failingFetch: typeof fetch = async () => {
      throw new Error("Network down");
    };
    const parsed = await parseMessyClinicalNoteWithNih(
      "Take Tums and Benadryl with Prednisone 20 mg",
      { fetchImpl: failingFetch }
    );
    const names = parsed.medications.map((m) => m.rawName.toLowerCase());
    expect(names).toContain("tums");
    expect(names).toContain("benadryl");
    expect(parsed.discoveredLiveCount).toBe(0);
  });

  it("Dynamic Note Parser: extracts multi-brand OTCs missed by the old 24-word OCR list", async () => {
    const parsed = await parseMessyClinicalNoteWithNih(
      "RX label: Coumadin 5 mg, Excedrin, Motrin 400 mg, DayQuil",
      { enableLiveLookup: false }
    );
    const names = parsed.medications.map((m) => m.rawName.toLowerCase());
    expect(names).toContain("coumadin");
    expect(names).toContain("excedrin");
    expect(names).toContain("motrin");
    expect(names).toContain("dayquil");
  });

  it("Tier 2 OpenFDA Pregnancy: flags live fetal harm warning as CRITICAL for non-curated drugs", async () => {
    const drug = await normalizeAndEnrichDrug(
      { id: "p-dyn-1", rawName: "Topiramate" },
      { liveApi: false }
    );
    drug.fdaWarnings.fullPregnancyText =
      "Topiramate can cause fetal harm when administered to a pregnant woman.";
    const { overallSeverity, alerts } = runDeterministicSafetyFloor([drug], "pregnant");
    expect(overallSeverity).toBe("CRITICAL");
    expect(alerts[0].source).toBe("OPENFDA_LABEL");
    expect(alerts[0].type).toBe("PREGNANCY_SAFETY");
    expect(alerts[0].fdaCitation).toContain("fetal harm");
  });

  it("Tier 2 OpenFDA Pediatric: separates hard contraindication (CRITICAL) from limited data (CAUTION)", async () => {
    const critDrug = await normalizeAndEnrichDrug(
      { id: "c-dyn-1", rawName: "CodeineTest" },
      { liveApi: false }
    );
    critDrug.fdaWarnings.fullPediatricText =
      "Use is contraindicated in pediatric patients younger than 12 years.";
    const rCrit = runDeterministicSafetyFloor([critDrug], "child");
    expect(rCrit.overallSeverity).toBe("CRITICAL");
    expect(rCrit.alerts[0].source).toBe("OPENFDA_LABEL");

    const cautDrug = await normalizeAndEnrichDrug(
      { id: "c-dyn-2", rawName: "LisinoprilTest" },
      { liveApi: false }
    );
    cautDrug.fdaWarnings.fullPediatricText =
      "Safety and effectiveness in pediatric patients younger than 6 years have not been established.";
    const rCaut = runDeterministicSafetyFloor([cautDrug], "child");
    expect(rCaut.overallSeverity).toBe("CAUTION");
    expect(rCaut.alerts[0].source).toBe("OPENFDA_LABEL");
  });

  it("Tier 2 OpenFDA Profile Scan: does not duplicate Tier 1 curated alerts", async () => {
    const ibuprofen = await normalizeAndEnrichDrug(
      { id: "dup-p-1", rawName: "Ibuprofen" },
      { liveApi: false }
    );
    ibuprofen.fdaWarnings.fullPregnancyText =
      "Avoid NSAIDs in pregnancy because they can cause fetal harm.";
    const { alerts } = runDeterministicSafetyFloor([ibuprofen], "pregnant");
    expect(alerts.filter((a) => a.type === "PREGNANCY_SAFETY")).toHaveLength(1);
    expect(alerts[0].source).toBe("DETERMINISTIC_SAFETY_FLOOR");
  });

  it("Food/Nutrient notes populate cleanly on key medicines", async () => {
    const [warfarin, iron, metformin] = await Promise.all([
      normalizeAndEnrichDrug({ id: "f1", rawName: "Warfarin" }, { liveApi: false }),
      normalizeAndEnrichDrug({ id: "f2", rawName: "Iron" }, { liveApi: false }),
      normalizeAndEnrichDrug({ id: "f3", rawName: "Metformin" }, { liveApi: false }),
    ]);
    expect(warfarin.foodNutrientNote?.badge).toContain("Vitamin K");
    expect(iron.foodNutrientNote?.badge).toContain("Vitamin C");
    expect(metformin.foodNutrientNote?.badge).toContain("B12");
  });

  it("ICS calendar alarm export produces valid RFC-5545 recurring reminders", async () => {
    const drugs = await Promise.all([
      normalizeAndEnrichDrug({ id: "i1", rawName: "Levothyroxine" }, { liveApi: false }),
      normalizeAndEnrichDrug({ id: "i2", rawName: "Calcium" }, { liveApi: false }),
    ]);
    const { alerts } = runDeterministicSafetyFloor(drugs, "adult");
    const schedule = build24HourSchedule(drugs, alerts);
    const ics = buildMedicationIcs(schedule);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("RRULE:FREQ=DAILY");
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("Levothyroxine");
    expect(ics).toContain("END:VCALENDAR");
  });

  for (const tc of BENCHMARK_CASES) {
    it(`Case #${tc.id}: ${tc.name} -> ${tc.expectedMinSeverity}`, async () => {
      const normalized = await Promise.all(
        tc.drugs.map((name, i) =>
          normalizeAndEnrichDrug({ id: `d-${i}`, rawName: name }, { liveApi: false })
        )
      );
      const { overallSeverity, alerts } = runDeterministicSafetyFloor(normalized);
      expect(overallSeverity).toBe(tc.expectedMinSeverity);

      if (tc.expectedAlertType) {
        expect(alerts.some((a) => a.type === tc.expectedAlertType)).toBe(true);
      }
    });
  }
});

describe("Multilingual Alert Localization (ES / FR / HI)", () => {
  it("translates every curated adult and profile safety rule into ES, FR, and HI", () => {
    const langs = ["es", "fr", "hi"] as const;
    for (const rule of DETERMINISTIC_RULES) {
      for (const lang of langs) {
        const res = localizeAlert(
          {
            id: `rule-${rule.id}-a-b`,
            severity: rule.severity,
            type: rule.type,
            drugIds: ["a", "b"],
            drugNames: ["DrugA", "DrugB"],
            sharedOrConflictingIngredients: ["x"],
            title: rule.title,
            plainExplanation: rule.plainExplanation,
            clinicalMechanism: rule.clinicalMechanism,
            actionStep: rule.actionStep,
            fdaCitation: rule.fdaCitation,
            source: "DETERMINISTIC_SAFETY_FLOOR",
          },
          lang
        );
        expect(res.title).not.toBe(rule.title);
        expect(res.plainExplanation).not.toBe(rule.plainExplanation);
        expect(res.isLiveFdaEn).toBe(false);
      }
    }
    for (const rule of PROFILE_SAFETY_RULES) {
      for (const lang of langs) {
        const res = localizeAlert(
          {
            id: `profile-${rule.id}-a`,
            severity: rule.severity,
            type: rule.profile === "pregnant" ? "PREGNANCY_SAFETY" : "PEDIATRIC_SAFETY",
            drugIds: ["a", "a"],
            drugNames: ["DrugA", rule.profile === "pregnant" ? "Pregnancy" : "Child Safety"],
            sharedOrConflictingIngredients: ["x"],
            title: rule.title,
            plainExplanation: rule.plainExplanation,
            clinicalMechanism: rule.clinicalMechanism,
            actionStep: rule.actionStep,
            fdaCitation: rule.fdaCitation,
            source: "DETERMINISTIC_SAFETY_FLOOR",
          },
          lang
        );
        expect(res.title).not.toBe(rule.title);
        expect(res.plainExplanation).not.toBe(rule.plainExplanation);
        expect(res.isLiveFdaEn).toBe(false);
      }
    }
  });

  it("localizes duplicate acetaminophen alerts, risk tags, and pharmacist questions", () => {
    const dupAlert = {
      id: "dup-a-b-acetaminophen",
      severity: "CRITICAL" as const,
      type: "DUPLICATE_INGREDIENT" as const,
      drugIds: ["a", "b"] as [string, string],
      drugNames: ["Percocet", "NyQuil"] as [string, string],
      sharedOrConflictingIngredients: ["acetaminophen"],
      title: "Hidden Duplicate Acetaminophen",
      plainExplanation: "English text",
      clinicalMechanism: "",
      actionStep: "",
      fdaCitation: "",
      source: "DETERMINISTIC_SAFETY_FLOOR" as const,
    };
    expect(localizeAlert(dupAlert, "es").title).toContain("Acetaminofén");
    expect(localizeAlert(dupAlert, "fr").title).toContain("paracétamol");
    expect(localizeAlert(dupAlert, "hi").title).toContain("एसिटामिनोफेन");
    expect(localizeRiskTag("Bleeding risk", "es")).toBe("Riesgo sangrado");
    expect(localizeRiskTag("Pregnancy risk", "fr")).toBe("Risque grossesse");
    expect(localizePharmacistQuestions([dupAlert], "hi")[0]).toContain("Percocet");
  });
});
