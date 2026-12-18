"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { NoBluffLogo } from "@/components/NoBluffLogo";
import { ArrowRight, Check, Smartphone } from "lucide-react";

function RejoindreContent() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState(0);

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
      kicker: "Écran 1 · Ce que tu es",
      title: "CE QUE TU ES.",
      body: "Présente-toi comme tu es. Ton physique, ton mode de vie, tes projets, ta personnalité. À toi de choisir ce que tu souhaites partager.",
    },
    {
      kicker: "Écran 2 · Ce que tu veux",
      title: "CE QUE TU VEUX.",
      body: "Taille, silhouette, mode de vie, situation professionnelle, intentions, valeurs... Définis tes préférences sans tourner autour du pot.",
    },
    {
      kicker: "Écran 3 · Réciprocité",
      title: "CE QUI VOUS CORRESPOND.",
      body: "Tes attentes comptent. Les siennes aussi. Découvre des profils compatibles dans les deux sens.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#111111] text-white px-4 py-10 flex flex-col justify-between">
      <div className="max-w-xl mx-auto w-full space-y-8">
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

        <div className="rounded-[32px] bg-white text-[#111111] p-7 md:p-9 space-y-6 shadow-2xl">
          <div className="space-y-3">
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
          <div className="rounded-[24px] bg-[#F5F6F8] p-5 space-y-3">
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

          <div className="space-y-2.5 text-xs text-[#2E3138]">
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
              <span>App iOS / Android</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto w-full text-center text-[11px] text-white/50 pt-8">
        NO BLUFF · ON ARRÊTE DE FAIRE SEMBLANT · CARTE SUR TABLE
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
