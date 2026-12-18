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

  const [showFilters, setShowFilters] = useState(false);
  const [maxDistance, setMaxDistance] = useState(50);
  const [minScore, setMinScore] = useState(0);

  const [likeModal, setLikeModal] = useState<{
    profile: PublicProfileCard;
    targetType: "PROFILE" | "PROMPT" | "ATTRIBUTE";
    targetLabel: string;
    isSuperLike: boolean;
  } | null>(null);
  const [likeComment, setLikeComment] = useState("");
  const [photoIdx, setPhotoIdx] = useState(0);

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
  const activePhotos = current?.media?.length ? current.media : [];
  const activePhoto = activePhotos[photoIdx] || activePhotos[0] || null;

  useEffect(() => {
    setPhotoIdx(0);
  }, [current?.userId]);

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
    setFeedback(`${name} a été bloqué(e).`);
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
    setFeedback("Signalement transmis à la modération.");
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold">À toi de voir.</h1>
            <p className="text-xs text-[#666B75]">
              Des profils. Des attentes. Des possibilités — classés selon votre compatibilité
              réciproque.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canUndo && (
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5F6F8] hover:bg-[#ECEEF2] text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Annuler</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtres</span>
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="rounded-[24px] bg-[#F5F6F8] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 tabular-nums">
                Distance max ({maxDistance} km)
              </label>
              <input
                type="range"
                min={5}
                max={150}
                value={maxDistance}
                onChange={(e) => setMaxDistance(Number(e.target.value))}
                className="w-full accent-[#1B4BFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 tabular-nums">
                Compatibilité min ({minScore}%) {!isPaid && "· Premium/Gold"}
              </label>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                disabled={!isPaid}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="w-full accent-[#1B4BFF]"
              />
            </div>
          </div>
        )}

        {feedback && (
          <div className="rounded-2xl bg-[#EEF2FF] text-[#1B4BFF] px-4 py-3 text-xs font-semibold">
            {feedback}
          </div>
        )}

        {matchBanner && (
          <div className="rounded-[28px] bg-[#111111] text-white p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-[#34D399] font-bold">
                Match réciproque · {matchBanner.score}%
              </div>
              <div className="font-display text-xl font-extrabold mt-0.5">
                C&apos;est réciproque avec {matchBanner.name}. À vous de jouer.
              </div>
            </div>
            <Link
              href="/app/messages"
              className="px-6 py-3 rounded-full bg-[#1B4BFF] text-white text-xs font-bold hover:bg-[#103BE0]"
            >
              Démarrer la conversation
            </Link>
          </div>
        )}

        {/* Compatibilités remarquables */}
        {standouts.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#666B75]">
              <Sparkles className="w-3.5 h-3.5 text-[#1B4BFF]" />
              <span>Ça vaut le coup de regarder</span>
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
                  className="shrink-0 w-64 text-left rounded-2xl bg-[#F5F6F8] hover:bg-[#EEF2FF] p-3 flex items-center gap-3 transition-colors cursor-pointer"
                >
                  {s.media[0] ? (
                    <img
                      src={s.media[0].url}
                      alt={s.displayName}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#111111]"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display font-bold text-sm text-[#111111] truncate">
                        {s.displayName}, {s.age}
                      </span>
                      <span className="text-xs font-extrabold text-[#0E9F6E] tabular-nums shrink-0">
                        {s.compatibility?.mutualScore}%
                      </span>
                    </div>
                    <div className="text-[11px] text-[#666B75] mt-0.5 truncate">
                      {s.city} · Complétude {s.completenessScore}%
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Main Profile View */}
        {loading ? (
          <div className="rounded-[28px] bg-[#F5F6F8] p-12 text-center text-sm text-[#666B75]">
            Calcul des compatibilités réciproques...
          </div>
        ) : !current ? (
          <div className="rounded-[28px] bg-[#F5F6F8] p-12 text-center space-y-4">
            <h2 className="font-display text-xl font-extrabold">
              On a fait le tour pour le moment.
            </h2>
            <p className="text-xs text-[#666B75] max-w-md mx-auto">
              Élargis un peu tes critères ou reviens plus tard pour découvrir de nouveaux profils
              compatibles.
            </p>
            <div className="flex justify-center gap-2 pt-1">
              {canUndo && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer"
                >
                  Annuler le dernier passage
                </button>
              )}
              <Link
                href="/app/profile"
                className="px-5 py-2.5 rounded-full bg-white border border-[#E3E6EC] text-xs font-semibold"
              >
                Ajuster mes critères
              </Link>
            </div>
          </div>
        ) : (
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Hero Profile Card — Mobile App First Gallery */}
            <div className="lg:col-span-5 rounded-[32px] bg-[#F5F6F8] overflow-hidden border border-[#E3E6EC]">
              <div className="relative aspect-[4/5] bg-[#111111] select-none">
                {activePhoto ? (
                  <img
                    src={activePhoto.url}
                    alt={`${current.displayName} — photo ${photoIdx + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/60 text-xs">
                    Aucune photo publiée
                  </div>
                )}

                {/* Story-style photo switcher bars (mobile app first) */}
                {activePhotos.length > 1 && (
                  <>
                    <div className="absolute top-2.5 left-4 right-4 z-20 flex gap-1.5">
                      {activePhotos.map((m, idx) => (
                        <button
                          key={m.id}
                          type="button"
                          aria-label={`Afficher photo ${idx + 1}`}
                          onClick={() => setPhotoIdx(idx)}
                          className={`h-1 flex-1 rounded-full cursor-pointer transition-colors ${
                            idx === photoIdx ? "bg-white" : "bg-white/35"
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      aria-label="Photo précédente"
                      onClick={() =>
                        setPhotoIdx((prev) => (prev - 1 + activePhotos.length) % activePhotos.length)
                      }
                      className="absolute inset-y-12 left-0 w-1/3 z-10 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label="Photo suivante"
                      onClick={() => setPhotoIdx((prev) => (prev + 1) % activePhotos.length)}
                      className="absolute inset-y-12 right-0 w-1/3 z-10 cursor-pointer"
                    />
                  </>
                )}

                {/* Top Trust Badges */}
                <div className="absolute top-6 left-4 right-4 flex items-center justify-between gap-2 z-20 pointer-events-none">
                  {current.verifications.selfie === "VERIFIED" ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-[#111111] text-[11px] font-bold shadow-sm">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0E9F6E]" />
                      Selfie vérifié
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="px-3 py-1.5 rounded-full bg-[#111111]/80 text-white text-[11px] font-semibold tabular-nums backdrop-blur">
                    Démo · Profil {current.completenessScore}%
                  </span>
                </div>

                {/* Bottom Overlay Info (Bumble/Hinge clarity) */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 pt-16 text-white">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <h2 className="font-display text-3xl font-extrabold tracking-tight">
                        {current.displayName}, {current.age}
                      </h2>
                      <div className="flex items-center gap-1.5 text-xs text-white/80 mt-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>
                          {current.approximateArea} · {current.distanceKm} km
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] font-bold px-3 py-1 rounded-full bg-[#1B4BFF] text-white">
                      {GOAL_LABELS[current.relationshipGoal || ""] || "Intention"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 bg-white space-y-4">
                {current.bio && (
                  <p className="text-sm text-[#2E3138] leading-relaxed">{current.bio}</p>
                )}

                {/* Tactile Action Dock */}
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handlePass(current.userId)}
                    className="flex items-center justify-center gap-1.5 py-3.5 rounded-full bg-[#F5F6F8] hover:bg-[#ECEEF2] text-[#111111] text-xs font-bold cursor-pointer transition-colors"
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
                    className="flex items-center justify-center gap-1.5 py-3.5 rounded-full bg-[#111111] text-white hover:bg-[#2E3138] text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Heart className="w-4 h-4 text-[#60A5FA]" />
                    <span>Ça m&apos;intéresse</span>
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
                    className="flex items-center justify-center gap-1.5 py-3.5 rounded-full bg-[#1B4BFF] text-white hover:bg-[#103BE0] text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Star className="w-4 h-4" />
                    <span>Coup de cœur</span>
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E3E6EC] text-[11px] font-medium text-[#666B75]">
                  <button
                    type="button"
                    onClick={() => setReportTarget(current)}
                    className="inline-flex items-center gap-1 hover:text-[#DC2626] cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Signaler</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBlock(current.userId, current.displayName)}
                    className="inline-flex items-center gap-1 hover:text-[#DC2626] cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Bloquer</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Compatibility + Specs + Prompts */}
            <div className="lg:col-span-7 space-y-5">
              {current.compatibility && (
                <CompatibilityCard compatibility={current.compatibility} />
              )}

              {/* Structured Specs */}
              <div className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-4">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#666B75]">
                  Repères factuels · Carte sur table
                </h3>

                <div className="flex flex-wrap gap-2">
                  {current.profession && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6F8] px-3.5 py-2 text-xs font-semibold text-[#111111]">
                      {current.profession}
                      <span className="text-[10px] text-[#666B75]">
                        (
                        {current.verifications.professional === "VERIFIED"
                          ? "Information vérifiée"
                          : "Information déclarée"}
                        )
                      </span>
                    </span>
                  )}
                  {current.wantsChildren && (
                    <span className="rounded-full bg-[#F5F6F8] px-3.5 py-2 text-xs font-semibold text-[#111111]">
                      Enfants souhaités : {current.wantsChildren}
                    </span>
                  )}
                  {current.physicalHighlights.map((h) => (
                    <span
                      key={h.key}
                      className="rounded-full bg-[#F5F6F8] px-3.5 py-2 text-xs font-semibold text-[#111111] tabular-nums"
                    >
                      {h.label} : {h.value} {h.unit || ""}
                    </span>
                  ))}
                  {current.lifestyleHighlights.map((h) => (
                    <span
                      key={h.key}
                      className="rounded-full bg-[#F5F6F8] px-3.5 py-2 text-xs font-semibold text-[#111111]"
                    >
                      {h.label} : {h.value}
                    </span>
                  ))}
                  {current.financialSummary && (
                    <span className="rounded-full bg-[#EEF2FF] text-[#1B4BFF] px-3.5 py-2 text-xs font-semibold">
                      Revenus : {current.financialSummary.label}
                    </span>
                  )}
                </div>
              </div>

              {/* Editorial Prompts with thumb-friendly reaction */}
              <div className="space-y-3">
                {current.prompts.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-3"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1B4BFF]">
                      {p.theme}
                    </div>
                    <div className="text-xs font-medium text-[#666B75]">{p.question}</div>
                    <p className="font-display text-lg font-bold text-[#111111] leading-snug">
                      {p.answerText}
                    </p>
                    {p.endorsedBy && (
                      <div className="rounded-2xl bg-[#F5F6F8] p-3 text-xs text-[#2E3138]">
                        <strong className="text-[#111111]">Avis d&apos;un proche : </strong>
                        {p.endorsedBy}
                      </div>
                    )}
                    <div className="flex justify-end pt-1">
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
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5F6F8] hover:bg-[#1B4BFF] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>Réagir à ce prompt</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </article>
        )}

        {/* Modal Like Ciblé */}
        {likeModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={sendLike}
              className="w-full max-w-md rounded-[28px] bg-white p-6 space-y-4 border border-[#E3E6EC]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold">
                  {likeModal.isSuperLike ? "Envoyer un Coup de cœur" : "Réagir avec un message"}
                </h3>
                <button
                  type="button"
                  onClick={() => setLikeModal(null)}
                  className="p-1 text-[#666B75] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="text-xs text-[#666B75] bg-[#F5F6F8] p-3.5 rounded-2xl">
                Cible : <strong className="text-[#111111]">{likeModal.targetLabel}</strong>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Commentaire contextualisé (modéré automatiquement)
                </label>
                <textarea
                  rows={3}
                  value={likeComment}
                  onChange={(e) => setLikeComment(e.target.value)}
                  placeholder="Explique ce qui t'a interpellé..."
                  className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] p-3.5 text-sm outline-none focus:border-[#1B4BFF] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#1B4BFF] text-white py-3.5 text-sm font-semibold hover:bg-[#103BE0] cursor-pointer"
              >
                Envoyer
              </button>
            </form>
          </div>
        )}

        {/* Modal Signalement */}
        {reportTarget && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={submitReport}
              className="w-full max-w-md rounded-[28px] bg-white p-6 space-y-4 border border-[#E3E6EC]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold">
                  Signaler {reportTarget.displayName}
                </h3>
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="p-1 text-[#666B75] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-3.5 py-3 text-sm"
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
                placeholder="Précisions pour la modération..."
                className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] p-3.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#DC2626] text-white py-3.5 text-sm font-semibold cursor-pointer"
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
