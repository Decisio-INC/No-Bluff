"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { NoBluffLogo } from "@/components/NoBluffLogo";
import { ArrowRight, Check, Lock, ShieldCheck, Smartphone, Sparkles } from "lucide-react";

const PREVIEW_PROFILES = [
  {
    name: "Chloé, 30",
    area: "Paris 6e · Saint-Germain",
    photo: "/images/profiles/chloe.jpg",
    score: 92,
    goal: "Relation sérieuse",
    highlights: ["169 cm", "Veut des enfants", "Sport 3-4x/sem"],
    prompt: "« Je cherche une relation exclusive et construite, pas des échanges interminables sans intention. »",
  },
  {
    name: "Soren, 35",
    area: "Paris 16e · Passy",
    photo: "/images/profiles/soren.jpg",
    score: 88,
    goal: "Mariage",
    highlights: ["186 cm", "Directeur financier", "Non-fumeur"],
    prompt: "« Deux personnes autonomes qui choisissent d'avancer dans la même direction. »",
  },
  {
    name: "Inès, 29",
    area: "Paris 3e · Haut-Marais",
    photo: "/images/profiles/ines.jpg",
    score: 76,
    goal: "Non-exclusif assumé",
    highlights: ["171 cm", "Directrice artistique", "Liberté claire"],
    prompt: "« Tout est dit dès le départ pour éviter de faire perdre du temps à qui que ce soit. »",
  },
];

function RejoindreContent() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState(0);
  const [previewIdx, setPreviewIdx] = useState(0);

  const utmSource = searchParams.get("utm_source");
  const utmCampaign = searchParams.get("utm_campaign");

  useEffect(() => {
    if (utmSource || utmCampaign) {
      try {
        sessionStorage.setItem(
          "nobluff_utm",
          JSON.stringify({
            utm_source: utmSource,
            utm_campaign: utmCampaign,
            utm_medium: searchParams.get("utm_medium"),
            capturedAt: new Date().toISOString(),
          })
        );
      } catch {
        // Ignore storage errors in private mode
      }
    }
  }, [utmSource, utmCampaign, searchParams]);

  const conceptScreens = [
    {
      kicker: "Étape 1 · Ce que tu es",
      title: "Ce que tu es.",
      body: "Présente-toi sans filtre : ton physique, ton rythme de vie, tes projets et ce qui compte pour toi. Tu choisis ce que tu montres.",
    },
    {
      kicker: "Étape 2 · Ce que tu veux",
      title: "Ce que tu veux.",
      body: "Taille, silhouette, situation, intentions, valeurs : exprime tes critères clairement, sans tourner autour du pot.",
    },
    {
      kicker: "Étape 3 · Réciprocité",
      title: "Ce qui vous correspond.",
      body: "Tes attentes comptent. Les siennes aussi. Découvre des profils compatibles dans les deux sens.",
    },
  ];

  const activePreview = PREVIEW_PROFILES[previewIdx];

  return (
    <div className="min-h-screen bg-[#111111] text-white px-4 py-8 flex flex-col justify-between">
      <div className="max-w-2xl mx-auto w-full space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <NoBluffLogo size="md" darkSurface showTagline />
          </Link>
          <Link href="/auth" className="text-xs font-bold text-[#93C5FD] hover:underline">
            J&apos;ai déjà un compte
          </Link>
        </div>

        {(utmSource || utmCampaign) && (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[11px] font-medium text-white/80">
            <span>Campagne : {utmCampaign || utmSource}</span>
          </div>
        )}

        {/* Aperçu interactif immédiat avant inscription */}
        <section className="rounded-[28px] bg-white/5 border border-white/10 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#60A5FA]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Aperçu en direct avant inscription</span>
            </div>
            <div className="flex gap-1.5">
              {PREVIEW_PROFILES.map((p, idx) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setPreviewIdx(idx)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                    previewIdx === idx
                      ? "bg-[#1B4BFF] text-white"
                      : "bg-white/10 text-white/70 hover:text-white"
                  }`}
                >
                  {p.name.split(",")[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 relative aspect-[4/5] rounded-[22px] overflow-hidden bg-black/40">
              <img
                src={activePreview.photo}
                alt={activePreview.name}
                className="w-full h-full object-cover blur-[1.5px] scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent p-3.5 flex flex-col justify-between">
                <span className="self-start inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 text-[#111111] text-[10px] font-bold">
                  <ShieldCheck className="w-3 h-3 text-[#0E9F6E]" />
                  Selfie vérifié
                </span>
                <div>
                  <div className="font-display text-lg font-extrabold">{activePreview.name}</div>
                  <div className="text-[11px] text-white/80">{activePreview.area}</div>
                </div>
              </div>
            </div>

            <div className="sm:col-span-7 space-y-3">
              <div className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3">
                <div>
                  <div className="text-[11px] text-white/70">Compatibilité mutuelle estimée</div>
                  <div className="text-xs font-bold text-white">{activePreview.goal}</div>
                </div>
                <span className="font-display text-2xl font-extrabold text-[#34D399] tabular-nums">
                  {activePreview.score}%
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activePreview.highlights.map((h) => (
                  <span
                    key={h}
                    className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-white/90"
                  >
                    {h}
                  </span>
                ))}
              </div>

              <p className="font-editorial italic text-sm text-white/85 leading-relaxed">
                {activePreview.prompt}
              </p>

              <div className="flex items-center gap-1.5 text-[11px] text-white/60">
                <Lock className="w-3 h-3 text-[#60A5FA]" />
                <span>Crée ton profil gratuit pour débloquer les photos nettes et swiper.</span>
              </div>
            </div>
          </div>
        </section>

        <div className="rounded-[32px] bg-white text-[#111111] p-6 md:p-8 space-y-5 shadow-2xl">
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#1B4BFF]">
              Bienvenue sur NO BLUFF
            </div>
            <h1 className="font-editorial text-3xl md:text-4xl font-medium leading-tight">
              Ici, pas besoin de jouer un rôle.
            </h1>
            <p className="text-sm text-[#2E3138] leading-relaxed">
              Tu as des critères ? Tu as des attentes ? Tu sais ce que tu recherches ? Parfait.
              C&apos;est précisément pour ça qu&apos;on est là.
            </p>
          </div>

          {/* 3 Concept Cards Switcher */}
          <div className="rounded-[24px] bg-[#F5F6F8] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4BFF]">
                {conceptScreens[step].kicker}
              </span>
              <span className="text-[11px] font-bold text-[#666B75] tabular-nums">
                {step + 1} / 3
              </span>
            </div>
            <div className="font-display text-lg font-extrabold">{conceptScreens[step].title}</div>
            <p className="text-xs text-[#2E3138] leading-relaxed">{conceptScreens[step].body}</p>
            <div className="flex gap-2 pt-1">
              {conceptScreens.map((sc, i) => (
                <button
                  key={sc.title}
                  type="button"
                  onClick={() => setStep(i)}
                  className={`flex-1 h-1.5 rounded-full cursor-pointer transition-colors ${
                    step === i ? "bg-[#1B4BFF]" : "bg-[#E3E6EC]"
                  }`}
                  aria-label={sc.title}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2 text-xs text-[#2E3138]">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#0E9F6E]" />
              <span>Inscription gratuite · Réservé aux adultes (18+)</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#0E9F6E]" />
              <span>Aucun champ physique ou financier obligatoire</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              href="/auth"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#1B4BFF] text-white py-4 px-6 text-sm font-bold hover:bg-[#103BE0] transition-colors"
            >
              <span>Je commence</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/#faq"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F5F6F8] text-[#111111] py-4 px-5 text-xs font-bold hover:bg-[#ECEEF2] transition-colors"
            >
              <Smartphone className="w-4 h-4 text-[#1B4BFF]" />
              <span>Installer l&apos;app PWA</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto w-full text-center text-[11px] text-white/50 pt-6">
        No Bluff · On arrête de faire semblant · Carte sur table
      </div>
    </div>
  );
}

export default function RejoindrePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#111111] text-white flex items-center justify-center text-sm">
          Chargement...
        </div>
      }
    >
      <RejoindreContent />
    </Suspense>
  );
}
