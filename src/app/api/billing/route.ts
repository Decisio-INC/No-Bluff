import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";

const PLAN_CONFIG = {
  FREE: { priceCents: 0, dailyLikesLimit: 10, superLikesGrant: 0, boostsGrant: 0 },
  PREMIUM: { priceCents: 1490, dailyLikesLimit: 50, superLikesGrant: 3, boostsGrant: 1 },
  GOLD: { priceCents: 2990, dailyLikesLimit: 150, superLikesGrant: 8, boostsGrant: 3 },
} as const;

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const db = getDb();
  ensureSeeded(db);

  const subscription = db
    .prepare("SELECT * FROM subscriptions WHERE user_id = ?")
    .get(session.userId);
  const payments = db
    .prepare("SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC")
    .all(session.userId);

  return NextResponse.json({ subscription, payments });
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  ensureSeeded(db);
  const now = new Date().toISOString();

  if (body.action === "CHANGE_PLAN" && body.plan in PLAN_CONFIG) {
    const planKey = body.plan as keyof typeof PLAN_CONFIG;
    const cfg = PLAN_CONFIG[planKey];
    const nextPeriod = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString();

    db.prepare(
      `UPDATE subscriptions SET
        plan = ?, status = 'ACTIVE', current_period_end = ?,
        daily_likes_limit = ?,
        super_likes_balance = MAX(super_likes_balance, ?),
        boosts_balance = boosts_balance + ?,
        updated_at = ?
       WHERE user_id = ?`
    ).run(
      planKey,
      nextPeriod,
      cfg.dailyLikesLimit,
      cfg.superLikesGrant,
      cfg.boostsGrant,
      now,
      session.userId
    );

    if (cfg.priceCents > 0) {
      db.prepare(
        `INSERT INTO payments (id, user_id, amount_cents, currency, kind, status, invoice_number, created_at)
         VALUES (?, ?, ?, 'EUR', 'SUBSCRIPTION', 'SUCCEEDED', ?, ?)`
      ).run(
        generateId("pay"),
        session.userId,
        cfg.priceCents,
        `NB-${Date.now().toString().slice(-6)}`,
        now
      );
    }

    writeAuditLog(db, session.userId, "SUBSCRIPTION_UPDATED", "SUBSCRIPTION", planKey);
    return NextResponse.json({ ok: true, plan: planKey });
  }

  if (body.action === "BUY_PACK") {
    const pack = String(body.pack || "");
    if (pack === "COUP_DE_COEUR_5") {
      db.prepare(
        "UPDATE subscriptions SET super_likes_balance = super_likes_balance + 5, updated_at = ? WHERE user_id = ?"
      ).run(now, session.userId);
      db.prepare(
        `INSERT INTO payments (id, user_id, amount_cents, currency, kind, status, invoice_number, created_at)
         VALUES (?, ?, 990, 'EUR', 'COUP_DE_COEUR_PACK', 'SUCCEEDED', ?, ?)`
      ).run(generateId("pay"), session.userId, `NB-${Date.now().toString().slice(-6)}`, now);
      return NextResponse.json({ ok: true });
    }
    if (pack === "BOOST_3") {
      db.prepare(
        "UPDATE subscriptions SET boosts_balance = boosts_balance + 3, updated_at = ? WHERE user_id = ?"
      ).run(now, session.userId);
      db.prepare(
        `INSERT INTO payments (id, user_id, amount_cents, currency, kind, status, invoice_number, created_at)
         VALUES (?, ?, 1290, 'EUR', 'BOOST_PACK', 'SUCCEEDED', ?, ?)`
      ).run(generateId("pay"), session.userId, `NB-${Date.now().toString().slice(-6)}`, now);
      return NextResponse.json({ ok: true });
    }
  }

  if (body.action === "ACTIVATE_BOOST") {
    const sub = db
      .prepare("SELECT boosts_balance FROM subscriptions WHERE user_id = ?")
      .get(session.userId) as { boosts_balance: number } | undefined;
    if (!sub || sub.boosts_balance < 1) {
      return NextResponse.json({ error: "Aucun boost disponible." }, { status: 402 });
    }
    const endsAt = new Date(Date.now() + 1000 * 60 * 45).toISOString();
    db.prepare(
      "UPDATE subscriptions SET boosts_balance = boosts_balance - 1, updated_at = ? WHERE user_id = ?"
    ).run(now, session.userId);
    db.prepare(
      "INSERT INTO boosts (id, user_id, starts_at, ends_at, is_active) VALUES (?, ?, ?, ?, 1)"
    ).run(generateId("bst"), session.userId, now, endsAt);
    return NextResponse.json({ ok: true, endsAt });
  }

  return NextResponse.json({ error: "Opération de facturation invalide." }, { status: 400 });
}
