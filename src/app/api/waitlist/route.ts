import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";

const WaitlistSchema = z.object({
  email: z.string().email(),
  city: z.string().max(80).optional(),
  ageRange: z.string().max(30).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = WaitlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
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
        message: "Tu es déjà inscrit sur la liste d'attente NO BLUFF.",
      });
    }

    db.prepare(
      "INSERT INTO waitlist_entries (id, email, city, age_range, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(
      generateId("wl"),
      parsed.data.email.toLowerCase(),
      parsed.data.city || null,
      parsed.data.ageRange || null,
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
