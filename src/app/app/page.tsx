"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CompatibilityCard } from "@/components/CompatibilityCard";
import { PublicProfileCard } from "@/lib/types";
import {
  Ban,
  Flag,
  Heart,
  MapPin,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from "lucide-react";

const GOAL_LABELS: Record<string, string> = {
  SERIOUS: "Relation sérieuse",
  MARRIAGE: "Mariage",
  LONG_TERM_NO_MARRIAGE: "Durable sans mariage",
  NON_EXCLUSIVE: "Relation non exclusive",
  CASUAL: "Occasionnelle",
  DISCOVERY: "Découverte",
  FRIENDSHIP: "Amitié évolutive",
};

export default function DiscoverPage() {
  const [profiles, setProfiles] = useState<PublicProfileCard[]>([]);
  const [standouts, setStandouts] = useState<PublicProfileCard[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [matchBanner, setMatchBanner] = useState<{ name: string; score: number } | null>(null);

  // Filtres
  const [showFilters, setShowFilters] = useState(false);
  const [maxDistance, setMaxDistance] = useState(50);
  const [minScore, setMinScore] = useState(0);

  // Modal Like ciblé
  const [likeModal, setLikeModal] = useState<{
    profile: PublicProfileCard;
    targetType: "PROFILE" | "PROMPT" | "ATTRIBUTE";
    targetLabel: string;
    isSuperLike: boolean;
  } | null>(null);
  const [likeComment, setLikeComment] = useState("");

  // Modal Signalement
  const [reportTarget, setReportTarget] = useState<PublicProfileCard | null>(null);
  const [reportReason, setReportReason] = useState("Faux profil");
  const [reportDetails, setReportDetails] = useState("");

  const loadDiscover = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (maxDistance) qs.set("maxDistanceKm", String(maxDistance));
      if (minScore > 0) qs.set("minScore", String(minScore));
      const res = await fetch(`/api/discover?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProfiles(data.profiles || []);
        setStandouts(data.standouts || []);
        setCanUndo(Boolean(data.canUndoPass));
        setIsPaid(Boolean(data.isPaidPlan));
      }
    } finally {
      setLoading(false);
    }
  }, [maxDistance, minScore]);

  useEffect(() => {
    loadDiscover();
  }, [loadDiscover]);

  const current = profiles[0] || null;

  async function handlePass(userId: string) {
    setFeedback(null);
    const res = await fetch("/api/discover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "PASS", targetUserId: userId }),
    });
    if (res.ok) {
      await loadDiscover();
    }
  }

  async function handleUndo() {
    setFeedback(null);
    const res = await fetch("/api/discover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UNDO" }),
    });
    if (res.ok) {
      setFeedback("Dernier passage annulé.");
      await loadDiscover();
    }
  }

  async function sendLike(e: React.FormEvent) {
    e.preventDefault();
    if (!likeModal) return;
    setFeedback(null);

    const res = await fetch("/api/likes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        receiverId: likeModal.profile.userId,
        targetType: likeModal.targetType,
        isSuperLike: likeModal.isSuperLike,
        comment: likeComment,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Impossible d'envoyer cet intérêt.");
      return;
    }

    const likedName = likeModal.profile.displayName;
    setLikeModal(null);
    setLikeComment("");
    if (data.matched) {
      setMatchBanner({ name: likedName, score: data.mutualScore || 85 });
    } else {
      setFeedback(`Intérêt envoyé à ${likedName}.`);
    }
    await loadDiscover();
  }

  async function handleBlock(userId: string, name: string) {
    await fetch("/api/safety", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "BLOCK", targetUserId: userId }),
    });
    setFeedback(`${name} a été bloqué(e) et ne réapparaîtra plus.`);
    await loadDiscover();
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportTarget) return;
    await fetch("/api/safety", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "REPORT",
        targetUserId: reportTarget.userId,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    setReportTarget(null);
    setReportDetails("");
    setFeedback("Signalement enregistré pour modération.");
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top bar controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Découvrir</h1>
            <p className="text-xs text-[#777777]">
              Profils filtrés selon vos critères réciproques et vos dealbreakers.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canUndo && (
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E9E7E2] bg-white text-xs font-medium hover:border-[#151515] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Annuler le dernier passage</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#151515] text-white text-xs font-medium cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtres</span>
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="rounded-2xl bg-white border border-[#E9E7E2] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">
                Distance max ({maxDistance} km)
              </label>
              <input
                type="range"
                min={5}
                max={150}
                value={maxDistance}
                onChange={(e) => setMaxDistance(Number(e.target.value))}
                className="w-full accent-[#F16C4B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Compatibilité min ({minScore} %) {!isPaid && "· Réservé Premium/Gold"}
              </label>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                disabled={!isPaid}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="w-full accent-[#F16C4B]"
              />
            </div>
          </div>
        )}

        {feedback && (
          <div className="rounded-xl bg-white border border-[#E9E7E2] px-4 py-2.5 text-xs font-medium text-[#151515]">
            {feedback}
          </div>
        )}

        {matchBanner && (
          <div className="rounded-2xl bg-[#151515] text-white p-5 flex flex-wrap items-center justify-between gap-4 border border-[#F16C4B]">
            <div>
              <div className="text-xs uppercase tracking-widest text-[#F16C4B] font-semibold">
                Match réciproque · {matchBanner.score} %
              </div>
              <div className="font-display text-xl font-bold mt-0.5">
                C&apos;est réciproque avec {matchBanner.name}. À vous de jouer.
              </div>
            </div>
            <Link
              href="/app/messages"
              className="px-5 py-2.5 rounded-full bg-[#F16C4B] text-white text-xs font-semibold"
            >
              Démarrer la conversation
            </Link>
          </div>
        )}

        {/* Compatibilités remarquables (Standouts) */}
        {standouts.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#777777]">
              <Sparkles className="w-3.5 h-3.5 text-[#F16C4B]" />
              <span>Compatibilités remarquables</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {standouts.map((s) => (
                <button
                  key={s.userId}
                  type="button"
                  onClick={() =>
                    setLikeModal({
                      profile: s,
                      targetType: "PROFILE",
                      targetLabel: `Profil de ${s.displayName}`,
                      isSuperLike: true,
                    })
                  }
                  className="shrink-0 w-56 text-left rounded-2xl bg-white border border-[#E9E7E2] p-3 hover:border-[#F16C4B] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm">{s.displayName}, {s.age}</span>
                    <span className="text-xs font-bold text-[#1F7A53] tabular-nums">
                      {s.compatibility?.mutualScore} %
                    </span>
                  </div>
                  <div className="text-[11px] text-[#777777] mt-0.5">
                    {s.city} · Complétude {s.completenessScore} %
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Main Profile Card (Editorial Hinge-inspired, non-swipe) */}
        {loading ? (
          <div className="rounded-3xl bg-white border border-[#E9E7E2] p-10 text-center text-sm text-[#777777]">
            Calcul des compatibilités réciproques...
          </div>
        ) : !current ? (
          <div className="rounded-3xl bg-white border border-[#E9E7E2] p-10 text-center space-y-3">
            <h2 className="font-display text-xl font-bold">Aucun nouveau profil dans ces critères</h2>
            <p className="text-xs text-[#777777] max-w-md mx-auto">
              Tous les profils compatibles ont déjà été vus, ou vos dealbreakers actuels filtrent
              l&apos;ensemble des profils disponibles.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              {canUndo && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="px-4 py-2 rounded-full bg-[#151515] text-white text-xs font-semibold cursor-pointer"
                >
                  Annuler le dernier passage
                </button>
              )}
              <Link
                href="/app/profile"
                className="px-4 py-2 rounded-full border border-[#E9E7E2] text-xs font-semibold"
              >
                Ajuster mes critères
              </Link>
            </div>
          </div>
        ) : (
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left column: Photo + identity + quick actions */}
            <div className="lg:col-span-5 rounded-3xl bg-white border border-[#E9E7E2] overflow-hidden">
              <div className="relative aspect-[4/5] bg-[#151515]">
                {current.media[0] && (
                  <img
                    src={current.media[0].url}
                    alt={current.displayName}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  {current.verifications.selfie === "VERIFIED" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#151515]/85 text-white text-[11px] font-medium">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#F16C4B]" />
                      Selfie vérifié
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-white/90 text-[#151515] text-[11px] font-medium tabular-nums">
                    Profil complet à {current.completenessScore} %
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-bold">
                      {current.displayName}, {current.age}
                    </h2>
                    <div className="flex items-center gap-1.5 text-xs text-[#777777] mt-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>
                        {current.approximateArea} · {current.distanceKm} km
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F8F7F4] border border-[#E9E7E2]">
                    {GOAL_LABELS[current.relationshipGoal || ""] || "Intention précisée"}
                  </span>
                </div>

                {current.bio && (
                  <p className="text-sm text-[#292929] leading-relaxed">{current.bio}</p>
                )}

                {/* Action buttons */}
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handlePass(current.userId)}
                    className="flex items-center justify-center gap-1.5 py-3 rounded-full border border-[#E9E7E2] hover:border-[#151515] text-xs font-semibold cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>Passer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLikeModal({
                        profile: current,
                        targetType: "PROFILE",
                        targetLabel: `Profil de ${current.displayName}`,
                        isSuperLike: false,
                      })
                    }
                    className="flex items-center justify-center gap-1.5 py-3 rounded-full bg-[#151515] text-white hover:bg-[#292929] text-xs font-semibold cursor-pointer"
                  >
                    <Heart className="w-4 h-4 text-[#F16C4B]" />
                    <span>Liker</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLikeModal({
                        profile: current,
                        targetType: "PROFILE",
                        targetLabel: `Coup de cœur pour ${current.displayName}`,
                        isSuperLike: true,
                      })
                    }
                    className="flex items-center justify-center gap-1.5 py-3 rounded-full bg-[#F16C4B] text-white hover:bg-[#DC5838] text-xs font-semibold cursor-pointer"
                  >
                    <Star className="w-4 h-4" />
                    <span>Coup de cœur</span>
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E9E7E2] text-[11px] text-[#777777]">
                  <button
                    type="button"
                    onClick={() => setReportTarget(current)}
                    className="inline-flex items-center gap-1 hover:text-[#C93B2B] cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Signaler</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBlock(current.userId, current.displayName)}
                    className="inline-flex items-center gap-1 hover:text-[#C93B2B] cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Bloquer</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right column: Compatibility breakdown + Structured attributes + Prompts */}
            <div className="lg:col-span-7 space-y-5">
              {current.compatibility && (
                <CompatibilityCard compatibility={current.compatibility} />
              )}

              {/* Structured transparency grid */}
              <div className="rounded-2xl bg-white border border-[#E9E7E2] p-5 space-y-4">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#777777]">
                  Repères structurés (carte sur table)
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  {current.profession && (
                    <div className="rounded-xl bg-[#F8F7F4] p-3">
                      <div className="text-[#777777]">Profession</div>
                      <div className="font-semibold mt-0.5">{current.profession}</div>
                      <div className="text-[10px] text-[#777777] mt-0.5">
                        {current.verifications.professional === "VERIFIED" ? "Vérifié" : "Déclaré"}
                      </div>
                    </div>
                  )}
                  {current.wantsChildren && (
                    <div className="rounded-xl bg-[#F8F7F4] p-3">
                      <div className="text-[#777777]">Souhaite des enfants</div>
                      <div className="font-semibold mt-0.5">{current.wantsChildren}</div>
                    </div>
                  )}
                  {current.physicalHighlights.map((h) => (
                    <div key={h.key} className="rounded-xl bg-[#F8F7F4] p-3">
                      <div className="text-[#777777]">{h.label}</div>
                      <div className="font-semibold mt-0.5 tabular-nums">
                        {h.value} {h.unit || ""}
                      </div>
                    </div>
                  ))}
                  {current.lifestyleHighlights.map((h) => (
                    <div key={h.key} className="rounded-xl bg-[#F8F7F4] p-3">
                      <div className="text-[#777777]">{h.label}</div>
                      <div className="font-semibold mt-0.5">{h.value}</div>
                    </div>
                  ))}
                  {current.financialSummary && (
                    <div className="rounded-xl bg-[#F8F7F4] p-3">
                      <div className="text-[#777777]">Revenus déclarés</div>
                      <div className="font-semibold mt-0.5">{current.financialSummary.label}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Editorial Prompts with targeted likes */}
              <div className="space-y-3">
                {current.prompts.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-white border border-[#E9E7E2] p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F16C4B]">
                        {p.theme}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLikeModal({
                            profile: current,
                            targetType: "PROMPT",
                            targetLabel: p.question,
                            isSuperLike: false,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F7F4] hover:bg-[#F16C4B] hover:text-white text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>Réagir à cette réponse</span>
                      </button>
                    </div>
                    <div className="text-xs font-medium text-[#777777]">{p.question}</div>
                    <p className="text-sm font-medium text-[#151515] leading-relaxed">
                      {p.answerText}
                    </p>
                    {p.endorsedBy && (
                      <div className="rounded-xl bg-[#F8F7F4] border border-[#D9C6AC] p-2.5 text-xs text-[#292929]">
                        <span className="font-semibold">Avis d&apos;un proche : </span>
                        {p.endorsedBy}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </article>
        )}

        {/* Modal Like Ciblé */}
        {likeModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form
              onSubmit={sendLike}
              className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 border border-[#E9E7E2]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">
                  {likeModal.isSuperLike ? "Envoyer un Coup de cœur" : "Réagir avec un message"}
                </h3>
                <button
                  type="button"
                  onClick={() => setLikeModal(null)}
                  className="p-1 text-[#777777] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="text-xs text-[#777777] bg-[#F8F7F4] p-3 rounded-xl">
                Cible : <strong className="text-[#151515]">{likeModal.targetLabel}</strong>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Commentaire contextualisé (modéré automatiquement)
                </label>
                <textarea
                  rows={3}
                  value={likeComment}
                  onChange={(e) => setLikeComment(e.target.value)}
                  placeholder="Explique ce qui t'a interpellé sur ce profil ou cette réponse..."
                  className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] p-3 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#F16C4B] text-white py-3 text-sm font-semibold cursor-pointer"
              >
                Envoyer
              </button>
            </form>
          </div>
        )}

        {/* Modal Signalement */}
        {reportTarget && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form
              onSubmit={submitReport}
              className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 border border-[#E9E7E2]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">Signaler {reportTarget.displayName}</h3>
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="p-1 text-[#777777] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3 py-2.5 text-sm"
              >
                <option value="Faux profil">Faux profil</option>
                <option value="Usurpation d'identité">Usurpation d&apos;identité</option>
                <option value="Harcèlement">Harcèlement</option>
                <option value="Sollicitations sexuelles non consenties">
                  Sollicitations sexuelles non consenties
                </option>
                <option value="Arnaque financière">Arnaque financière</option>
                <option value="Contenu interdit">Contenu interdit</option>
              </select>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Précisions pour l'équipe de modération..."
                className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] p-3 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#C93B2B] text-white py-3 text-sm font-semibold cursor-pointer"
              >
                Transmettre le signalement
              </button>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
