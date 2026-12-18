"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export interface CookiePreferences {
  necessary: true;
  analytics: boolean;
  updatedAt: string;
}

const STORAGE_KEY = "nobluff_cookie_consent_v1";

export function readCookieConsent(): CookiePreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CookiePreferences) : null;
  } catch {
    return null;
  }
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analyticsOptIn, setAnalyticsOptIn] = useState(false);

  useEffect(() => {
    const existing = readCookieConsent();
    if (!existing) {
      setVisible(true);
    }

    const reopen = () => {
      const current = readCookieConsent();
      setAnalyticsOptIn(Boolean(current?.analytics));
      setCustomizing(true);
      setVisible(true);
    };
    window.addEventListener("nobluff-open-cmp", reopen);
    return () => window.removeEventListener("nobluff-open-cmp", reopen);
  }, []);

  function saveChoice(analytics: boolean) {
    const prefs: CookiePreferences = {
      necessary: true,
      analytics,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      window.dispatchEvent(new CustomEvent("nobluff-consent-changed", { detail: prefs }));
    } catch {
      // Ignore storage failures
    }
    setVisible(false);
    setCustomizing(false);
  }

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Gestion des cookies et de la confidentialité"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 rounded-[24px] bg-[#111111] text-white border border-white/15 p-5 shadow-2xl space-y-3.5"
    >
      <div className="space-y-1">
        <div className="text-xs font-bold text-[#60A5FA]">
          Confidentialité & Cookies (RGPD)
        </div>
        <p className="text-xs text-white/80 leading-relaxed">
          Nous utilisons un cookie de session strictement nécessaire. Aucune mesure d&apos;audience
          n&apos;est activée sans votre accord explicite.{" "}
          <Link href="/confidentialite" className="underline text-white">
            En savoir plus
          </Link>
          .
        </p>
      </div>

      {customizing && (
        <div className="rounded-2xl bg-white/5 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Cookies essentiels (session)</span>
            <span className="text-[#34D399] font-semibold">Toujours actifs</span>
          </div>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Mesure d&apos;audience anonymisée (sans PII)</span>
            <input
              type="checkbox"
              checked={analyticsOptIn}
              onChange={(e) => setAnalyticsOptIn(e.target.checked)}
              className="accent-[#1B4BFF]"
            />
          </label>
        </div>
      )}

      {/* Boutons strictement équilibrés (zéro dark pattern) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => saveChoice(false)}
          className="flex-1 py-2.5 px-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
        >
          Tout refuser
        </button>
        {!customizing ? (
          <button
            type="button"
            onClick={() => setCustomizing(true)}
            className="py-2.5 px-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
          >
            Personnaliser
          </button>
        ) : (
          <button
            type="button"
            onClick={() => saveChoice(analyticsOptIn)}
            className="py-2.5 px-3 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-semibold cursor-pointer"
          >
            Enregistrer
          </button>
        )}
        <button
          type="button"
          onClick={() => saveChoice(true)}
          className="flex-1 py-2.5 px-3 rounded-full bg-[#1B4BFF] hover:bg-[#103BE0] text-white text-xs font-semibold cursor-pointer"
        >
          Tout accepter
        </button>
      </div>
    </aside>
  );
}
