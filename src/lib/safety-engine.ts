import { NormalizedDrug, PatientProfile, SafetyAlert, ScheduleItem, Severity, TimeSlot } from "./types";

interface ProfileSafetyRule {
  id: string;
  profile: "pregnant" | "child";
  ingredients: string[];
  severity: Exclude<Severity, "SAFE">;
  title: string;
  plainExplanation: string;
  clinicalMechanism: string;
  actionStep: string;
  fdaCitation: string;
}

/**
 * FDA/CDC-grounded Pregnancy & Pediatric single-drug safety rules
 * (powers Track 04: Maternal, Child & Reproductive Health).
 */
export const PROFILE_SAFETY_RULES: ProfileSafetyRule[] = [
  {
    id: "preg-nsaid-warning",
    profile: "pregnant",
    ingredients: ["ibuprofen", "naproxen"],
    severity: "CRITICAL",
    title: "Pregnancy Warning: Avoid NSAID Painkillers",
    plainExplanation:
      "Using Ibuprofen or Naproxen during pregnancy (especially after 20 weeks) can harm the baby's kidneys and lower protective amniotic fluid.",
    clinicalMechanism:
      "Prostaglandin inhibition can cause fetal renal dysfunction, oligohydramnios, and premature closure of the ductus arteriosus in the 3rd trimester.",
    actionStep:
      "Stop and ask your OB, midwife, or pharmacist about safer pregnancy pain options (such as Acetaminophen when advised).",
    fdaCitation:
      "FDA Drug Safety Communication (Oct 2020): Avoid NSAIDs at 20 weeks or later in pregnancy.",
  },
  {
    id: "preg-warfarin-teratogenic",
    profile: "pregnant",
    ingredients: ["warfarin"],
    severity: "CRITICAL",
    title: "Pregnancy Warning: High Fetal Risk With Warfarin",
    plainExplanation:
      "Warfarin crosses the placenta and can cause serious birth defects or bleeding complications during pregnancy.",
    clinicalMechanism:
      "Vitamin K antagonism impairs fetal bone/cartilage synthesis and carries high embryopathy and fetal hemorrhage risk.",
    actionStep:
      "Do NOT stop abruptly on your own. Call your doctor or OB urgently to discuss pregnancy-safe anticoagulation.",
    fdaCitation:
      "OpenFDA Warfarin Boxed Warning: Contraindicated in pregnancy except in women with mechanical heart valves at high thromboembolic risk.",
  },
  {
    id: "preg-ace-arb-fetal",
    profile: "pregnant",
    ingredients: ["lisinopril", "losartan"],
    severity: "CRITICAL",
    title: "Pregnancy Warning: Blood Pressure Med Can Harm Baby",
    plainExplanation:
      "Lisinopril and Losartan can cause serious kidney injury or harm to an unborn baby during pregnancy.",
    clinicalMechanism:
      "Renin-angiotensin system blockade impairs fetal renal perfusion, causing oligohydramnios, skull hypoplasia, and fetal demise.",
    actionStep:
      "Contact your doctor promptly to switch to a pregnancy-safe blood pressure medicine.",
    fdaCitation:
      "OpenFDA Lisinopril/Losartan Boxed Warning: Discontinue immediately when pregnancy is detected.",
  },
  {
    id: "preg-methotrexate-contra",
    profile: "pregnant",
    ingredients: ["methotrexate"],
    severity: "CRITICAL",
    title: "Pregnancy Danger: Methotrexate Strictly Unsafe",
    plainExplanation:
      "Methotrexate can cause severe birth defects or pregnancy loss and must not be used during pregnancy.",
    clinicalMechanism:
      "Folate antagonism disrupts fetal DNA synthesis and organogenesis.",
    actionStep:
      "Contact your prescribing specialist immediately for urgent review.",
    fdaCitation:
      "OpenFDA Methotrexate Boxed Warning: Embryo-fetal toxicity; contraindicated in pregnancy for non-oncologic use.",
  },
  {
    id: "preg-statin-stop",
    profile: "pregnant",
    ingredients: ["atorvastatin", "simvastatin"],
    severity: "CAUTION",
    title: "Pregnancy Check: Review Cholesterol Statin",
    plainExplanation:
      "Cholesterol statins are typically paused during pregnancy unless a specialist advises continuing for very high risk.",
    clinicalMechanism:
      "Cholesterol synthesis is required for normal fetal development; routine statin therapy is usually discontinued when pregnancy is confirmed.",
    actionStep:
      "Ask your doctor or OB whether to pause this statin during pregnancy.",
    fdaCitation:
      "FDA Statin Pregnancy Update (2021): Discontinue statins in most pregnant patients upon pregnancy recognition.",
  },
  {
    id: "preg-cipro-avoid",
    profile: "pregnant",
    ingredients: ["ciprofloxacin"],
    severity: "CAUTION",
    title: "Pregnancy Check: Confirm Safer Antibiotic Option",
    plainExplanation:
      "Doctors usually prefer safer first-line antibiotics during pregnancy unless no alternative works.",
    clinicalMechanism:
      "Fluoroquinolones carry precautionary fetal cartilage toxicity signals in animal studies.",
    actionStep:
      "Ask your clinician or pharmacist if a pregnancy-preferred antibiotic is available.",
    fdaCitation:
      "CDC/OpenFDA Ciprofloxacin Label: Reserve for infections without safer alternatives in pregnancy.",
  },
  {
    id: "child-aspirin-reye",
    profile: "child",
    ingredients: ["aspirin"],
    severity: "CRITICAL",
    title: "Child Warning: Reye's Syndrome Risk (No Aspirin)",
    plainExplanation:
      "Never give Aspirin (or Excedrin) to children or teens with fever or flu symptoms. It can trigger rare but life-threatening brain and liver swelling.",
    clinicalMechanism:
      "Salicylate exposure during viral illness (influenza, varicella) is strongly linked to hepatic mitochondrial injury in Reye's syndrome.",
    actionStep:
      "Avoid Aspirin completely in children and ask a pediatrician about weight-based dosing.",
    fdaCitation:
      "FDA/CDC Pediatric Warning: Do not give aspirin to children or teenagers with viral illness due to Reye's syndrome risk.",
  },
  {
    id: "child-opioid-breathing",
    profile: "child",
    ingredients: ["oxycodone", "hydrocodone", "tramadol"],
    severity: "CRITICAL",
    title: "Child Warning: Severe Breathing Risk (Opioid)",
    plainExplanation:
      "Strong opioid pain medicines (especially Tramadol) can cause dangerous slowed breathing in children and adolescents.",
    clinicalMechanism:
      "Heightened pediatric sensitivity and CYP2D6 ultra-rapid metabolism risks fatal respiratory depression.",
    actionStep:
      "Do not give unless specifically prescribed and weight-dosed by a pediatric specialist.",
    fdaCitation:
      "FDA Boxed Warning (2017): Tramadol contraindicated in children under 12 years.",
  },
  {
    id: "child-otc-cold-cough",
    profile: "child",
    ingredients: ["dextromethorphan", "doxylamine", "diphenhydramine"],
    severity: "CAUTION",
    title: "Child Check: Avoid Multi-Symptom Cold Syrups",
    plainExplanation:
      "Multi-symptom cough and cold syrups can cause accidental overdose or heavy drowsiness in young children.",
    clinicalMechanism:
      "Multiple active ingredients increase dosing errors; antihistamines/antitussives lack benefit and pose sedation risks in young children.",
    actionStep:
      "Check the child's exact age and weight with a pharmacist before giving any cold medicine.",
    fdaCitation:
      "FDA & American Academy of Pediatrics: Do not give OTC cough and cold medicines to children under 4 to 6 years.",
  },
];

interface DeterministicRule {
  id: string;
  groupA: string[];
  groupB: string[];
  severity: Exclude<Severity, "SAFE">;
  type: "INTERACTION" | "TIMING_CONFLICT";
  title: string;
  plainExplanation: string;
  clinicalMechanism: string;
  actionStep: string;
  fdaCitation: string;
}

/**
 * Escalate-only severity function (inspired by Solace's deterministic safety floor).
 * By design, risk can ONLY move upward (SAFE -> CAUTION -> CRITICAL), never downgrade.
 */
const SEVERITY_RANK: Record<Severity, number> = {
  SAFE: 0,
  CAUTION: 1,
  CRITICAL: 2,
};

export function escalateSeverity(current: Severity, incoming: Severity): Severity {
  return SEVERITY_RANK[incoming] > SEVERITY_RANK[current] ? incoming : current;
}

/**
 * FDA-grounded deterministic clinical interaction ruleset.
 * Covers major bleeding, hepatotoxicity, serotonin syndrome, renal injury,
 * severe hypotension, arrhythmia, and absorption-blocking conflicts.
 */
export const DETERMINISTIC_RULES: DeterministicRule[] = [
  {
    id: "warfarin-nsaid-bleeding",
    groupA: ["warfarin", "apixaban"],
    groupB: ["ibuprofen", "naproxen"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Severe Internal Bleeding Risk (Blood Thinner + NSAID)",
    plainExplanation:
      "Taking this painkiller with your blood thinner makes dangerous stomach or internal bleeding much more likely.",
    clinicalMechanism:
      "Additive anticoagulant + antiplatelet effects combined with NSAID-induced gastric mucosal injury.",
    actionStep:
      "Do NOT combine without explicit approval from your doctor. Ask your pharmacist about safer pain options.",
    fdaCitation:
      "OpenFDA Warfarin/Apixaban & NSAID Boxed Warnings: Concomitant NSAIDs markedly increase serious GI bleeding risk.",
  },
  {
    id: "warfarin-aspirin-bleeding",
    groupA: ["warfarin", "apixaban"],
    groupB: ["aspirin"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "High Bleeding Risk (Blood Thinner + Aspirin)",
    plainExplanation:
      "Combining a blood thinner with Aspirin thins your blood twice as much and raises serious bleeding risk.",
    clinicalMechanism:
      "Dual antithrombotic therapy (coagulation cascade inhibition + irreversible COX-1 platelet inhibition).",
    actionStep:
      "Confirm with your prescribing doctor whether dual therapy was specifically intended and monitor for bruising or dark stools.",
    fdaCitation:
      "OpenFDA Warfarin Label (Section 7): Antiplatelet agents including aspirin increase bleeding risk.",
  },
  {
    id: "nitrate-pde5-hypotension",
    groupA: ["sildenafil"],
    groupB: ["nitroglycerin"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Life-Threatening Blood Pressure Drop (Nitrate + Sildenafil)",
    plainExplanation:
      "Taking these two medicines together can cause your blood pressure to crash to dangerous levels.",
    clinicalMechanism:
      "Synergistic cGMP-mediated vasodilation leading to severe, refractory hypotension.",
    actionStep:
      "NEVER take together. Seek immediate medical advice if both are on your medication list.",
    fdaCitation:
      "OpenFDA Sildenafil Contraindications (Section 4): Absolutely contraindicated with organic nitrates.",
  },
  {
    id: "ssri-serotonergic-syndrome",
    groupA: ["sertraline", "fluoxetine"],
    groupB: ["tramadol", "dextromethorphan"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Serotonin Syndrome Risk (Antidepressant + Cough/Pain Med)",
    plainExplanation:
      "Mixing this antidepressant with Tramadol or Dextromethorphan (found in NyQuil/DayQuil) can trigger dangerous serotonin buildup, confusion, or rapid heart rate.",
    clinicalMechanism:
      "Excessive central nervous system serotonergic activity via dual reuptake inhibition.",
    actionStep:
      "Avoid OTC cough syrups containing Dextromethorphan and ask your pharmacist for a safe alternative.",
    fdaCitation:
      "OpenFDA Sertraline/Fluoxetine Drug Interactions: Serotonin syndrome risk with tramadol and dextromethorphan.",
  },
  {
    id: "clopidogrel-omeprazole",
    groupA: ["clopidogrel"],
    groupB: ["omeprazole"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Reduced Heart Protection (Clopidogrel + Omeprazole)",
    plainExplanation:
      "Omeprazole blocks your body from activating Clopidogrel, leaving you less protected against blood clots and heart attack.",
    clinicalMechanism:
      "CYP2C19 inhibition by omeprazole prevents conversion of clopidogrel prodrug to its active metabolite.",
    actionStep:
      "Ask your doctor or pharmacist about switching to a non-interacting acid reducer (such as pantoprazole or famotidine).",
    fdaCitation:
      "OpenFDA Clopidogrel Boxed Warning & Section 7: Avoid concomitant use with omeprazole.",
  },
  {
    id: "ace-potassium-hyperkalemia",
    groupA: ["lisinopril", "losartan"],
    groupB: ["spironolactone", "potassium"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Dangerous High Potassium Risk (Hyperkalemia)",
    plainExplanation:
      "Both medicines raise potassium in your blood. Too much potassium can cause dangerous heart rhythm problems.",
    clinicalMechanism:
      "Reduced aldosterone-mediated renal potassium excretion leading to serum potassium accumulation.",
    actionStep:
      "Do not take extra potassium supplements without doctor lab monitoring.",
    fdaCitation:
      "OpenFDA Lisinopril/Spironolactone Label (Section 7): Coadministration increases risk of severe hyperkalemia.",
  },
  {
    id: "simvastatin-clarithromycin",
    groupA: ["simvastatin"],
    groupB: ["clarithromycin"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Severe Muscle Breakdown Risk (Statin + Antibiotic)",
    plainExplanation:
      "This antibiotic stops your body from clearing Simvastatin, causing toxic buildup that can damage muscles and kidneys.",
    clinicalMechanism:
      "Strong CYP3A4 inhibition dramatically elevates simvastatin plasma concentrations (rhabdomyolysis risk).",
    actionStep:
      "Ask your doctor if Simvastatin should be temporarily paused while taking Clarithromycin.",
    fdaCitation:
      "OpenFDA Simvastatin Contraindications (Section 4): Contraindicated with strong CYP3A4 inhibitors including clarithromycin.",
  },
  {
    id: "digoxin-amiodarone",
    groupA: ["digoxin"],
    groupB: ["amiodarone"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Digoxin Toxicity Risk",
    plainExplanation:
      "Amiodarone can double the amount of Digoxin in your body, leading to nausea, vision changes, or dangerous heart rhythms.",
    clinicalMechanism:
      "P-glycoprotein inhibition reduces renal and non-renal digoxin clearance.",
    actionStep:
      "Doctors typically cut the Digoxin dose in half and monitor blood levels. Confirm your dose with your clinic.",
    fdaCitation:
      "OpenFDA Amiodarone/Digoxin Label: Reduce digoxin dose by ~50% when starting amiodarone.",
  },
  {
    id: "methotrexate-nsaid",
    groupA: ["methotrexate"],
    groupB: ["ibuprofen", "naproxen", "aspirin"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Methotrexate Toxicity Risk (Methotrexate + NSAID)",
    plainExplanation:
      "Common painkillers like Ibuprofen or Naproxen can trap Methotrexate in your body at toxic levels.",
    clinicalMechanism:
      "NSAIDs decrease renal tubular secretion of methotrexate, elevating systemic toxicity.",
    actionStep:
      "Avoid over-the-counter NSAIDs unless your rheumatologist explicitly approved them.",
    fdaCitation:
      "OpenFDA Methotrexate Boxed Warning: Concomitant NSAIDs can elevate and prolong serum methotrexate levels.",
  },
  {
    id: "lithium-nsaid",
    groupA: ["lithium"],
    groupB: ["ibuprofen", "naproxen"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Lithium Toxicity Risk (Lithium + NSAID)",
    plainExplanation:
      "Taking Ibuprofen or Naproxen with Lithium can push Lithium levels too high, causing tremors, confusion, or kidney harm.",
    clinicalMechanism:
      "Prostaglandin inhibition reduces renal lithium clearance, increasing plasma lithium concentrations.",
    actionStep:
      "Avoid OTC NSAIDs and check with your doctor or pharmacist before taking pain relievers.",
    fdaCitation:
      "OpenFDA Lithium Carbonate Label (Section 7): NSAIDs increase plasma lithium levels and toxicity risk.",
  },
  {
    id: "ace-nsaid-kidney",
    groupA: ["lisinopril", "losartan"],
    groupB: ["ibuprofen", "naproxen"],
    severity: "CAUTION",
    type: "INTERACTION",
    title: "Kidney Strain & Reduced Blood Pressure Control",
    plainExplanation:
      "Taking Ibuprofen or Naproxen regularly can make your blood pressure medicine work less well and strain your kidneys.",
    clinicalMechanism:
      "NSAID-induced afferent arteriolar vasoconstriction opposes ACEi/ARB efferent dilation, lowering GFR.",
    actionStep:
      "Limit NSAID use and ask your pharmacist for a safer pain option for blood pressure patients.",
    fdaCitation:
      "OpenFDA Lisinopril/Losartan Label (Section 7): NSAIDs may attenuate antihypertensive effect and impair renal function.",
  },
  {
    id: "duplicate-nsaid-class",
    groupA: ["ibuprofen"],
    groupB: ["naproxen", "aspirin"],
    severity: "CAUTION",
    type: "INTERACTION",
    title: "Double NSAID / Stomach Bleeding Risk",
    plainExplanation:
      "Taking two NSAID pain relievers together does not give better relief, and it doubles your risk of stomach ulcers and bleeding.",
    clinicalMechanism:
      "Redundant COX-1/COX-2 inhibition without additive analgesia; ibuprofen can also blunt low-dose aspirin cardioprotection.",
    actionStep:
      "Stick to one NSAID at a time and check with a pharmacist if you take daily low-dose Aspirin.",
    fdaCitation:
      "OpenFDA NSAID Labeling: Avoid concomitant use of multiple NSAIDs.",
  },
  {
    id: "opioid-sedating-antihistamine",
    groupA: ["oxycodone", "hydrocodone", "tramadol"],
    groupB: ["doxylamine", "diphenhydramine"],
    severity: "CRITICAL",
    type: "INTERACTION",
    title: "Dangerous Sedation & Slowed Breathing Risk",
    plainExplanation:
      "Mixing opioid pain medicine with sedating sleep/cold medicines (like NyQuil or Benadryl) can cause extreme drowsiness or dangerously slow breathing.",
    clinicalMechanism:
      "Additive central nervous system (CNS) and respiratory depression.",
    actionStep:
      "Do not take sedating cold or allergy medicines while using prescription opioid pain relievers.",
    fdaCitation:
      "OpenFDA Opioid Boxed Warning: Concomitant CNS depressants risk profound sedation and respiratory depression.",
  },
  {
    id: "levothyroxine-mineral-absorption",
    groupA: ["levothyroxine"],
    groupB: ["calcium carbonate", "iron"],
    severity: "CAUTION",
    type: "TIMING_CONFLICT",
    title: "Timing Conflict: Antacid/Mineral Blocks Thyroid Medicine",
    plainExplanation:
      "Calcium (like Tums) or Iron sticks to Levothyroxine in your stomach so your body cannot absorb it.",
    clinicalMechanism:
      "Chelation / adsorption in the GI tract markedly reduces levothyroxine bioavailability.",
    actionStep:
      "Take Levothyroxine first thing in the morning on an empty stomach, and wait at least 4 hours before taking Calcium, Tums, or Iron.",
    fdaCitation:
      "OpenFDA Levothyroxine Label (Section 7): Separate administration from calcium/iron salts by at least 4 hours.",
  },
  {
    id: "cipro-mineral-absorption",
    groupA: ["ciprofloxacin"],
    groupB: ["calcium carbonate", "iron"],
    severity: "CAUTION",
    type: "TIMING_CONFLICT",
    title: "Timing Conflict: Antacid/Iron Weakens Antibiotic",
    plainExplanation:
      "Calcium (Tums) or Iron blocks Ciprofloxacin from entering your bloodstream, so your infection may not heal.",
    clinicalMechanism:
      "Divalent/trivalent cation chelation reduces fluoroquinolone GI absorption by up to 90%.",
    actionStep:
      "Take Ciprofloxacin at least 2 hours before or 6 hours after Tums, Calcium, or Iron.",
    fdaCitation:
      "OpenFDA Ciprofloxacin Label (Section 7): Avoid concurrent multivalent cation antacids/minerals.",
  },
];

export function runDeterministicSafetyFloor(
  drugs: NormalizedDrug[],
  patientProfile: PatientProfile = "adult"
): {
  overallSeverity: Severity;
  alerts: SafetyAlert[];
} {
  let overallSeverity: Severity = "SAFE";
  const alerts: SafetyAlert[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < drugs.length; i++) {
    for (let j = i + 1; j < drugs.length; j++) {
      const drugA = drugs[i];
      const drugB = drugs[j];

      // 1. Duplicate Active Ingredient Check (CRITICAL for Acetaminophen / high-risk ingredients)
      const shared = drugA.activeIngredients.filter((ing) =>
        drugB.activeIngredients.includes(ing)
      );
      if (shared.length > 0) {
        const key = `dup-${[drugA.id, drugB.id].sort().join("-")}-${shared.join(",")}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          const isAcetaminophen = shared.includes("acetaminophen");
          const severity: Exclude<Severity, "SAFE"> = isAcetaminophen
            ? "CRITICAL"
            : "CRITICAL";
          overallSeverity = escalateSeverity(overallSeverity, severity);

          alerts.push({
            id: key,
            severity,
            type: "DUPLICATE_INGREDIENT",
            drugIds: [drugA.id, drugB.id],
            drugNames: [drugA.normalizedName, drugB.normalizedName],
            sharedOrConflictingIngredients: shared,
            title: isAcetaminophen
              ? "Hidden Duplicate Acetaminophen (Liver Overdose Risk)"
              : `Duplicate Active Ingredient Detected (${shared.join(", ")})`,
            plainExplanation: isAcetaminophen
              ? `Both ${drugA.normalizedName} and ${drugB.normalizedName} contain Acetaminophen. Taking both together can easily exceed the safe daily limit and cause severe liver damage.`
              : `Both ${drugA.normalizedName} and ${drugB.normalizedName} contain the exact same active medicine (${shared.join(", ")}). Taking both doubles your dose accidentally.`,
            clinicalMechanism: isAcetaminophen
              ? "Cumulative acetaminophen intake >4,000 mg/24h overwhelms hepatic glutathione stores, forming toxic NAPQI metabolite."
              : "Therapeutic duplication leading to supratherapeutic dosing and avoidable adverse drug events.",
            actionStep:
              "Stop and check with your pharmacist before taking both. Never stack two products with the same active ingredient.",
            fdaCitation: isAcetaminophen
              ? "FDA Acetaminophen Liver Warning: Do not use with any other drug containing acetaminophen (prescription or nonprescription)."
              : "WHO Medication Without Harm: Eliminate unintentional therapeutic duplication.",
            source: "DETERMINISTIC_SAFETY_FLOOR",
          });
        }
      }

      // 2. Deterministic Drug-Pair Interaction & Timing Ruleset
      for (const rule of DETERMINISTIC_RULES) {
        const matchAB =
          drugA.activeIngredients.some((ing) => rule.groupA.includes(ing)) &&
          drugB.activeIngredients.some((ing) => rule.groupB.includes(ing));
        const matchBA =
          drugB.activeIngredients.some((ing) => rule.groupA.includes(ing)) &&
          drugA.activeIngredients.some((ing) => rule.groupB.includes(ing));

        if (matchAB || matchBA) {
          const key = `rule-${rule.id}-${[drugA.id, drugB.id].sort().join("-")}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            overallSeverity = escalateSeverity(overallSeverity, rule.severity);

            const conflicting = Array.from(
              new Set([
                ...drugA.activeIngredients.filter(
                  (x) => rule.groupA.includes(x) || rule.groupB.includes(x)
                ),
                ...drugB.activeIngredients.filter(
                  (x) => rule.groupA.includes(x) || rule.groupB.includes(x)
                ),
              ])
            );

            alerts.push({
              id: key,
              severity: rule.severity,
              type: rule.type,
              drugIds: [drugA.id, drugB.id],
              drugNames: [drugA.normalizedName, drugB.normalizedName],
              sharedOrConflictingIngredients: conflicting,
              title: rule.title,
              plainExplanation: rule.plainExplanation,
              clinicalMechanism: rule.clinicalMechanism,
              actionStep: rule.actionStep,
              fdaCitation: rule.fdaCitation,
              source: "DETERMINISTIC_SAFETY_FLOOR",
            });
          }
        }
      }

      // 3. Tier 2: Dynamic Live OpenFDA Cross-Label Interaction Scanner (Covers 1,000+ FDA drugs)
      const pairAlreadyFlagged = alerts.some(
        (a) =>
          (a.drugIds[0] === drugA.id && a.drugIds[1] === drugB.id) ||
          (a.drugIds[0] === drugB.id && a.drugIds[1] === drugA.id)
      );

      if (!pairAlreadyFlagged) {
        const crossMatch = scanCrossLabelMention(drugA, drugB) ?? scanCrossLabelMention(drugB, drugA);
        if (crossMatch) {
          const key = `openfda-cross-${[drugA.id, drugB.id].sort().join("-")}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            overallSeverity = escalateSeverity(overallSeverity, crossMatch.severity);
            alerts.push({
              id: key,
              severity: crossMatch.severity,
              type: "INTERACTION",
              drugIds: [drugA.id, drugB.id],
              drugNames: [drugA.normalizedName, drugB.normalizedName],
              sharedOrConflictingIngredients: [
                crossMatch.sourceDrug.activeIngredients[0] ?? crossMatch.sourceDrug.rawName.toLowerCase(),
                crossMatch.matchedIngredient,
              ],
              title: `Live OpenFDA Label Match: ${crossMatch.sourceDrug.normalizedName} + ${crossMatch.targetDrug.normalizedName}`,
              plainExplanation: `The official FDA label for ${crossMatch.sourceDrug.normalizedName} explicitly flags an interaction or warning involving ${crossMatch.matchedIngredient}.`,
              clinicalMechanism: crossMatch.sentence,
              actionStep:
                "Confirm this combination with your pharmacist or doctor before taking both together.",
              fdaCitation: `Live OpenFDA ${crossMatch.section}: "${crossMatch.sentence}"`,
              source: "OPENFDA_LABEL",
            });
          }
        }
      }
    }
  }

  // 4. Profile-Specific Safety Floor (Track 04: Tier 1 Curated + Tier 2 Live OpenFDA Pregnancy/Pediatric Scan)
  if (patientProfile !== "adult") {
    for (const drug of drugs) {
      let matchedTier1Profile = false;

      for (const rule of PROFILE_SAFETY_RULES) {
        if (rule.profile !== patientProfile) continue;
        const hit = drug.activeIngredients.find((ing) => rule.ingredients.includes(ing));
        if (!hit) continue;

        const key = `profile-${rule.id}-${drug.id}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        matchedTier1Profile = true;

        overallSeverity = escalateSeverity(overallSeverity, rule.severity);
        alerts.push({
          id: key,
          severity: rule.severity,
          type: patientProfile === "pregnant" ? "PREGNANCY_SAFETY" : "PEDIATRIC_SAFETY",
          drugIds: [drug.id, drug.id],
          drugNames: [
            drug.normalizedName,
            patientProfile === "pregnant" ? "Pregnancy" : "Child Safety",
          ],
          sharedOrConflictingIngredients: [hit],
          title: rule.title,
          plainExplanation: rule.plainExplanation,
          clinicalMechanism: rule.clinicalMechanism,
          actionStep: rule.actionStep,
          fdaCitation: rule.fdaCitation,
          source: "DETERMINISTIC_SAFETY_FLOOR",
        });
      }

      // Tier 2 Dynamic OpenFDA Pregnancy / Pediatric Label Scanner for drugs outside Tier 1
      if (!matchedTier1Profile) {
        const dynamicHit = scanOpenFdaProfileSection(drug, patientProfile);
        if (dynamicHit) {
          const key = `openfda-profile-${patientProfile}-${drug.id}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            overallSeverity = escalateSeverity(overallSeverity, dynamicHit.severity);
            alerts.push({
              id: key,
              severity: dynamicHit.severity,
              type: patientProfile === "pregnant" ? "PREGNANCY_SAFETY" : "PEDIATRIC_SAFETY",
              drugIds: [drug.id, drug.id],
              drugNames: [
                drug.normalizedName,
                patientProfile === "pregnant" ? "Pregnancy" : "Child Safety",
              ],
              sharedOrConflictingIngredients: [drug.activeIngredients[0] ?? drug.rawName.toLowerCase()],
              title: dynamicHit.title,
              plainExplanation: dynamicHit.plainExplanation,
              clinicalMechanism: dynamicHit.clinicalMechanism,
              actionStep: dynamicHit.actionStep,
              fdaCitation: `OpenFDA ${drug.normalizedName} Label (${dynamicHit.section}): "${dynamicHit.sentence}"`,
              source: "OPENFDA_LABEL",
            });
          }
        }
      }
    }
  }

  // Sort CRITICAL first, then CAUTION
  alerts.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);

  return { overallSeverity, alerts };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractMatchingSentence(text: string, term: string): string | null {
  const re = new RegExp(`\\b${escapeRegex(term)}\\b`, "i");
  const match = re.exec(text);
  if (!match) return null;
  const idx = match.index;
  const start = Math.max(0, text.lastIndexOf(".", idx) + 1);
  const endDot = text.indexOf(".", idx + term.length);
  const end = endDot === -1 ? Math.min(text.length, idx + 220) : Math.min(endDot + 1, start + 280);
  return text.slice(start, end).trim();
}

function scanCrossLabelMention(
  sourceDrug: NormalizedDrug,
  targetDrug: NormalizedDrug
): {
  sourceDrug: NormalizedDrug;
  targetDrug: NormalizedDrug;
  matchedIngredient: string;
  section: "Contraindications" | "Drug Interactions";
  severity: Exclude<Severity, "SAFE">;
  sentence: string;
} | null {
  const contraText = sourceDrug.fdaWarnings.fullContraindicationsText;
  const interText = sourceDrug.fdaWarnings.fullInteractionsText;
  if (!contraText && !interText) return null;

  for (const ing of targetDrug.activeIngredients) {
    if (!ing || ing.length < 4) continue;

    if (contraText) {
      const sentence = extractMatchingSentence(contraText, ing);
      if (sentence) {
        return {
          sourceDrug,
          targetDrug,
          matchedIngredient: ing,
          section: "Contraindications",
          severity: "CRITICAL",
          sentence,
        };
      }
    }

    if (interText) {
      const sentence = extractMatchingSentence(interText, ing);
      if (sentence) {
        const isCritical = /\b(contraindicated|fatal|life-threatening|avoid concomitant|do not coadminister|boxed warning|severe bleeding|rhabdomyolysis)\b/i.test(
          sentence
        );
        return {
          sourceDrug,
          targetDrug,
          matchedIngredient: ing,
          section: "Drug Interactions",
          severity: isCritical ? "CRITICAL" : "CAUTION",
          sentence,
        };
      }
    }
  }
  return null;
}

function extractMatchingSentenceByRegex(text: string, re: RegExp): string | null {
  const match = re.exec(text);
  if (!match) return null;
  const idx = match.index;
  const start = Math.max(0, text.lastIndexOf(".", idx) + 1);
  const endDot = text.indexOf(".", idx + match[0].length);
  const end = endDot === -1 ? Math.min(text.length, idx + 220) : Math.min(endDot + 1, start + 260);
  return text.slice(start, end).trim();
}

function scanOpenFdaProfileSection(
  drug: NormalizedDrug,
  profile: "pregnant" | "child"
): {
  section: "Pregnancy" | "Pediatric Use";
  severity: Exclude<Severity, "SAFE">;
  title: string;
  plainExplanation: string;
  clinicalMechanism: string;
  actionStep: string;
  sentence: string;
} | null {
  if (profile === "pregnant") {
    const raw = drug.fdaWarnings.fullPregnancyText || drug.fdaWarnings.pregnancySnippet;
    if (!raw) return null;

    const critRe =
      /\b(contraindicated|fetal harm|embryo-?fetal toxicity|cause fetal|fetal death|boxed warning|do not use in pregnan|avoid.{0,25}pregnan|premature closure of the ductus|oligohydramnios|teratogen|major birth defects)\b/i;
    const critSentence = extractMatchingSentenceByRegex(raw, critRe);
    if (critSentence) {
      return {
        section: "Pregnancy",
        severity: "CRITICAL",
        title: `FDA Pregnancy Warning: Check ${drug.normalizedName}`,
        plainExplanation: `The official FDA label for ${drug.normalizedName} includes a serious pregnancy warning. Do not start or continue it during pregnancy without confirming with your OB or midwife.`,
        clinicalMechanism: "Extracted live from OpenFDA drug labeling pregnancy section.",
        actionStep:
          "Pause before taking and ask your OB, midwife, or pharmacist about a pregnancy-safe alternative.",
        sentence: critSentence,
      };
    }

    const cautRe =
      /\b(risk to (the )?fetus|potential risk|only if.{0,30}potential benefit|not recommended|should be used during pregnancy only|neonatal|third trimester|second trimester|consult.{0,25}healthcare|breast ?feeding|lactation)\b/i;
    const cautSentence = extractMatchingSentenceByRegex(raw, cautRe);
    if (cautSentence) {
      return {
        section: "Pregnancy",
        severity: "CAUTION",
        title: `Pregnancy Check: Review ${drug.normalizedName} FDA Label`,
        plainExplanation: `The official FDA label advises reviewing ${drug.normalizedName} with a doctor or midwife before using it during pregnancy or breastfeeding.`,
        clinicalMechanism: "Extracted live from OpenFDA drug labeling pregnancy section.",
        actionStep: "Confirm safety and timing with your OB, midwife, or pharmacist.",
        sentence: cautSentence,
      };
    }
    return null;
  }

  // Pediatric Use live OpenFDA scanner
  const raw = drug.fdaWarnings.fullPediatricText || drug.fdaWarnings.pediatricSnippet;
  if (!raw) return null;

  const critRe =
    /\b(contraindicated|do not use in (pediatric|children)|fatal|life-threatening|reye'?s syndrome|respiratory depression)\b/i;
  const critSentence = extractMatchingSentenceByRegex(raw, critRe);
  if (critSentence) {
    return {
      section: "Pediatric Use",
      severity: "CRITICAL",
      title: `FDA Child Warning: Avoid ${drug.normalizedName}`,
      plainExplanation: `The official FDA label for ${drug.normalizedName} includes a serious safety warning for children. Check with a pediatrician before giving any dose.`,
      clinicalMechanism: "Extracted live from OpenFDA drug labeling pediatric_use section.",
      actionStep: "Do NOT give without explicit guidance from a pediatrician or pharmacist.",
      sentence: critSentence,
    };
  }

  const cautRe =
    /\b(safety and effectiveness.{0,45}not been established|not established|not recommended|younger than|under \d+ years|weight-based|adjust.{0,20}dos)\b/i;
  const cautSentence = extractMatchingSentenceByRegex(raw, cautRe);
  if (cautSentence) {
    return {
      section: "Pediatric Use",
      severity: "CAUTION",
      title: `Child Check: Review ${drug.normalizedName} With Pediatrician`,
      plainExplanation: `The official FDA label notes age limits or limited pediatric data for ${drug.normalizedName}. Always confirm exact child dosing by age and weight.`,
      clinicalMechanism: "Extracted live from OpenFDA drug labeling pediatric_use section.",
      actionStep: "Ask your pediatrician or pharmacist before giving this medicine to a child.",
      sentence: cautSentence,
    };
  }
  return null;
}

export function build24HourSchedule(
  drugs: NormalizedDrug[],
  alerts: SafetyAlert[]
): ScheduleItem[] {
  const criticalDrugIds = new Set<string>();
  for (const alert of alerts) {
    if (alert.severity === "CRITICAL") {
      criticalDrugIds.add(alert.drugIds[0]);
      criticalDrugIds.add(alert.drugIds[1]);
    }
  }

  const hasLevothyroxine = drugs.some((d) => d.activeIngredients.includes("levothyroxine"));
  const items: ScheduleItem[] = [];

  for (const drug of drugs) {
    const lowerFreq = drug.frequency.toLowerCase();
    const ings = drug.activeIngredients;
    const isCritical = criticalDrugIds.has(drug.id);

    let slots: TimeSlot[] = ["morning"];
    let withFood: ScheduleItem["withFood"] = "ANY";
    let spacingNote: string | undefined;

    if (ings.includes("levothyroxine")) {
      slots = ["morning"];
      withFood = "EMPTY_STOMACH";
      spacingNote = "Take 30 to 60 min before breakfast; keep 4 hrs away from calcium or iron.";
    } else if (ings.includes("calcium carbonate") || ings.includes("iron")) {
      slots = [hasLevothyroxine ? "midday" : "morning"];
      withFood = "WITH_FOOD";
      if (hasLevothyroxine) {
        spacingNote = "Auto-shifted to Midday (4+ hours after Levothyroxine) to prevent blocking absorption.";
      }
    } else if (ings.includes("atorvastatin") || ings.includes("simvastatin") || lowerFreq.includes("bedtime") || lowerFreq.includes("nyquil")) {
      slots = ["bedtime"];
      withFood = "ANY";
    } else if (ings.includes("warfarin")) {
      slots = ["evening"];
      withFood = "ANY";
      spacingNote = "Take at the same time every evening; keep vitamin K (leafy greens) consistent.";
    } else if (lowerFreq.includes("bid") || lowerFreq.includes("twice")) {
      slots = ["morning", "evening"];
      withFood = lowerFreq.includes("meal") || lowerFreq.includes("food") || ings.includes("metformin") ? "WITH_FOOD" : "ANY";
    } else if (lowerFreq.includes("tid") || lowerFreq.includes("three")) {
      slots = ["morning", "midday", "evening"];
      withFood = "WITH_FOOD";
    } else if (lowerFreq.includes("prn") || lowerFreq.includes("needed")) {
      slots = [ings.includes("doxylamine") || ings.includes("diphenhydramine") ? "bedtime" : "midday"];
      withFood = ings.includes("ibuprofen") || ings.includes("naproxen") ? "WITH_FOOD" : "ANY";
      spacingNote = "Only take when needed. Do not take automatically every day.";
    } else {
      slots = ["morning"];
      withFood = lowerFreq.includes("food") || lowerFreq.includes("meal") ? "WITH_FOOD" : "ANY";
    }

    for (const slot of slots) {
      items.push({
        drugId: drug.id,
        drugName: drug.normalizedName,
        dose: drug.dose,
        slot,
        pillsPerDose: 1,
        withFood,
        simpleInstruction:
          withFood === "EMPTY_STOMACH"
            ? "Take 1 pill with plain water BEFORE eating."
            : withFood === "WITH_FOOD"
            ? "Take 1 pill WITH a meal or snack."
            : "Take 1 pill with a glass of water.",
        spacingNote,
        hasCriticalAlert: isCritical,
      });
    }
  }

  return items;
}

export function generatePharmacistQuestions(
  drugs: NormalizedDrug[],
  alerts: SafetyAlert[]
): string[] {
  const questions: string[] = [];

  for (const alert of alerts.slice(0, 3)) {
    if (alert.type === "PREGNANCY_SAFETY") {
      questions.push(
        `I am pregnant. Is ${alert.drugNames[0]} safe right now, or what safer pregnancy option should I use instead?`
      );
    } else if (alert.type === "PEDIATRIC_SAFETY") {
      questions.push(
        `Is ${alert.drugNames[0]} safe for my child's exact age and weight, and what safer option do you recommend?`
      );
    } else if (alert.type === "DUPLICATE_INGREDIENT") {
      questions.push(
        `Both ${alert.drugNames[0]} and ${alert.drugNames[1]} contain ${alert.sharedOrConflictingIngredients.join(", ")}. Which one should I stop so I do not accidentally overdose?`
      );
    } else if (alert.type === "TIMING_CONFLICT") {
      questions.push(
        `How many hours apart should I space ${alert.drugNames[0]} and ${alert.drugNames[1]} so both medicines absorb properly?`
      );
    } else {
      questions.push(
        `Is there a safer alternative to ${alert.drugNames[1]} that does not conflict with ${alert.drugNames[0]}?`
      );
    }
  }

  if (questions.length === 0) {
    questions.push(
      "Are there any over-the-counter painkillers, cold medicines, or herbal supplements I should strictly avoid with this prescription list?"
    );
  }

  questions.push(
    "What exact warning symptoms mean I should stop a medicine and call a clinic or doctor right away?"
  );

  return questions.slice(0, 4);
}
