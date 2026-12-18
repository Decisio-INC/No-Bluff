import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";
import { checkRateLimit } from "@/lib/security/rate-limit";

const WaitlistSchema = z.object({
  email: z.string().email(),
  city: z.string().max(80).optional(),
  ageRange: z.string().max(30).optional(),
  utmSource: z.string().max(64).optional(),
  utmCampaign: z.string().max(64).optional(),
  website: z.string().optional(), // Honeypot anti-bot
});

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit(`waitlist:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives. Réessaie dans une minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = WaitlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
    }

    // Honeypot : si un bot remplit le champ caché `website`, succès factice sans écrire en base
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        message: "Inscription confirmée sur la liste d'attente prioritaire.",
      });
    }

    const db = getDb();
    ensureSeeded(db);

    const existing = db
      .prepare("SELECT id FROM waitlist_entries WHERE lower(email) = lower(?)")
      .get(parsed.data.email);
    if (existing) {
      return NextResponse.json({
        ok: true,
        alreadyRegistered: true,
        message: "Tu es déjà inscrit sur la liste d'attente No Bluff.",
      });
    }

    db.prepare(
      "INSERT INTO waitlist_entries (id, email, city, age_range, utm_source, utm_campaign, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(
      generateId("wl"),
      parsed.data.email.toLowerCase(),
      parsed.data.city || null,
      parsed.data.ageRange || null,
      parsed.data.utmSource || null,
      parsed.data.utmCampaign || null,
      new Date().toISOString()
    );

    return NextResponse.json({
      ok: true,
      message: "Inscription confirmée sur la liste d'attente prioritaire.",
    });
  } catch {
    return NextResponse.json({ error: "Erreur lors de l'inscription." }, { status: 500 });
  }
}
