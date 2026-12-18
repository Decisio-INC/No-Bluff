"use client";

import { readCookieConsent } from "@/components/CookieConsentBanner";

export type CroEventName =
  | "landing_cta_click"
  | "qr_modal_open"
  | "waitlist_submit"
  | "scenario_switch"
  | "faq_open";

export interface UtmContext {
  utmSource?: string;
  utmCampaign?: string;
}

/**
 * Lit les paramètres UTM depuis l'URL courante ou le sessionStorage (sans PII).
 */
export function readUtmContext(): UtmContext {
  if (typeof window === "undefined") return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const urlSource = params.get("utm_source");
    const urlCampaign = params.get("utm_campaign");

    if (urlSource || urlCampaign) {
      const payload = {
        utm_source: urlSource || undefined,
        utm_campaign: urlCampaign || undefined,
      };
      try {
        sessionStorage.setItem("nobluff_utm", JSON.stringify(payload));
      } catch {
        // Ignore private browsing storage restriction
      }
      return {
        utmSource: payload.utm_source,
        utmCampaign: payload.utm_campaign,
      };
    }

    const stored = sessionStorage.getItem("nobluff_utm");
    if (!stored) return {};
    const parsed = JSON.parse(stored) as { utm_source?: string; utm_campaign?: string };
    return {
      utmSource: parsed.utm_source,
      utmCampaign: parsed.utm_campaign,
    };
  } catch {
    return {};
  }
}

/**
 * Envoie un événement CRO uniquement si l'utilisateur a explicitement accepté
 * la mesure d'audience dans le bandeau CMP (conformité RGPD stricte).
 */
export function trackConversionEvent(event: CroEventName, path?: string): void {
  if (typeof window === "undefined") return;
  const consent = readCookieConsent();
  if (!consent?.analytics) return;

  const utm = readUtmContext();
  const payload = JSON.stringify({
    event,
    path: path || window.location.pathname || "/",
    utmSource: utm.utmSource,
    utmCampaign: utm.utmCampaign,
  });

  try {
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Best-effort non-blocking telemetry
  }
}
