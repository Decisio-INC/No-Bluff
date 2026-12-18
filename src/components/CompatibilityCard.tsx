"use client";

import { CompatibilityResult } from "@/lib/types";
import { AlertCircle, CheckCircle2, HelpCircle, ShieldCheck } from "lucide-react";

interface CompatibilityCardProps {
  compatibility: CompatibilityResult;
  compact?: boolean;
}

export function CompatibilityCard({ compatibility, compact = false }: CompatibilityCardProps) {
  const scoreTone =
    compatibility.mutualScore >= 80
      ? "text-[#0E9F6E]"
      : compatibility.mutualScore >= 60
        ? "text-[#1B4BFF]"
        : "text-[#B45309]";

  const barTone =
    compatibility.mutualScore >= 80
      ? "bg-[#0E9F6E]"
      : compatibility.mutualScore >= 60
        ? "bg-[#1B4BFF]"
        : "bg-[#B45309]";

  const pillCls =
    compatibility.mutualScore >= 80
      ? "bg-[#ECFDF5] text-[#0E9F6E]"
      : compatibility.mutualScore >= 60
        ? "bg-[#EEF2FF] text-[#1B4BFF]"
        : "bg-[#FFFBEB] text-[#B45309]";

  return (
    <div className="rounded-[28px] border border-[#E3E6EC] bg-white p-5 md:p-6 space-y-4">
      {/* Header score + bidirectional proof */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#666B75]">
            Vous avez des points communs
          </div>
          <div className="flex items-center gap-3">
            <span className={`font-display text-4xl font-extrabold tabular-nums ${scoreTone}`}>
              {compatibility.mutualScore}%
            </span>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${pillCls}`}>
              A ↔ B alignés
            </span>
          </div>
        </div>

        <div className="text-right space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] bg-[#F5F6F8] px-3 py-1.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1B4BFF]" />
            <span>{compatibility.confidenceLabel}</span>
          </div>
          <div className="text-[11px] font-medium text-[#666B75] tabular-nums">
            Toi → Profil : {compatibility.scoreAtoB}% · Profil → Toi : {compatibility.scoreBtoA}%
          </div>
        </div>
      </div>

      {/* Mathematical progress gauge */}
      <div className="h-2 w-full rounded-full bg-[#ECEEF2] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barTone}`}
          style={{ width: `${compatibility.mutualScore}%` }}
        />
      </div>

      {!compact && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {compatibility.breakdown.map((dim) => {
              const Icon =
                dim.status === "TRES_COMPATIBLES" || dim.status === "COMPATIBLES"
                  ? CheckCircle2
                  : dim.status === "A_CLARIFIER"
                    ? HelpCircle
                    : AlertCircle;

              const colorCls =
                dim.status === "TRES_COMPATIBLES"
                  ? "text-[#0E9F6E]"
                  : dim.status === "COMPATIBLES"
                    ? "text-[#111111]"
                    : dim.status === "A_CLARIFIER"
                      ? "text-[#B45309]"
                      : "text-[#DC2626]";

              return (
                <div
                  key={dim.key}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#F5F6F8] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111111] truncate">
                      {dim.label}
                    </div>
                    <div className={`text-[11px] flex items-center gap-1 mt-0.5 ${colorCls}`}>
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{dim.note}</span>
                    </div>
                  </div>
                  <div className="text-xs font-bold tabular-nums text-[#111111]">
                    {dim.score !== null ? `${dim.score}%` : "—"}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E3E6EC] text-[11px] text-[#666B75]">
            <span>
              Ce qui correspond : {compatibility.satisfiedCriteriaCount} critère(s) · À clarifier :{" "}
              {compatibility.unknownCriteriaCount} critère(s) non renseigné(s)
            </span>
            <span>Un score de compatibilité n&apos;est pas une promesse amoureuse.</span>
          </div>
        </>
      )}
    </div>
  );
}
