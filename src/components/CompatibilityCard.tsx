"use client";

import { CompatibilityResult } from "@/lib/types";
import { AlertCircle, CheckCircle2, HelpCircle, ShieldCheck } from "lucide-react";

interface CompatibilityCardProps {
  compatibility: CompatibilityResult;
  compact?: boolean;
}

export function CompatibilityCard({ compatibility, compact = false }: CompatibilityCardProps) {
  const badgeColor =
    compatibility.mutualScore >= 80
      ? "bg-[#E8F4EE] text-[#1F7A53] border-[#1F7A53]/20"
      : compatibility.mutualScore >= 60
        ? "bg-[#FDF4E7] text-[#C87D20] border-[#C87D20]/20"
        : "bg-[#FCECEB] text-[#C93B2B] border-[#C93B2B]/20";

  return (
    <div className="rounded-2xl border border-[#E9E7E2] bg-white p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
            Votre compatibilité
          </div>
          <div className="flex items-baseline gap-2.5 mt-1">
            <span className="font-display text-3xl font-extrabold tabular-nums text-[#151515]">
              {compatibility.mutualScore} %
            </span>
            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${badgeColor}`}>
              Réciproque
            </span>
          </div>
        </div>

        <div className="text-right space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#292929] bg-[#F8F7F4] border border-[#E9E7E2] px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F16C4B]" />
            <span>{compatibility.confidenceLabel}</span>
          </div>
          <div className="text-[11px] text-[#777777] tabular-nums">
            Toi → Profil : {compatibility.scoreAtoB} % · Profil → Toi : {compatibility.scoreBtoA} %
          </div>
        </div>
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
                  ? "text-[#1F7A53]"
                  : dim.status === "COMPATIBLES"
                    ? "text-[#292929]"
                    : dim.status === "A_CLARIFIER"
                      ? "text-[#C87D20]"
                      : "text-[#C93B2B]";

              return (
                <div
                  key={dim.key}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F4] px-3 py-2 border border-[#E9E7E2]/70"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#151515] truncate">{dim.label}</div>
                    <div className={`text-[11px] flex items-center gap-1 mt-0.5 ${colorCls}`}>
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{dim.note}</span>
                    </div>
                  </div>
                  <div className="text-xs font-semibold tabular-nums text-[#292929]">
                    {dim.score !== null ? `${dim.score} %` : "—"}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E9E7E2] text-[11px] text-[#777777]">
            <span>
              {compatibility.satisfiedCriteriaCount} critère(s) vérifié(s) ·{" "}
              {compatibility.unknownCriteriaCount} donnée(s) à clarifier (non pénalisantes)
            </span>
            <span>Outil d&apos;aide au classement, pas une promesse.</span>
          </div>
        </>
      )}
    </div>
  );
}
