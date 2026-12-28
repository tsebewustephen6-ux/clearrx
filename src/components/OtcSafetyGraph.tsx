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

export function OtcSafetyGraph({
  drugs,
  alerts,
  selectedAlertId,
  onSelectAlert,
  onToggleOtc,
  onRemoveDrug,
  isLoading,
}: OtcSafetyGraphProps) {
  const width = 620;
  const height = 390;
  const cx = width / 2;
  const cy = height / 2;

  const rxDrugs = drugs.filter((d) => !d.isOtc);
  const otcDrugs = drugs.filter((d) => d.isOtc);

  // Compute radial coordinates (JetUp concentric ring layout)
  const positions = new Map<string, { x: number; y: number }>();

  rxDrugs.forEach((drug, idx) => {
    const count = rxDrugs.length;
    const angle = count === 1 ? -Math.PI / 2 : (idx / count) * Math.PI * 2 - Math.PI / 2;
    const radius = count === 1 ? 0 : 92;
    positions.set(drug.id, {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    });
  });

  otcDrugs.forEach((drug, idx) => {
    const count = otcDrugs.length;
    const offset = Math.PI / 4;
    const angle = (idx / Math.max(count, 1)) * Math.PI * 2 - Math.PI / 2 + offset;
    const radius = 152;
    positions.set(drug.id, {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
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

  const activeNamesLower = new Set(drugs.map((d) => d.rawName.toLowerCase()));

  return (
    <div className="clinical-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#2563EB]" />
            <h2 className="font-display text-[18px] font-semibold text-[#0F172A]">
              Interactive Live OTC Safety Graph
            </h2>
          </div>
          <p className="text-[13px] text-[#475569] mt-0.5">
            Tap any common pharmacy medicine below to test live conflicts against active prescriptions.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> Critical
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" /> Caution
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Rx Core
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
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all cursor-pointer border ${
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
          className="w-full h-auto max-h-[390px] select-none"
          role="img"
          aria-label="Interactive medication conflict graph"
        >
          {/* Concentric dashed clinical rings */}
          <circle cx={cx} cy={cy} r={92} fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 5" />
          <circle cx={cx} cy={cy} r={152} fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 5" />

          {/* Ring labels */}
          <text x={cx} y={cy - 98} textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="600">
            ACTIVE PRESCRIPTIONS
          </text>
          <text x={cx} y={cy - 158} textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="600">
            OTC / SUPPLEMENT RING
          </text>

          {/* Subtle safe baseline connectors between drugs when no alert exists */}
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

          {/* Conflict / Timing Edges */}
          {alerts.map((alert) => {
            const p1 = positions.get(alert.drugIds[0]);
            const p2 = positions.get(alert.drugIds[1]);
            if (!p1 || !p2) return null;

            const isCritical = alert.severity === "CRITICAL";
            const isSelected = selectedAlertId === alert.id;
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;

            return (
              <g
                key={alert.id}
                onClick={() => onSelectAlert(alert.id)}
                className="cursor-pointer"
              >
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={isCritical ? "#DC2626" : "#D97706"}
                  strokeWidth={isSelected ? 4.5 : 3}
                  strokeDasharray={isCritical ? undefined : "6 4"}
                  className={isCritical ? "animate-conflict-edge" : ""}
                />
                <rect
                  x={mx - 44}
                  y={my - 11}
                  width={88}
                  height={22}
                  rx={11}
                  fill={isCritical ? "#FEF2F2" : "#FFFBEB"}
                  stroke={isCritical ? "#DC2626" : "#D97706"}
                  strokeWidth="1.2"
                />
                <text
                  x={mx}
                  y={my + 4}
                  textAnchor="middle"
                  fill={isCritical ? "#991B1B" : "#92400E"}
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {alert.type === "DUPLICATE_INGREDIENT"
                    ? "2x DUPLICATE"
                    : alert.type === "TIMING_CONFLICT"
                    ? "SPACE 4 HRS"
                    : "CONFLICT"}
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
                  x={-68}
                  y={-26}
                  width={136}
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
                  {drug.dose.slice(0, 14)}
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
                <ShieldAlert className="h-4 w-4 text-[#DC2626]" />
                <span className="font-semibold text-[#991B1B]">
                  Click any red conflict badge above to inspect official FDA evidence.
                </span>
              </>
            ) : alerts.length > 0 ? (
              <>
                <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                <span className="font-medium text-[#92400E]">
                  Caution or timing-spacing adjustment detected.
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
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
                className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475569] hover:bg-[#FEE2E2] hover:text-[#991B1B] transition-colors cursor-pointer"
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
