import { NextRequest, NextResponse } from "next/server";
import { normalizeAndEnrichDrug } from "@/lib/fda";
import { parseMessyClinicalNote } from "@/lib/note-parser";
import {
  build24HourSchedule,
  generatePharmacistQuestions,
  runDeterministicSafetyFloor,
} from "@/lib/safety-engine";
import { MedicationInput, PatientProfile } from "@/lib/types";

interface VapiToolCall {
  id?: string;
  function?: {
    name?: string;
    arguments?: string | Record<string, unknown>;
  };
}

function parseArgs(raw?: string | Record<string, unknown>): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return raw;
}

async function runVoiceSafetyCheck(args: Record<string, unknown>): Promise<string> {
  const note = typeof args.note === "string" ? args.note.trim() : "";
  const rawMeds = Array.isArray(args.medications)
    ? args.medications.map((m) => String(m).trim()).filter(Boolean)
    : [];

  let profile: PatientProfile = "adult";
  if (args.patientProfile === "pregnant" || args.patientProfile === "child" || args.patientProfile === "adult") {
    profile = args.patientProfile;
  }

  let inputs: MedicationInput[] = rawMeds.slice(0, 10).map((name, idx) => ({
    id: `vapi-${idx + 1}`,
    rawName: name,
    isOtc: ["ibuprofen", "advil", "motrin", "naproxen", "aspirin", "tylenol", "nyquil", "dayquil", "tums", "iron", "calcium", "benadryl", "excedrin"].some((k) =>
      name.toLowerCase().includes(k)
    ),
  }));

  if (inputs.length === 0 && note) {
    const parsed = parseMessyClinicalNote(note);
    if (parsed.detectedProfile) profile = parsed.detectedProfile;
    inputs = parsed.medications;
  }

  if (inputs.length === 0) {
    return "Please tell me the exact names of the medicines you are checking, and whether this is for an adult, during pregnancy, or for a child.";
  }

  const normalizedDrugs = await Promise.all(
    inputs.map((m) => normalizeAndEnrichDrug(m, { liveApi: true }))
  );
  const { overallSeverity, alerts } = runDeterministicSafetyFloor(normalizedDrugs, profile);
  const schedule = build24HourSchedule(normalizedDrugs, alerts);
  const questions = generatePharmacistQuestions(normalizedDrugs, alerts);

  const lines: string[] = [];
  lines.push(
    `Checked ${normalizedDrugs.map((d) => d.normalizedName).join(", ")} for a ${profile} patient using live NIH RxNorm and OpenFDA data. Overall status: ${overallSeverity}.`
  );

  if (alerts.length === 0) {
    lines.push("Good news: no major interactions, duplicate ingredients, or profile warnings were found.");
  } else {
    for (const a of alerts.slice(0, 3)) {
      const target = a.drugIds[0] === a.drugIds[1] ? a.drugNames[0] : `${a.drugNames[0]} and ${a.drugNames[1]}`;
      lines.push(`${a.severity} warning for ${target}: ${a.title}. ${a.plainExplanation} Recommended next step: ${a.actionStep}`);
    }
  }

  const recalls = normalizedDrugs.filter((d) => d.activeRecall);
  if (recalls.length > 0) {
    lines.push(
      `Active FDA Recall Notice: ${recalls
        .map((r) => `${r.normalizedName} (${r.activeRecall?.classification})`)
        .join(", ")}.`
    );
  }

  if (overallSeverity !== "CRITICAL") {
    const slotOrder = ["morning", "midday", "evening", "bedtime"] as const;
    const schedSummary = slotOrder
      .map((slot) => {
        const items = schedule.filter((s) => s.slot === slot);
        if (items.length === 0) return null;
        return `${slot}: ${items.map((i) => i.drugName).join(", ")}`;
      })
      .filter(Boolean)
      .join("; ");

    if (schedSummary) {
      lines.push(`Suggested simple daily timing: ${schedSummary}.`);
    }
  } else {
    lines.push(
      "Do not take the conflicting medicines together until a doctor or pharmacist confirms a safe plan."
    );
  }

  if (questions[0]) {
    lines.push(`Good question for your pharmacist: ${questions[0]}`);
  }

  lines.push("Reminder: this is an educational safety guide, not medical advice. Confirm with a licensed doctor or pharmacist.");
  return lines.join(" ");
}

/**
 * Vapi Function Tool webhook endpoint (also accepts direct JSON for testing).
 * Uses ClearRx's exact deterministic OpenFDA + NIH RxNorm safety floor so the voice LLM never guesses drug safety.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Standard Vapi server tool-calls envelope
    const toolCalls: VapiToolCall[] =
      body?.message?.toolCallList || body?.message?.toolCalls || [];

    if (Array.isArray(toolCalls) && toolCalls.length > 0) {
      const results = await Promise.all(
        toolCalls.map(async (tc) => {
          const args = parseArgs(tc.function?.arguments);
          const verdict = await runVoiceSafetyCheck(args);
          return {
            toolCallId: tc.id || "clearrx-call",
            result: verdict,
          };
        })
      );
      return NextResponse.json({ results });
    }

    // Direct JSON fallback for curl/smoke testing
    const verdict = await runVoiceSafetyCheck(body ?? {});
    return NextResponse.json({ result: verdict });
  } catch (err) {
    console.error("ClearRx /api/vapi/check-meds error:", err);
    return NextResponse.json(
      {
        results: [
          {
            toolCallId: "error",
            result:
              "I could not reach the medication safety database right now. Please check with a licensed pharmacist before combining these medicines.",
          },
        ],
      },
      { status: 200 }
    );
  }
}
