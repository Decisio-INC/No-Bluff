"use client";

import { CompatibilityResult } from "@/lib/types";
import { AlertCircle, CheckCircle2, Compass, HelpCircle, ShieldCheck } from "lucide-react";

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
      {/* Header score + meilleur point de rencontre */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#666B75]">
            Tes compatibilités avec ce profil
          </div>
          <div className="flex items-center gap-3">
            <span className={`font-display text-4xl font-extrabold tabular-nums ${scoreTone}`}>
              {compatibility.mutualScore}%
            </span>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${pillCls}`}>
              A ↔ B alignés
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111] pt-0.5">
            <Compass className="w-3.5 h-3.5 text-[#1B4BFF]" />
            <span>{compatibility.bestMeetingGoal.summary}</span>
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

      {/* Scores séparés par objectif (jamais mélangés dans l'opacité) */}
      {compatibility.objectiveScores?.length > 0 && (
        <div className="rounded-2xl bg-[#F5F6F8] p-3.5 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#666B75]">
            Compatibilité détaillée par objectif
          </div>
          <div className="space-y-2">
            {compatibility.objectiveScores.map((obj) => (
              <div key={obj.goal} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-[#111111]">{obj.label}</span>
                    <span className="text-[11px] text-[#666B75] truncate">· {obj.note}</span>
                  </div>
                  <span
                    className={`font-extrabold tabular-nums shrink-0 ${
                      obj.score >= 70
                        ? "text-[#0E9F6E]"
                        : obj.score >= 45
                          ? "text-[#1B4BFF]"
                          : "text-[#B45309]"
                    }`}
                  >
                    {obj.score} %
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      obj.score >= 70
                        ? "bg-[#0E9F6E]"
                        : obj.score >= 45
                          ? "bg-[#1B4BFF]"
                          : "bg-[#B45309]"
                    }`}
                    style={{ width: `${obj.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mathematical progress gauge */}
      {!compatibility.objectiveScores?.length && (
        <div className="h-2 w-full rounded-full bg-[#ECEEF2] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${barTone}`}
            style={{ width: `${compatibility.mutualScore}%` }}
          />
        </div>
      )}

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
              Convergences : {compatibility.satisfiedCriteriaCount} critère(s) · Inconnus (à
              clarifier) : {compatibility.unknownCriteriaCount}
            </span>
            <span>
              Scores calculés sur critères déclarés — pas une probabilité de réussite du couple.
            </span>
          </div>
        </>
      )}
    </div>
  );
}
