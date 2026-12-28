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
  const rxDrugs = drugs.filter((d) => !d.isOtc);
  const otcDrugs = drugs.filter((d) => d.isOtc);
  const maxColCount = Math.max(rxDrugs.length, otcDrugs.length, 1);
  const height = Math.max(360, maxColCount * 96 + 90);

  // Mathematically collision-free bipartite layout:
  // Active Prescriptions on the left column (x=122), OTC / Tested Pharmacy Drugs on the right column (x=558).
  // Wide 436px open center channel guarantees zero node overlaps and zero hidden conflict badges.
  const positions = new Map<string, { x: number; y: number }>();

  const topPad = 76;
  const bottomPad = 48;
  const usableH = height - topPad - bottomPad;

  const placeColumn = (list: NormalizedDrug[], x: number) => {
    list.forEach((drug, idx) => {
      const y =
        list.length === 1
          ? topPad + usableH / 2
          : topPad + (idx / (list.length - 1)) * usableH;
      positions.set(drug.id, { x, y });
    });
  };

  if (otcDrugs.length > 0 && rxDrugs.length > 0) {
    placeColumn(rxDrugs, 122);
    placeColumn(otcDrugs, 558);
  } else {
    // All Rx or all OTC: split evenly left & right so chords stay 100% open
    const mid = Math.ceil(drugs.length / 2);
    placeColumn(drugs.slice(0, mid), 122);
    placeColumn(drugs.slice(mid), 558);
  }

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

  // Group alerts by drug pair so multiple alerts on the same edge combine into 1 crisp badge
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

      {/* Collision-Free Bipartite Clinical Graph */}
      <div className="relative rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto max-h-[440px] select-none"
          role="img"
          aria-label="Interactive medication conflict graph"
        >
          {/* Subtle architectural lane backgrounds & headers */}
          <rect x={22} y={14} width={200} height={height - 28} rx={14} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
          <rect x={458} y={14} width={200} height={height - 28} rx={14} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />

          <text x={122} y={36} textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="700" letterSpacing="0.06em">
            ACTIVE PRESCRIPTIONS
          </text>
          <text x={558} y={36} textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="700" letterSpacing="0.06em">
            OTC / PHARMACY CHECK
          </text>

          {/* Subtle safe baseline connectors when 0 alerts exist */}
          {drugs.length >= 2 && alerts.length === 0 &&
            rxDrugs.slice(0, 3).map((rx) =>
              otcDrugs.slice(0, 2).map((otc) => {
                const p1 = positions.get(rx.id);
                const p2 = positions.get(otc.id);
                if (!p1 || !p2) return null;
                return (
                  <path
                    key={`safe-${rx.id}-${otc.id}`}
                    d={`M ${p1.x + 82} ${p1.y} C ${p1.x + 180} ${p1.y}, ${p2.x - 180} ${p2.y}, ${p2.x - 82} ${p2.y}`}
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                );
              })
            )}

          {/* Curved Bezier Conflict / Timing Edges (Zero overlaps, zero hidden badges) */}
          {Array.from(pairAlerts.entries()).map(([pairKey, groupAlerts], edgeIdx) => {
            const primary = groupAlerts[0];
            const pA = positions.get(primary.drugIds[0]);
            const pB = positions.get(primary.drugIds[1]);
            if (!pA || !pB) return null;

            const isCritical = groupAlerts.some((a) => a.severity === "CRITICAL");
            const isSelected = groupAlerts.some((a) => a.id === selectedAlertId);

            // Connect from inner edge of left node to inner edge of right node (or smooth arc if same column)
            const sameColumn = Math.abs(pA.x - pB.x) < 10;
            let pathD = "";
            let bx = 340;
            let by = (pA.y + pB.y) / 2;

            if (sameColumn) {
              const dir = pA.x < 340 ? 1 : -1;
              const xEdge = pA.x + dir * 82;
              const arcX = xEdge + dir * (110 + edgeIdx * 24);
              pathD = `M ${xEdge} ${pA.y} C ${arcX} ${pA.y}, ${arcX} ${pB.y}, ${xEdge} ${pB.y}`;
              bx = xEdge + dir * (84 + edgeIdx * 18);
              by = (pA.y + pB.y) / 2;
            } else {
              const left = pA.x < pB.x ? pA : pB;
              const right = pA.x < pB.x ? pB : pA;
              const x1 = left.x + 82;
              const x2 = right.x - 82;
              const cx1 = x1 + 115;
              const cx2 = x2 - 115;
              pathD = `M ${x1} ${left.y} C ${cx1} ${left.y}, ${cx2} ${right.y}, ${x2} ${right.y}`;
              // Stagger badge slightly along X when multiple edges cross the center channel
              const t = 0.5 + (edgeIdx % 2 === 0 ? -0.06 : 0.06);
              bx = (1 - t) * x1 + t * x2;
              by = (1 - t) * left.y + t * right.y;
            }

            const badgeLabel =
              groupAlerts.length > 1
                ? "2x DUPLICATE + CONFLICT"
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
                <path
                  d={pathD}
                  fill="none"
                  stroke={isCritical ? "#DC2626" : "#D97706"}
                  strokeWidth={isSelected ? 3.8 : 2.6}
                  strokeDasharray={isCritical ? undefined : "6 4"}
                  className={isCritical ? "animate-conflict-edge" : ""}
                />
                <rect
                  x={bx - badgeWidth / 2}
                  y={by - 12}
                  width={badgeWidth}
                  height={24}
                  rx={12}
                  fill={isCritical ? "#FEF2F2" : "#FFFBEB"}
                  stroke={isCritical ? "#DC2626" : "#D97706"}
                  strokeWidth="1.3"
                />
                <text
                  x={bx}
                  y={by + 3.5}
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
              drug.normalizedName.length > 20
                ? drug.normalizedName.slice(0, 19) + "…"
                : drug.normalizedName;

            return (
              <g key={drug.id} transform={`translate(${pos.x}, ${pos.y})`}>
                <rect
                  x={-82}
                  y={-28}
                  width={164}
                  height={56}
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
                  y={13}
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
