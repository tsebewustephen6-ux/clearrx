"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Plus, ShieldAlert, X } from "lucide-react";
import { COMMON_OTC_CHIPS } from "@/lib/scenarios";
import { NormalizedDrug, SafetyAlert } from "@/lib/types";

interface OtcSafetyGraphProps {
  drugs: NormalizedDrug[];
  alerts: SafetyAlert[];
  selectedAlertId: string | null;
  onSelectAlert: (id: string) => void;
  onToggleOtc: (otcName: string, dose: string, frequency: string) => void;
  onRemoveDrug: (id: string) => void;
  isLoading: boolean;
}

function formatShortDose(dose: string): string {
  const clean = dose.replace(/\([^)]*\)/g, "").trim();
  return clean.length > 14 ? clean.slice(0, 13) + "…" : clean;
}

export function OtcSafetyGraph({
  drugs,
  alerts,
  selectedAlertId,
  onSelectAlert,
  onToggleOtc,
  onRemoveDrug,
  isLoading,
}: OtcSafetyGraphProps) {
  const width = 680;
  const height = 470;
  const cx = width / 2;
  const cy = height / 2 + 8;

  const rxDrugs = drugs.filter((d) => !d.isOtc);
  const otcDrugs = drugs.filter((d) => d.isOtc);

  // Compute collision-free radial coordinates:
  // Inner Rx ring (r=92) starts at left/lower-left angles so top ring labels stay 100% clear.
  // Outer OTC ring (r=182) sits cleanly outside inner cards with 90px radial separation.
  const positions = new Map<string, { x: number; y: number }>();

  rxDrugs.forEach((drug, idx) => {
    const count = rxDrugs.length;
    if (count === 1) {
      positions.set(drug.id, { x: cx - 75, y: cy });
    } else if (count === 2) {
      const angles = [Math.PI * 0.85, Math.PI * 1.65];
      const angle = angles[idx];
      positions.set(drug.id, {
        x: cx + Math.cos(angle) * 94,
        y: cy + Math.sin(angle) * 86,
      });
    } else {
      const angle = (idx / count) * Math.PI * 2 + Math.PI * 0.65;
      positions.set(drug.id, {
        x: cx + Math.cos(angle) * 96,
        y: cy + Math.sin(angle) * 88,
      });
    }
  });

  otcDrugs.forEach((drug, idx) => {
    const count = otcDrugs.length;
    const baseAngle = count === 1 ? -Math.PI * 0.12 : -Math.PI * 0.18;
    const angle = baseAngle + (idx / Math.max(count, 1)) * Math.PI * 2;
    positions.set(drug.id, {
      x: cx + Math.cos(angle) * 212,
      y: cy + Math.sin(angle) * 168,
    });
  });

  const criticalDrugIds = new Set<string>();
  const cautionDrugIds = new Set<string>();
  for (const a of alerts) {
    if (a.severity === "CRITICAL") {
      criticalDrugIds.add(a.drugIds[0]);
      criticalDrugIds.add(a.drugIds[1]);
    } else {
      cautionDrugIds.add(a.drugIds[0]);
      cautionDrugIds.add(a.drugIds[1]);
    }
  }

  // Group alerts by drug pair so multiple alerts on the same edge never stack on top of each other
  const pairAlerts = new Map<string, SafetyAlert[]>();
  for (const alert of alerts) {
    const pairKey = [...alert.drugIds].sort().join("::");
    const list = pairAlerts.get(pairKey) ?? [];
    list.push(alert);
    pairAlerts.set(pairKey, list);
  }

  const activeNamesLower = new Set(drugs.map((d) => d.rawName.toLowerCase()));

  return (
    <div className="clinical-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-[#2563EB]" />
            <h2 className="font-display text-[18px] font-semibold text-[#0F172A]">
              Interactive Live OTC Safety Graph
            </h2>
          </div>
          <p className="text-[13px] text-[#475569] mt-0.5">
            Tap any common pharmacy medicine below to test live conflicts against active prescriptions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-medium text-[#64748B] shrink-0">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#DC2626]" /> Critical
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D97706]" /> Caution
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#059669]" /> Safe / Clear
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2563EB]" /> Rx Core
          </span>
        </div>
      </div>

      {/* What-If OTC Test Chips */}
      <div className="mb-4">
        <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B] mb-2">
          + Test Common Over-the-Counter (OTC) Drug
        </div>
        <div className="flex flex-wrap gap-2">
          {COMMON_OTC_CHIPS.map((chip) => {
            const isAdded = activeNamesLower.has(chip.name.toLowerCase());
            return (
              <button
                key={chip.name}
                type="button"
                disabled={isLoading}
                onClick={() => onToggleOtc(chip.name, chip.dose, chip.frequency)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all cursor-pointer border whitespace-nowrap ${
                  isAdded
                    ? "bg-[#EFF6FF] border-[#2563EB] text-[#1E40AF]"
                    : "bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#2563EB] hover:bg-[#F8FAFC]"
                }`}
              >
                {isAdded ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5 text-[#2563EB]" />}
                <span>{chip.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Concentric Radial SVG Graph */}
      <div className="relative rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto max-h-[450px] select-none"
          role="img"
          aria-label="Interactive medication conflict graph"
        >
          {/* Concentric dashed clinical ellipses */}
          <ellipse cx={cx} cy={cy} rx={104} ry={94} fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 5" />
          <ellipse cx={cx} cy={cy} rx={220} ry={178} fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 5" />

          {/* Clean non-overlapping ring labels placed in the top-left corner */}
          <text x={18} y={24} fill="#64748B" fontSize="10" fontWeight="600" letterSpacing="0.06em">
            INNER RING: ACTIVE PRESCRIPTIONS · OUTER RING: OTC / SUPPLEMENTS
          </text>

          {/* Subtle safe baseline connectors when no alert exists */}
          {drugs.length >= 2 && alerts.length === 0 &&
            drugs.map((d, idx) => {
              const next = drugs[(idx + 1) % drugs.length];
              const p1 = positions.get(d.id);
              const p2 = positions.get(next.id);
              if (!p1 || !p2) return null;
              return (
                <line
                  key={`safe-${d.id}-${next.id}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#CBD5E1"
                  strokeWidth="1.5"
                  strokeDasharray="3 4"
                />
              );
            })}

          {/* Grouped Conflict / Timing Edges (Zero stacked badge collisions) */}
          {Array.from(pairAlerts.entries()).map(([pairKey, groupAlerts]) => {
            const primary = groupAlerts[0];
            const p1 = positions.get(primary.drugIds[0]);
            const p2 = positions.get(primary.drugIds[1]);
            if (!p1 || !p2) return null;

            const isCritical = groupAlerts.some((a) => a.severity === "CRITICAL");
            const isSelected = groupAlerts.some((a) => a.id === selectedAlertId);
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;

            const badgeLabel =
              groupAlerts.length > 1
                ? `2x DUPLICATE + CONFLICT`
                : primary.type === "DUPLICATE_INGREDIENT"
                ? "2x DUPLICATE"
                : primary.type === "TIMING_CONFLICT"
                ? "SPACE 4 HRS"
                : "CONFLICT";

            const badgeWidth = Math.max(92, badgeLabel.length * 6.5 + 18);

            return (
              <g
                key={pairKey}
                onClick={() => onSelectAlert(primary.id)}
                className="cursor-pointer"
              >
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={isCritical ? "#DC2626" : "#D97706"}
                  strokeWidth={isSelected ? 4 : 2.8}
                  strokeDasharray={isCritical ? undefined : "6 4"}
                  className={isCritical ? "animate-conflict-edge" : ""}
                />
                <rect
                  x={mx - badgeWidth / 2}
                  y={my - 12}
                  width={badgeWidth}
                  height={24}
                  rx={12}
                  fill={isCritical ? "#FEF2F2" : "#FFFBEB"}
                  stroke={isCritical ? "#DC2626" : "#D97706"}
                  strokeWidth="1.3"
                />
                <text
                  x={mx}
                  y={my + 3.5}
                  textAnchor="middle"
                  fill={isCritical ? "#991B1B" : "#92400E"}
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {badgeLabel}
                </text>
              </g>
            );
          })}

          {/* Drug Nodes */}
          {drugs.map((drug) => {
            const pos = positions.get(drug.id);
            if (!pos) return null;
            const isCrit = criticalDrugIds.has(drug.id);
            const isCaut = !isCrit && cautionDrugIds.has(drug.id);
            const strokeColor = isCrit
              ? "#DC2626"
              : isCaut
              ? "#D97706"
              : drug.isOtc
              ? "#059669"
              : "#2563EB";
            const fillTint = isCrit
              ? "#FEF2F2"
              : isCaut
              ? "#FFFBEB"
              : "#FFFFFF";

            const shortLabel =
              drug.normalizedName.length > 18
                ? drug.normalizedName.slice(0, 17) + "…"
                : drug.normalizedName;

            return (
              <g key={drug.id} transform={`translate(${pos.x}, ${pos.y})`}>
                <rect
                  x={-72}
                  y={-26}
                  width={144}
                  height={52}
                  rx={14}
                  fill={fillTint}
                  stroke={strokeColor}
                  strokeWidth={isCrit ? 2.2 : 1.6}
                />
                <text
                  x={0}
                  y={-5}
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {shortLabel}
                </text>
                <text
                  x={0}
                  y={12}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="9.5"
                  fontFamily="var(--font-mono), monospace"
                >
                  {drug.isOtc ? "OTC · " : "Rx · "}
                  {formatShortDose(drug.dose)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Quick Status Footer inside Graph Well */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-t border-[#E2E8F0] text-[12px]">
          <div className="flex items-center gap-2 text-[#475569]">
            {alerts.some((a) => a.severity === "CRITICAL") ? (
              <>
                <ShieldAlert className="h-4 w-4 shrink-0 text-[#DC2626]" />
                <span className="font-semibold text-[#991B1B]">
                  Click any red conflict badge above to inspect official FDA evidence.
                </span>
              </>
            ) : alerts.length > 0 ? (
              <>
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
                <span className="font-medium text-[#92400E]">
                  Caution or timing-spacing adjustment detected.
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                <span className="font-medium text-[#065F46]">
                  No high-severity interactions detected across active nodes. Try adding Ibuprofen or NyQuil!
                </span>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {drugs.map((d) => (
              <button
                key={`rm-${d.id}`}
                type="button"
                onClick={() => onRemoveDrug(d.id)}
                title={`Remove ${d.normalizedName}`}
                className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475569] hover:bg-[#FEE2E2] hover:text-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
              >
                {d.rawName}
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
