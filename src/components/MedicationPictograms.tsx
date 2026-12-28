import React from "react";
import {
  Activity,
  Baby,
  Brain,
  Clock,
  Droplets,
  HeartPulse,
  Moon,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Wind,
  AlertOctagon,
  Flame,
  Ban,
} from "lucide-react";

export type MedicineForm = "capsule" | "tablet" | "liquid" | "combo" | "round";

export function detectMedicineForm(name: string, dose: string, isOtc: boolean): MedicineForm {
  const n = name.toLowerCase();
  const d = dose.toLowerCase();
  if (d.includes("ml") || d.includes("susp") || d.includes("syrup") || n.includes("nyquil") || n.includes("dayquil")) {
    return "liquid";
  }
  if (n.includes("/") || n.includes("percocet") || n.includes("vicodin") || n.includes("excedrin")) {
    return "combo";
  }
  if (d.includes("cap") || n.includes("omeprazole") || n.includes("amoxicillin") || n.includes("fluoxetine")) {
    return "capsule";
  }
  if (isOtc || n.includes("ibuprofen") || n.includes("aspirin") || n.includes("tylenol") || n.includes("tums") || n.includes("calcium") || n.includes("iron")) {
    return "round";
  }
  return "tablet";
}

interface MedicineFormIconProps {
  form: MedicineForm;
  tone?: "teal" | "red" | "amber" | "slate";
  size?: "sm" | "md" | "lg";
}

const TONE_MAP = {
  teal: { bg: "#F0FDFA", border: "#99F6E4", primary: "#0F766E", secondary: "#FFFFFF" },
  red: { bg: "#FEF2F2", border: "#FECACA", primary: "#DC2626", secondary: "#FFFFFF" },
  amber: { bg: "#FFFBEB", border: "#FDE68A", primary: "#D97706", secondary: "#FFFFFF" },
  slate: { bg: "#F5F4F0", border: "#E7E5E0", primary: "#44403C", secondary: "#FFFFFF" },
};

const SIZE_MAP = {
  sm: "h-8 w-8 rounded-lg",
  md: "h-10 w-10 rounded-xl",
  lg: "h-14 w-14 rounded-2xl",
};

/**
 * Custom crisp SVG medicine-form pictograms (inspired by USP / WHO visual labeling)
 * so patients can recognize capsule vs. scored tablet vs. liquid bottle at a glance.
 */
export function MedicineFormIcon({ form, tone = "teal", size = "md" }: MedicineFormIconProps) {
  const c = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border ${SIZE_MAP[size]}`}
      style={{ backgroundColor: c.bg, borderColor: c.border }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="h-[68%] w-[68%]" fill="none">
        {form === "liquid" && (
          <g>
            <rect x="11" y="4" width="10" height="4" rx="1.5" fill={c.primary} />
            <rect x="8" y="8" width="16" height="19" rx="4" fill={c.primary} fillOpacity="0.92" />
            <rect x="11" y="13" width="10" height="8" rx="2" fill={c.secondary} />
            <path d="M14 17h4M16 15v4" stroke={c.primary} strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}
        {form === "capsule" && (
          <g transform="rotate(-38 16 16)">
            <rect x="5" y="10.5" width="11" height="11" rx="5.5" fill={c.primary} />
            <rect x="15" y="10.5" width="12" height="11" rx="5.5" fill={c.secondary} stroke={c.primary} strokeWidth="2" />
            <line x1="16" y1="10.5" x2="16" y2="21.5" stroke={c.primary} strokeWidth="2" />
          </g>
        )}
        {form === "round" && (
          <g>
            <circle cx="16" cy="16" r="10.5" fill={c.primary} />
            <circle cx="16" cy="16" r="7.5" fill={c.secondary} fillOpacity="0.16" />
            <line x1="9.5" y1="16" x2="22.5" y2="16" stroke={c.secondary} strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {form === "combo" && (
          <g>
            <circle cx="11.5" cy="18" r="6.5" fill={c.primary} />
            <line x1="7.5" y1="18" x2="15.5" y2="18" stroke={c.secondary} strokeWidth="1.6" strokeLinecap="round" />
            <g transform="rotate(-35 21 12)">
              <rect x="15" y="8" width="12" height="8" rx="4" fill={c.secondary} stroke={c.primary} strokeWidth="1.9" />
              <path d="M21 8v8" stroke={c.primary} strokeWidth="1.9" />
            </g>
          </g>
        )}
        {form === "tablet" && (
          <g>
            <rect x="5" y="9.5" width="22" height="13" rx="6.5" fill={c.primary} />
            <line x1="16" y1="11.5" x2="16" y2="20.5" stroke={c.secondary} strokeWidth="2" strokeLinecap="round" />
            <rect x="7.5" y="11.8" width="6" height="2.4" rx="1.2" fill={c.secondary} fillOpacity="0.35" />
          </g>
        )}
      </svg>
    </span>
  );
}

export interface PurposeMeta {
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  color: string;
  bg: string;
}

export function getPurposeMeta(drugClass: string, ingredients: string[]): PurposeMeta {
  const s = `${drugClass} ${ingredients.join(" ")}`.toLowerCase();
  if (s.includes("warfarin") || s.includes("apixaban") || s.includes("clopidogrel") || s.includes("anticoag") || s.includes("antiplatelet")) {
    return { label: "Blood flow", Icon: Droplets, color: "text-[#B91C1C]", bg: "bg-[#FEF2F2]" };
  }
  if (s.includes("blood pressure") || s.includes("statin") || s.includes("cholesterol") || s.includes("cardiac") || s.includes("nitrate") || s.includes("antiarrhythmic")) {
    return { label: "Heart", Icon: HeartPulse, color: "text-[#0F766E]", bg: "bg-[#F0FDFA]" };
  }
  if (s.includes("diabet") || s.includes("metformin")) {
    return { label: "Blood sugar", Icon: Activity, color: "text-[#0F766E]", bg: "bg-[#F0FDFA]" };
  }
  if (s.includes("thyroid") || s.includes("levothyroxine")) {
    return { label: "Thyroid", Icon: Sparkles, color: "text-[#B45309]", bg: "bg-[#FFFBEB]" };
  }
  if (s.includes("cold") || s.includes("flu") || s.includes("dextromethorphan")) {
    return { label: "Cold & flu", Icon: Wind, color: "text-[#4338CA]", bg: "bg-[#EEF2FF]" };
  }
  if (s.includes("antihistamine") || s.includes("diphenhydramine") || s.includes("doxylamine")) {
    return { label: "Sleep / allergy", Icon: Moon, color: "text-[#4338CA]", bg: "bg-[#EEF2FF]" };
  }
  if (s.includes("acid") || s.includes("antacid") || s.includes("calcium") || s.includes("omeprazole")) {
    return { label: "Stomach", Icon: Flame, color: "text-[#B45309]", bg: "bg-[#FFFBEB]" };
  }
  if (s.includes("ssri") || s.includes("mood") || s.includes("lithium")) {
    return { label: "Mood", Icon: Brain, color: "text-[#0F766E]", bg: "bg-[#F0FDFA]" };
  }
  if (s.includes("antibiotic")) {
    return { label: "Infection", Icon: ShieldCheck, color: "text-[#0F766E]", bg: "bg-[#F0FDFA]" };
  }
  if (s.includes("pain") || s.includes("nsaid") || s.includes("analgesic") || s.includes("acetaminophen")) {
    return { label: "Pain / fever", Icon: Thermometer, color: "text-[#57534E]", bg: "bg-[#F5F4F0]" };
  }
  return { label: "Daily care", Icon: Pill, color: "text-[#57534E]", bg: "bg-[#F5F4F0]" };
}

export function getRiskMeta(title: string, type: string): {
  shortTag: string;
  Icon: React.ComponentType<{ className?: string }>;
} {
  if (type === "PREGNANCY_SAFETY") {
    return { shortTag: "Pregnancy risk", Icon: Baby };
  }
  if (type === "PEDIATRIC_SAFETY") {
    return { shortTag: "Child risk", Icon: Baby };
  }
  const t = title.toLowerCase();
  if (type === "DUPLICATE_INGREDIENT" || t.includes("liver") || t.includes("acetaminophen")) {
    return { shortTag: "Liver risk", Icon: AlertOctagon };
  }
  if (type === "TIMING_CONFLICT" || t.includes("timing") || t.includes("absorption")) {
    return { shortTag: "Space 4 hrs", Icon: Clock };
  }
  if (t.includes("bleed")) {
    return { shortTag: "Bleeding risk", Icon: Droplets };
  }
  if (t.includes("sedat") || t.includes("breath")) {
    return { shortTag: "Drowsy / breath", Icon: Moon };
  }
  if (t.includes("potassium") || t.includes("heart") || t.includes("blood pressure") || t.includes("digoxin")) {
    return { shortTag: "Heart risk", Icon: HeartPulse };
  }
  if (t.includes("kidney") || t.includes("renal")) {
    return { shortTag: "Kidney strain", Icon: Ban };
  }
  return { shortTag: "Avoid mixing", Icon: ShieldAlert };
}
