"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CompatibilityCard } from "@/components/CompatibilityCard";
import {
  getRelationshipGoalLabel,
  getWantsChildrenLabel,
  PublicProfileCard,
} from "@/lib/types";
import {
  Ban,
  Check,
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

const MICRO_QUESTIONS: Array<{
  id: string;
  field: "wants_children" | "availability" | "marital_status";
  question: string;
  options: Array<{ label: string; value: string }>;
}> = [
  {
    id: "mq_children",
    field: "wants_children",
    question: "Souhaites-tu avoir des enfants ?",
    options: [
      { label: "Oui", value: "OUI" },
      { label: "Non", value: "NON" },
      { label: "Peut-être", value: "PEUT_ETRE" },
      { label: "Je ne sais pas", value: "JE_NE_SAIS_PAS" },
    ],
  },
  {
    id: "mq_avail",
    field: "availability",
    question: "Disponibilité pour se voir",
    options: [
      { label: "Soirées & week-ends", value: "Soirées & week-ends" },
      { label: "Flexible", value: "Flexible" },
      { label: "Week-ends surtout", value: "Week-ends" },
    ],
  },
  {
    id: "mq_marital",
    field: "marital_status",
    question: "Situation actuelle",
    options: [
      { label: "Célibataire", value: "Célibataire" },
      { label: "Divorcé(e)", value: "Divorcé(e)" },
      { label: "Séparé(e)", value: "Séparé(e)" },
    ],
  },
];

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
  const [photoIdx, setPhotoIdx] = useState(0);

  // Micro-questions 1-tap
  const [mqIdx, setMqIdx] = useState(0);
  const [mqDone, setMqDone] = useState(false);

  // Tinder-like Swipe state
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<"left" | "right" | "up" | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const swipeMovedRef = useRef(false);

  const [likeModal, setLikeModal] = useState<{
    profile: PublicProfileCard;
    targetType: "PROFILE" | "PROMPT" | "ATTRIBUTE";
    targetLabel: string;
    isSuperLike: boolean;
  } | null>(null);
  const [likeComment, setLikeComment] = useState("");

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
    setDragOffset({ x: 0, y: 0 });
    setExitDirection(null);
    setIsDragging(false);
  }, [current?.userId]);

  async function handlePass(userId: string) {
    setFeedback(null);
    setExitDirection("left");
    const res = await fetch("/api/discover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "PASS", targetUserId: userId }),
    });
    if (res.ok) {
      await loadDiscover();
    } else {
      setExitDirection(null);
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

  async function sendInstantLike(profile: PublicProfileCard, isSuperLike: boolean) {
    setFeedback(null);
    setExitDirection(isSuperLike ? "up" : "right");
    const res = await fetch("/api/likes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        receiverId: profile.userId,
        targetType: "PROFILE",
        isSuperLike,
        comment: "",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setExitDirection(null);
      setFeedback(data.error || "Envoi impossible.");
      return;
    }
    if (data.matched) {
      setMatchBanner({
        name: profile.displayName,
        score: data.mutualScore,
      });
    } else {
      setFeedback(
        isSuperLike
          ? `Coup de cœur envoyé à ${profile.displayName}.`
          : `Intérêt envoyé à ${profile.displayName}.`
      );
    }
    await loadDiscover();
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
      setFeedback(data.error || "Envoi refusé.");
      return;
    }
    if (data.matched) {
      setMatchBanner({
        name: likeModal.profile.displayName,
        score: data.mutualScore,
      });
    } else {
      setFeedback(
        likeModal.isSuperLike
          ? `Coup de cœur envoyé à ${likeModal.profile.displayName}.`
          : `Intérêt envoyé à ${likeModal.profile.displayName}.`
      );
    }
    setLikeModal(null);
    setLikeComment("");
    await loadDiscover();
  }

  async function handleBlock(userId: string, name: string) {
    await fetch("/api/safety", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "BLOCK", targetUserId: userId }),
    });
    setFeedback(`${name} a été bloqué et ne réapparaîtra plus.`);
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

  async function answerMicroQuestion(field: string, value: string) {
    await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: { [field]: value } }),
    });
    setFeedback("Préférence enregistrée pour affiner tes compatibilités.");
    if (mqIdx + 1 < MICRO_QUESTIONS.length) {
      setMqIdx(mqIdx + 1);
    } else {
      setMqDone(true);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button")) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    swipeMovedRef.current = false;
    setIsDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      swipeMovedRef.current = true;
    }
    setDragOffset({ x: dx, y: Math.min(40, Math.max(-140, dy * 0.45)) });
  }

  function handlePointerEnd() {
    if (!pointerStartRef.current || !current) return;
    const { x, y } = dragOffset;
    pointerStartRef.current = null;
    setIsDragging(false);

    if (x <= -85) {
      void handlePass(current.userId);
      return;
    }
    if (x >= 85) {
      void sendInstantLike(current, false);
      return;
    }
    if (y <= -65) {
      setDragOffset({ x: 0, y: 0 });
      setLikeModal({
        profile: current,
        targetType: "PROFILE",
        targetLabel: `Coup de cœur pour ${current.displayName}`,
        isSuperLike: true,
      });
      return;
    }
    setDragOffset({ x: 0, y: 0 });
  }

  const cardTransform = exitDirection
    ? exitDirection === "left"
      ? "translate3d(-130%, 24px, 0) rotate(-14deg)"
      : exitDirection === "right"
        ? "translate3d(130%, 24px, 0) rotate(14deg)"
        : "translate3d(0, -110%, 0) scale(0.95)"
    : `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) rotate(${(dragOffset.x * 0.045).toFixed(2)}deg)`;

  const activeMicro = MICRO_QUESTIONS[mqIdx];

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Barre utilitaire ultra-compacte : la photo reste immédiatement tout en haut */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111111]">
              <span className="w-2 h-2 rounded-full bg-[#1B4BFF]" />
              Découvrir
            </span>
            {current && (
              <span className="text-[11px] text-[#666B75] truncate">
                · {profiles.length} profil{profiles.length > 1 ? "s" : ""} compatible
                {profiles.length > 1 ? "s" : ""}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canUndo && (
              <button
                type="button"
                onClick={handleUndo}
                aria-label="Annuler le dernier passage"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F5F6F8] hover:bg-[#ECEEF2] text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Annuler</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                showFilters
                  ? "bg-[#1B4BFF] text-white"
                  : "bg-[#111111] text-white hover:bg-[#2E3138]"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtres</span>
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="rounded-[24px] bg-[#F5F6F8] p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <div className="flex justify-end">
              <Link
                href="/app/profile"
                className="text-xs font-bold text-[#1B4BFF] hover:underline"
              >
                Ouvrir Delusional Mode (Réalité statistique) &amp; critères complets →
              </Link>
            </div>
          </div>
        )}

        {feedback && (
          <div className="rounded-2xl bg-[#EEF2FF] text-[#1B4BFF] px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Fermer"
              className="p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {matchBanner && (
          <div className="rounded-[24px] bg-[#111111] text-white p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-[#34D399] font-bold">
                Match réciproque · {matchBanner.score}%
              </div>
              <div className="font-display text-lg font-extrabold mt-0.5">
                C&apos;est réciproque avec {matchBanner.name}. À vous de jouer.
              </div>
            </div>
            <Link
              href="/app/messages"
              className="px-5 py-2.5 rounded-full bg-[#1B4BFF] text-white text-xs font-bold hover:bg-[#103BE0]"
            >
              Démarrer la conversation
            </Link>
          </div>
        )}

        {/* Main Profile View — PHOTO DIRECTEMENT EN HAUT */}
        {loading ? (
          <div className="rounded-[32px] bg-[#F5F6F8] aspect-[4/5] max-w-md mx-auto flex items-center justify-center text-sm text-[#666B75]">
            Calcul des compatibilités réciproques...
          </div>
        ) : !current ? (
          <div className="rounded-[28px] bg-[#F5F6F8] p-10 text-center space-y-4">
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
            {/* Hero Swipeable Photo Card + Floating Icon Dock */}
            <div className="lg:col-span-5">
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                style={{
                  transform: cardTransform,
                  opacity: exitDirection ? 0 : 1,
                  transition: isDragging
                    ? "none"
                    : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease",
                  touchAction: "pan-y",
                }}
                className="relative rounded-[32px] overflow-hidden bg-[#111111] shadow-[0_20px_50px_rgba(17,17,17,0.16)] select-none cursor-grab active:cursor-grabbing"
              >
                <div className="relative aspect-[4/5]">
                  {activePhoto ? (
                    <img
                      src={activePhoto.url}
                      alt={`${current.displayName} — photo ${photoIdx + 1}`}
                      draggable={false}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/60 text-xs">
                      Aucune photo publiée
                    </div>
                  )}

                  {/* Swipe Stamp Overlays */}
                  {dragOffset.x < -28 && (
                    <div className="absolute top-14 right-5 z-30 -rotate-12 px-4 py-1.5 rounded-xl border-2 border-[#EF4444] bg-white/95 text-[#EF4444] font-display text-sm font-extrabold tracking-widest shadow-lg">
                      PASSER
                    </div>
                  )}
                  {dragOffset.x > 28 && (
                    <div className="absolute top-14 left-5 z-30 rotate-12 px-4 py-1.5 rounded-xl border-2 border-[#0E9F6E] bg-white/95 text-[#0E9F6E] font-display text-sm font-extrabold tracking-widest shadow-lg">
                      J&apos;AIME
                    </div>
                  )}
                  {dragOffset.y < -36 && Math.abs(dragOffset.x) < 50 && (
                    <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl border-2 border-[#1B4BFF] bg-white/95 text-[#1B4BFF] font-display text-xs font-extrabold tracking-widest shadow-lg whitespace-nowrap">
                      ★ COUP DE CŒUR
                    </div>
                  )}

                  {/* Story-style photo switcher bars */}
                  {activePhotos.length > 1 && (
                    <>
                      <div className="absolute top-3 left-4 right-4 z-20 flex gap-1.5">
                        {activePhotos.map((m, idx) => (
                          <button
                            key={m.id}
                            type="button"
                            aria-label={`Afficher photo ${idx + 1}`}
                            onClick={() => {
                              if (!swipeMovedRef.current) setPhotoIdx(idx);
                            }}
                            className={`h-1 flex-1 rounded-full cursor-pointer transition-colors ${
                              idx === photoIdx ? "bg-white" : "bg-white/35"
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        aria-label="Photo précédente"
                        onClick={() => {
                          if (!swipeMovedRef.current) {
                            setPhotoIdx(
                              (prev) => (prev - 1 + activePhotos.length) % activePhotos.length
                            );
                          }
                        }}
                        className="absolute inset-y-12 left-0 w-1/3 z-10 cursor-pointer"
                      />
                      <button
                        type="button"
                        aria-label="Photo suivante"
                        onClick={() => {
                          if (!swipeMovedRef.current) {
                            setPhotoIdx((prev) => (prev + 1) % activePhotos.length);
                          }
                        }}
                        className="absolute inset-y-12 right-0 w-1/3 z-10 cursor-pointer"
                      />
                    </>
                  )}

                  {/* Top Trust Badges */}
                  <div className="absolute top-7 left-4 right-4 flex items-center justify-between gap-2 z-20 pointer-events-none">
                    {current.verifications.selfie === "VERIFIED" ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-[#111111] text-[11px] font-bold shadow-sm">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0E9F6E]" />
                        Selfie vérifié
                      </span>
                    ) : (
                      <span />
                    )}
                    {current.compatibility && (
                      <span className="px-3 py-1 rounded-full bg-[#111111]/80 text-white text-[11px] font-extrabold tabular-nums backdrop-blur">
                        {current.compatibility.mutualScore}% mutuel
                      </span>
                    )}
                  </div>

                  {/* Bottom Identity Scrim (laisse place au dock flottant ✕ ★ ♥) */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-5 pt-20 pb-11 text-white pointer-events-none">
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight leading-none">
                          {current.displayName}, {current.age}
                        </h1>
                        <div className="flex items-center gap-1.5 text-xs text-white/85 mt-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>
                            {current.approximateArea} · {current.distanceKm} km
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 justify-end">
                        <span className="shrink-0 text-[11px] font-bold px-3 py-1 rounded-full bg-[#1B4BFF] text-white">
                          {getRelationshipGoalLabel(current.relationshipGoal)}
                        </span>
                        {current.secondaryGoal && (
                          <span className="shrink-0 text-[11px] font-bold px-3 py-1 rounded-full bg-white/20 backdrop-blur text-white">
                            + {getRelationshipGoalLabel(current.secondaryGoal)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Luxury Tinder × Bumble Floating Pure-Icon Dock (✕  ★  ♥) */}
              <div className="-mt-7 relative z-30 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={() => handlePass(current.userId)}
                  aria-label="Passer"
                  title="Glisse à gauche ou clique pour passer"
                  className="w-14 h-14 rounded-full bg-white border border-[#E3E6EC] shadow-[0_10px_28px_rgba(17,17,17,0.14)] text-[#111111] hover:text-[#EF4444] hover:border-[#EF4444]/40 hover:scale-105 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-6 h-6 stroke-[2.5]" />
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
                  aria-label="Coup de cœur"
                  title="Envoyer un Coup de cœur"
                  className="w-16 h-16 rounded-full bg-[#1B4BFF] text-white shadow-[0_14px_30px_rgba(27,75,255,0.42)] hover:bg-[#103BE0] hover:scale-105 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
                >
                  <Star className="w-7 h-7 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={() => sendInstantLike(current, false)}
                  aria-label="Ça m'intéresse"
                  title="Glisse à droite ou clique pour aimer"
                  className="w-14 h-14 rounded-full bg-[#111111] text-white shadow-[0_10px_28px_rgba(17,17,17,0.25)] hover:bg-[#0E9F6E] hover:scale-105 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
                >
                  <Heart className="w-6 h-6 fill-current" />
                </button>
              </div>

              <p className="text-center text-[11px] text-[#666B75] mt-2.5">
                Glisse à gauche pour passer · à droite pour liker · ★ pour un coup de cœur
              </p>

              {/* Bio + Safety actions */}
              <div className="mt-4 rounded-[26px] bg-white border border-[#E3E6EC] p-5 space-y-3">
                {current.bio && (
                  <p className="text-sm text-[#2E3138] leading-relaxed">{current.bio}</p>
                )}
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

            {/* Right Column: Compatibility + Specs + Prompts + 1-Tap Micro-Questions + Standouts */}
            <div className="lg:col-span-7 space-y-5">
              {current.compatibility && (
                <CompatibilityCard compatibility={current.compatibility} />
              )}

              {/* Structured Specs */}
              <div className="rounded-[28px] bg-white border border-[#E3E6EC] p-5 sm:p-6 space-y-3.5">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#666B75]">
                  Repères factuels · Carte sur table
                </h2>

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
                      Enfants souhaités : {getWantsChildrenLabel(current.wantsChildren)}
                    </span>
                  )}
                  {current.culturalBackground &&
                    current.culturalBackground !== "Je préfère ne pas répondre" && (
                      <span className="rounded-full bg-[#F5F6F8] px-3.5 py-2 text-xs font-semibold text-[#111111]">
                        Culture : {current.culturalBackground}
                      </span>
                    )}
                  {current.politicalOrientation &&
                    current.politicalOrientation !== "Je préfère ne pas répondre" && (
                      <span className="rounded-full bg-[#F5F6F8] px-3.5 py-2 text-xs font-semibold text-[#111111]">
                        Politique : {current.politicalOrientation}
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

              {/* Editorial Prompts with 1-tap reaction */}
              <div className="space-y-3">
                {current.prompts.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-[28px] bg-white border border-[#E3E6EC] p-5 sm:p-6 space-y-3"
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

              {/* Micro-question 1-tap (Sprint 1 — sans formulaire lourd) */}
              {!mqDone && activeMicro && (
                <section className="rounded-[24px] bg-[#111111] text-white p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#60A5FA]">
                      Affiner ton profil en 1 tap
                    </span>
                    <span className="text-[11px] text-white/60 tabular-nums">
                      {mqIdx + 1} / {MICRO_QUESTIONS.length}
                    </span>
                  </div>
                  <div className="font-display text-sm font-bold">{activeMicro.question}</div>
                  <div className="flex flex-wrap gap-2">
                    {activeMicro.options.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => answerMicroQuestion(activeMicro.field, opt.value)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-[#1B4BFF] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 text-[#34D399]" />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Standouts déplacés sous la fiche principale pour laisser la photo tout en haut */}
              {standouts.length > 0 && (
                <section className="rounded-[28px] bg-[#F5F6F8] p-5 space-y-3">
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
                            targetLabel: `Coup de cœur pour ${s.displayName}`,
                            isSuperLike: true,
                          })
                        }
                        className="shrink-0 w-60 text-left rounded-2xl bg-white hover:bg-[#EEF2FF] p-3 flex items-center gap-3 border border-[#E3E6EC] transition-colors cursor-pointer"
                      >
                        {s.media[0] ? (
                          <img
                            src={s.media[0].url}
                            alt={s.displayName}
                            className="w-12 h-12 rounded-full object-cover shrink-0 bg-[#111111]"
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
            </div>
          </article>
        )}

        {/* Modal Coup de cœur / Commentaire ciblé */}
        {likeModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={sendLike}
              className="w-full max-w-md rounded-[28px] bg-white p-6 space-y-4 border border-[#E3E6EC]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold">
                  {likeModal.isSuperLike ? "Envoyer un Coup de cœur ★" : "Réagir avec un message"}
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
                  Message d&apos;accroche (facultatif · modéré)
                </label>
                <textarea
                  rows={3}
                  value={likeComment}
                  onChange={(e) => setLikeComment(e.target.value)}
                  placeholder="Explique en deux phrases ce qui te parle..."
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
