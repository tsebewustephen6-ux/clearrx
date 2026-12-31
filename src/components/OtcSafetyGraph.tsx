"use client";

import React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Plus, ShieldAlert, X } from "lucide-react";
import { MedicineFormIcon, detectMedicineForm, getRiskMeta } from "@/components/MedicationPictograms";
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
  return clean.length > 13 ? clean.slice(0, 12) + "…" : clean;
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
  const width = 700;
  const rxDrugs = drugs.filter((d) => !d.isOtc);
  const otcDrugs = drugs.filter((d) => d.isOtc);
  const maxColCount = Math.max(rxDrugs.length, otcDrugs.length, 1);
  const height = Math.max(300, maxColCount * 86 + 128);

  const positions = new Map<string, { x: number; y: number }>();
  const topPad = 88;
  const bottomPad = 60;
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

  const hasSplit = otcDrugs.length > 0 && rxDrugs.length > 0;
  const leftLaneTitle = hasSplit
    ? "YOUR PRESCRIPTIONS"
    : rxDrugs.length === 0 && otcDrugs.length > 0
    ? "OVER-THE-COUNTER (OTC)"
    : "YOUR MEDICINES";
  const rightLaneTitle = hasSplit
    ? "OVER-THE-COUNTER (OTC)"
    : rxDrugs.length === 0 && otcDrugs.length > 0
    ? "OVER-THE-COUNTER (OTC)"
    : "YOUR MEDICINES";

  if (hasSplit) {
    placeColumn(rxDrugs, 128);
    placeColumn(otcDrugs, 572);
  } else {
    const mid = Math.ceil(drugs.length / 2);
    placeColumn(drugs.slice(0, mid), 128);
    placeColumn(drugs.slice(mid), 572);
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

  // Split pair alerts vs single-drug profile alerts (Pregnancy / Child) so we never draw broken self-loops
  const pairAlerts = new Map<string, SafetyAlert[]>();
  const profileAlertByDrug = new Map<string, SafetyAlert>();
  for (const alert of alerts) {
    if (alert.drugIds[0] === alert.drugIds[1]) {
      const existing = profileAlertByDrug.get(alert.drugIds[0]);
      if (!existing || alert.severity === "CRITICAL") {
        profileAlertByDrug.set(alert.drugIds[0], alert);
      }
      continue;
    }
    const pairKey = [...alert.drugIds].sort().join("::");
    const list = pairAlerts.get(pairKey) ?? [];
    list.push(alert);
    pairAlerts.set(pairKey, list);
  }

  const activeNamesLower = new Set(drugs.map((d) => d.rawName.toLowerCase()));

  return (
    <div className="clinical-card rounded-2xl p-4 sm:p-5">
      {/* Crisp Non-Squeezed Header */}
      <div className="space-y-1.5 mb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[19px] font-semibold tracking-[-0.015em] text-[#1C1917]">
            Medication Conflict Map
          </h2>

          <div className="flex flex-wrap items-center gap-3 text-[12px] font-medium text-[#57534E]">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#DC2626]" /> Danger
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D97706]" /> Caution
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0F766E]" /> Safe
            </span>
          </div>
        </div>
        <p className="text-[13px] text-[#57534E]">
          Tap any everyday pharmacy medicine below to check if it is safe to take with your prescriptions.
        </p>
      </div>

      {/* What-If OTC Test Chips */}
      <div className="mb-3 rounded-xl bg-[#F7F6F2] border border-[#E7E5E0] p-2.5">
        <div className="text-[11px] font-semibold text-[#57534E] mb-1.5">
          Check an everyday pharmacy medicine:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_OTC_CHIPS.map((chip) => {
            const isAdded = activeNamesLower.has(chip.name.toLowerCase());
            return (
              <button
                key={chip.name}
                type="button"
                disabled={isLoading}
                onClick={() => onToggleOtc(chip.name, chip.dose, chip.frequency)}
                className={`min-h-[32px] inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold transition-all cursor-pointer border whitespace-nowrap ${
                  isAdded
                    ? "bg-[#0F766E] border-[#0F766E] text-white shadow-xs"
                    : "bg-white border-[#D6D3CD] text-[#1C1917] hover:border-[#0F766E] hover:text-[#0F766E]"
                }`}
              >
                {isAdded ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                <span>{chip.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Warm Dot-Grid Bipartite Medication Conflict Map (Desktop SVG + Legible Mobile Cards) */}
      <div className="relative rounded-2xl bg-[#FAF9F6] border border-[#E7E5E0] overflow-hidden">
        {/* Mobile Thumb-Friendly Conflict Flow (replaces shrunken 700px SVG on phones) */}
        <div className="md:hidden p-3.5 space-y-3">
          <div className="grid grid-cols-1 gap-2.5">
            {([
              { label: "YOUR PRESCRIPTIONS", list: rxDrugs },
              { label: "OVER-THE-COUNTER (OTC)", list: otcDrugs },
            ] as const).map(
              (lane) =>
                lane.list.length > 0 && (
                  <div
                    key={lane.label}
                    className="rounded-xl bg-white border border-[#E7E5E0] p-3 space-y-2"
                  >
                    <div className="text-[10.5px] font-bold tracking-[0.07em] text-[#57534E]">
                      {lane.label}
                    </div>
                    <div className="space-y-2">
                      {lane.list.map((drug) => {
                        const isCrit = criticalDrugIds.has(drug.id);
                        const isCaut = !isCrit && cautionDrugIds.has(drug.id);
                        const profileAlert = profileAlertByDrug.get(drug.id);
                        const form = detectMedicineForm(drug.normalizedName, drug.dose, drug.isOtc);

                        return (
                          <button
                            key={`m-${drug.id}`}
                            type="button"
                            onClick={profileAlert ? () => onSelectAlert(profileAlert.id) : undefined}
                            className={`w-full min-h-[52px] flex items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                              isCrit
                                ? "bg-[#FFF5F5] border-[#FCA5A5]"
                                : isCaut
                                ? "bg-[#FFFDF5] border-[#FCD34D]"
                                : "bg-[#FAF9F6] border-[#E7E5E0]"
                            } ${profileAlert ? "cursor-pointer" : "cursor-default"}`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <MedicineFormIcon
                                form={form}
                                tone={isCrit ? "red" : isCaut ? "amber" : "teal"}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="text-[14px] font-bold text-[#1C1917] leading-tight truncate">
                                  {drug.normalizedName}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5 text-[11.5px] text-[#57534E]">
                                  <span
                                    className={`rounded px-1.5 py-0.2 font-bold text-[10px] ${
                                      drug.isOtc
                                        ? "bg-[#F0FDFA] text-[#0F766E]"
                                        : "bg-[#F5F4F0] text-[#44403C]"
                                    }`}
                                  >
                                    {drug.isOtc ? "OTC" : "Rx"}
                                  </span>
                                  <span className="truncate">{formatShortDose(drug.dose)}</span>
                                </div>
                              </div>
                            </div>
                            {profileAlert ? (
                              <span
                                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold text-white whitespace-nowrap ${
                                  profileAlert.severity === "CRITICAL" ? "bg-[#DC2626]" : "bg-[#D97706]"
                                }`}
                              >
                                {profileAlert.type === "PREGNANCY_SAFETY" ? "PREGNANCY RISK" : "CHILD RISK"}
                              </span>
                            ) : isCrit ? (
                              <span className="shrink-0 rounded-full bg-[#DC2626] px-2.5 py-1 text-[10px] font-bold text-white whitespace-nowrap">
                                DANGER
                              </span>
                            ) : isCaut ? (
                              <span className="shrink-0 rounded-full bg-[#FFFBEB] border border-[#D97706] px-2.5 py-1 text-[10px] font-bold text-[#92400E] whitespace-nowrap">
                                CAUTION
                              </span>
                            ) : (
                              <span className="shrink-0 rounded-full bg-[#F0FDFA] border border-[#99F6E4] px-2.5 py-1 text-[10px] font-bold text-[#115E59] whitespace-nowrap">
                                CLEAR
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )
            )}
          </div>

          {pairAlerts.size > 0 && (
            <div className="space-y-2">
              <div className="text-[10.5px] font-bold tracking-[0.07em] text-[#57534E] px-1">
                DETECTED CONNECTIONS
              </div>
              {Array.from(pairAlerts.entries()).map(([pairKey, groupAlerts]) => {
                const primary = groupAlerts[0];
                const isCritical = groupAlerts.some((a) => a.severity === "CRITICAL");
                const isSelected = groupAlerts.some((a) => a.id === selectedAlertId);
                const badgeLabel =
                  groupAlerts.length > 1
                    ? "2x SAME + DANGER"
                    : primary.type === "DUPLICATE_INGREDIENT"
                    ? "DOUBLE DOSE"
                    : primary.type === "TIMING_CONFLICT"
                    ? "SPACE 4 HRS"
                    : "DO NOT MIX";

                return (
                  <button
                    key={`mp-${pairKey}`}
                    type="button"
                    onClick={() => onSelectAlert(primary.id)}
                    className={`w-full min-h-[48px] flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                      isCritical
                        ? "bg-[#FEF2F2] border-[#FCA5A5]"
                        : "bg-[#FFFBEB] border-[#FCD34D]"
                    } ${isSelected ? "ring-2 ring-[#0F766E]/25" : ""}`}
                  >
                    <div className="flex flex-wrap items-center gap-1 text-[12.5px] font-semibold text-[#1C1917] min-w-0">
                      <span className="truncate max-w-[110px]">{primary.drugNames[0]}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#78716C]" />
                      <span className="truncate max-w-[110px]">{primary.drugNames[1]}</span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold whitespace-nowrap ${
                        isCritical
                          ? "bg-[#DC2626] text-white"
                          : "bg-white border border-[#D97706] text-[#92400E]"
                      }`}
                    >
                      {badgeLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Interactive Bipartite SVG Flow Map */}
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="hidden md:block w-full h-auto max-h-[450px] select-none"
          role="img"
          aria-label="Interactive medication conflict map"
        >
          <defs>
            <pattern id="clinical-dots" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="#D6D3CD" opacity="0.65" />
            </pattern>
            <filter id="node-shadow" x="-12%" y="-15%" width="124%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#1C1917" floodOpacity="0.06" />
            </filter>
            <filter id="badge-shadow" x="-15%" y="-25%" width="130%" height="160%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#1C1917" floodOpacity="0.09" />
            </filter>
          </defs>

          <rect x={0} y={0} width={width} height={height} fill="url(#clinical-dots)" />

          {/* Clean Lane Containers */}
          <rect x={22} y={16} width={212} height={height - 32} rx={16} fill="#FFFFFF" fillOpacity="0.92" stroke="#E7E5E0" strokeWidth="1" />
          <rect x={466} y={16} width={212} height={height - 32} rx={16} fill="#FFFFFF" fillOpacity="0.92" stroke="#E7E5E0" strokeWidth="1" />

          <text x={128} y={39} textAnchor="middle" fill="#57534E" fontSize="10" fontWeight="700" letterSpacing="0.07em">
            {leftLaneTitle}
          </text>
          <text x={572} y={39} textAnchor="middle" fill="#57534E" fontSize="10" fontWeight="700" letterSpacing="0.07em">
            {rightLaneTitle}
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
                    d={`M ${p1.x + 88} ${p1.y} C ${p1.x + 190} ${p1.y}, ${p2.x - 190} ${p2.y}, ${p2.x - 88} ${p2.y}`}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    opacity="0.55"
                  />
                );
              })
            )}

          {/* Curved Bezier Conflict / Timing Edges with Endpoint Terminals */}
          {Array.from(pairAlerts.entries()).map(([pairKey, groupAlerts], edgeIdx) => {
            const primary = groupAlerts[0];
            const pA = positions.get(primary.drugIds[0]);
            const pB = positions.get(primary.drugIds[1]);
            if (!pA || !pB) return null;

            const isCritical = groupAlerts.some((a) => a.severity === "CRITICAL");
            const isSelected = groupAlerts.some((a) => a.id === selectedAlertId);
            const strokeHex = isCritical ? "#DC2626" : "#D97706";

            const sameColumn = Math.abs(pA.x - pB.x) < 10;
            let pathD = "";
            let bx = 350;
            let by = (pA.y + pB.y) / 2;
            let startPt = { x: pA.x, y: pA.y };
            let endPt = { x: pB.x, y: pB.y };

            if (sameColumn) {
              const dir = pA.x < 350 ? 1 : -1;
              const xEdge = pA.x + dir * 88;
              const arcX = xEdge + dir * (115 + edgeIdx * 24);
              startPt = { x: xEdge, y: pA.y };
              endPt = { x: xEdge, y: pB.y };
              pathD = `M ${xEdge} ${pA.y} C ${arcX} ${pA.y}, ${arcX} ${pB.y}, ${xEdge} ${pB.y}`;
              bx = xEdge + dir * (88 + edgeIdx * 18);
              by = (pA.y + pB.y) / 2;
            } else {
              const left = pA.x < pB.x ? pA : pB;
              const right = pA.x < pB.x ? pB : pA;
              const x1 = left.x + 88;
              const x2 = right.x - 88;
              startPt = { x: x1, y: left.y };
              endPt = { x: x2, y: right.y };
              pathD = `M ${x1} ${left.y} C ${x1 + 115} ${left.y}, ${x2 - 115} ${right.y}, ${x2} ${right.y}`;
              const t = 0.5 + (edgeIdx % 2 === 0 ? -0.055 : 0.055);
              bx = (1 - t) * x1 + t * x2;
              by = (1 - t) * left.y + t * right.y;
            }

            const riskTag = getRiskMeta(primary.title, primary.type).shortTag.toUpperCase();
            const badgeLabel =
              groupAlerts.length > 1
                ? "2x RISK"
                : primary.type === "DUPLICATE_INGREDIENT"
                ? "DOUBLE DOSE"
                : primary.type === "TIMING_CONFLICT"
                ? "SPACE 4 HRS"
                : riskTag && riskTag !== "SAFETY CHECK"
                ? riskTag
                : isCritical
                ? "DO NOT MIX"
                : "USE CAUTION";

            const badgeWidth = Math.max(100, badgeLabel.length * 6.8 + 24);

            return (
              <g
                key={pairKey}
                onClick={() => onSelectAlert(primary.id)}
                className="cursor-pointer"
              >
                {/* Soft outer halo behind selected/critical path */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={strokeHex}
                  strokeWidth={isSelected ? 10 : 7}
                  opacity={isSelected ? 0.16 : 0.09}
                />
                <path
                  id={`edge-path-${edgeIdx}`}
                  d={pathD}
                  fill="none"
                  stroke={strokeHex}
                  strokeWidth={isSelected ? 3.4 : 2.5}
                  strokeDasharray={isCritical ? undefined : "6 4"}
                  className={isCritical ? "animate-conflict-edge" : ""}
                />
                {/* Animated traveling conflict signal pulse along critical Bezier edge */}
                {isCritical && (
                  <circle r={3.5} fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.8">
                    <animateMotion dur="2.1s" repeatCount="indefinite" path={pathD} />
                  </circle>
                )}
                {/* Crisp endpoint port dots */}
                <circle cx={startPt.x} cy={startPt.y} r={3.5} fill="#FFFFFF" stroke={strokeHex} strokeWidth="2" />
                <circle cx={endPt.x} cy={endPt.y} r={3.5} fill="#FFFFFF" stroke={strokeHex} strokeWidth="2" />

                <g filter="url(#badge-shadow)">
                  <rect
                    x={bx - badgeWidth / 2}
                    y={by - 13}
                    width={badgeWidth}
                    height={26}
                    rx={13}
                    fill={isCritical ? "#DC2626" : "#FFFBEB"}
                    stroke={strokeHex}
                    strokeWidth="1.4"
                  />
                  <text
                    x={bx}
                    y={by + 3.5}
                    textAnchor="middle"
                    fill={isCritical ? "#FFFFFF" : "#92400E"}
                    fontSize="9.5"
                    fontWeight="700"
                    letterSpacing="0.03em"
                  >
                    {badgeLabel}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Tactile Clinical Drug Nodes with Left Status Rail & Micro-Badge */}
          {drugs.map((drug) => {
            const pos = positions.get(drug.id);
            if (!pos) return null;
            const isCrit = criticalDrugIds.has(drug.id);
            const isCaut = !isCrit && cautionDrugIds.has(drug.id);
            const accentColor = isCrit
              ? "#DC2626"
              : isCaut
              ? "#D97706"
              : "#0F766E";
            const borderColor = isCrit
              ? "#FCA5A5"
              : isCaut
              ? "#FCD34D"
              : "#99F6E4";

            const isLiquid = drug.dose.toLowerCase().includes("ml");
            const shortLabel =
              drug.normalizedName.length > 15
                ? drug.normalizedName.slice(0, 14) + "…"
                : drug.normalizedName;

            const profileAlert = profileAlertByDrug.get(drug.id);
            return (
              <g
                key={drug.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                filter="url(#node-shadow)"
                onClick={profileAlert ? () => onSelectAlert(profileAlert.id) : undefined}
                className={profileAlert ? "cursor-pointer" : undefined}
              >
                <rect
                  x={-88}
                  y={-30}
                  width={176}
                  height={60}
                  rx={14}
                  fill="#FFFFFF"
                  stroke={borderColor}
                  strokeWidth={isCrit ? 1.8 : 1.2}
                />
                {profileAlert && (
                  <g transform="translate(0, -32)">
                    <rect
                      x={-48}
                      y={-10}
                      width={96}
                      height={18}
                      rx={9}
                      fill={profileAlert.severity === "CRITICAL" ? "#DC2626" : "#D97706"}
                    />
                    <text
                      x={0}
                      y={2.5}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="8.5"
                      fontWeight="700"
                      letterSpacing="0.03em"
                    >
                      {profileAlert.type === "PREGNANCY_SAFETY" ? "PREGNANCY RISK" : "CHILD RISK"}
                    </text>
                  </g>
                )}

                {/* Tactile Mini Pill / Capsule / Liquid Bottle Vector Icon */}
                <g transform="translate(-76, -11)">
                  <rect x={0} y={0} width={22} height={22} rx={7} fill={isCrit ? "#FEE2E2" : isCaut ? "#FEF3C7" : "#F0FDFA"} />
                  {isLiquid ? (
                    <g transform="translate(6, 4)">
                      <rect x={2} y={0} width={6} height={3} rx={1} fill={accentColor} />
                      <rect x={0.5} y={3} width={9} height={11} rx={2.5} fill={accentColor} opacity="0.88" />
                      <rect x={2.5} y={6.5} width={5} height={4} rx={1} fill="#FFFFFF" />
                    </g>
                  ) : drug.isOtc ? (
                    <g transform="translate(11, 11)">
                      <circle cx={0} cy={0} r={5.5} fill={accentColor} opacity="0.9" />
                      <line x1={-3.5} y1={0} x2={3.5} y2={0} stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
                    </g>
                  ) : (
                    <g transform="translate(11, 11) rotate(-35)">
                      <rect x={-6.5} y={-3.2} width={6.5} height={6.4} rx={3.2} fill={accentColor} />
                      <rect x={0} y={-3.2} width={6.5} height={6.4} rx={3.2} fill="#FFFFFF" stroke={accentColor} strokeWidth="1.2" />
                    </g>
                  )}
                </g>

                {/* Drug Title */}
                <text
                  x={-42}
                  y={-6}
                  textAnchor="start"
                  fill="#1C1917"
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {shortLabel}
                </text>

                {/* Rx / OTC Micro-Pill + Dose */}
                <rect
                  x={-42}
                  y={5}
                  width={drug.isOtc ? 30 : 22}
                  height={15}
                  rx={4.5}
                  fill={drug.isOtc ? "#F0FDFA" : "#F5F4F0"}
                />
                <text
                  x={drug.isOtc ? -27 : -31}
                  y={15.5}
                  textAnchor="middle"
                  fill={drug.isOtc ? "#0F766E" : "#44403C"}
                  fontSize="8"
                  fontWeight="700"
                >
                  {drug.isOtc ? "OTC" : "Rx"}
                </text>
                <text
                  x={drug.isOtc ? -7 : -15}
                  y={16}
                  textAnchor="start"
                  fill="#57534E"
                  fontSize="9.5"
                  fontWeight="500"
                >
                  {formatShortDose(drug.dose)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Quick Status Footer inside Graph Well */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-white border-t border-[#E7E5E0] text-[12px]">
          <div className="flex items-center gap-2 text-[#57534E]">
            {alerts.some((a) => a.severity === "CRITICAL") ? (
              <>
                <ShieldAlert className="h-4 w-4 shrink-0 text-[#DC2626]" />
                <span className="font-semibold text-[#991B1B]">
                  Tap any red badge to see what to do next.
                </span>
              </>
            ) : alerts.length > 0 ? (
              <>
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
                <span className="font-medium text-[#92400E]">
                  Caution or spacing note found.
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F766E]" />
                <span className="font-medium text-[#115E59]">
                  No major conflicts found. Tap a pharmacy medicine above to test it.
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
                className="min-h-[32px] inline-flex items-center gap-1 rounded-full bg-[#F5F4F0] px-3 py-1 text-[11.5px] font-medium text-[#57534E] hover:bg-[#FEE2E2] hover:text-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
              >
                {d.rawName}
                <X className="h-3.5 w-3.5 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
