import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/schema";
import { generateId } from "@/lib/security/crypto";
import { checkRateLimit } from "@/lib/security/rate-limit";

const AnalyticsEventSchema = z.object({
  event: z.enum([
    "landing_cta_click",
    "qr_modal_open",
    "waitlist_submit",
    "scenario_switch",
    "faq_open",
  ]),
  path: z.string().max(120).default("/"),
  utmSource: z.string().max(64).optional(),
  utmCampaign: z.string().max(64).optional(),
});

/**
 * Enregistre un événement CRO strictement anonymisé (aucune donnée personnelle),
 * uniquement envoyé par le client après consentement explicite dans le bandeau CMP.
 */
export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit(`analytics:${ip}`, 60, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const body = await req.json();
    const parsed = AnalyticsEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Événement invalide." }, { status: 400 });
    }

    const db = getDb();
    db.prepare(
      `INSERT INTO analytics_events (id, event_name, path, utm_source, utm_campaign, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      generateId("evt"),
      parsed.data.event,
      parsed.data.path,
      parsed.data.utmSource || null,
      parsed.data.utmCampaign || null,
      new Date().toISOString()
    );

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
