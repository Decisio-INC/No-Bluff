import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { getDiscoverProfiles } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";

export async function GET(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const minScore = searchParams.get("minScore") ? Number(searchParams.get("minScore")) : undefined;
  const maxDistanceKm = searchParams.get("maxDistanceKm")
    ? Number(searchParams.get("maxDistanceKm"))
    : undefined;
  const goalFilter = searchParams.get("goal") || undefined;

  const db = getDb();
  ensureSeeded(db);

  const sub = db
    .prepare("SELECT plan FROM subscriptions WHERE user_id = ?")
    .get(session.userId) as { plan: string } | undefined;
  const isPaid = sub?.plan === "PREMIUM" || sub?.plan === "GOLD";

  // Filtre avancé minScore réservé aux formules payantes côté serveur
  const profiles = getDiscoverProfiles(db, session.userId, {
    minScore: isPaid ? minScore : undefined,
    maxDistanceKm,
    goalFilter: isPaid ? goalFilter : undefined,
  });

  // Compatibilités remarquables (Standouts)
  const standouts = [...profiles]
    .filter((p) => (p.compatibility?.mutualScore ?? 0) >= 75 && p.completenessScore >= 70)
    .slice(0, 4);

  // Dernier passage annulable
  const lastPass = db
    .prepare(
      "SELECT id, receiver_id FROM likes WHERE sender_id = ? AND status = 'PASSED' ORDER BY created_at DESC LIMIT 1"
    )
    .get(session.userId) as { id: string; receiver_id: string } | undefined;

  return NextResponse.json({
    profiles,
    standouts,
    canUndoPass: Boolean(lastPass),
    isPaidPlan: isPaid,
  });
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  ensureSeeded(db);
  const now = new Date().toISOString();

  if (body.action === "PASS" && body.targetUserId) {
    db.prepare(
      `INSERT INTO likes (id, sender_id, receiver_id, target_type, is_super_like, status, created_at)
       VALUES (?, ?, ?, 'PROFILE', 0, 'PASSED', ?)
       ON CONFLICT(sender_id, receiver_id) DO UPDATE SET status = 'PASSED', created_at = ?`
    ).run(generateId("lik"), session.userId, String(body.targetUserId), now, now);

    db.prepare(
      `INSERT INTO recommendation_events (id, user_id, candidate_id, event_type, created_at)
       VALUES (?, ?, ?, 'PASS', ?)`
    ).run(generateId("rev"), session.userId, String(body.targetUserId), now);

    return NextResponse.json({ ok: true });
  }

  if (body.action === "UNDO") {
    const lastPass = db
      .prepare(
        "SELECT id, receiver_id FROM likes WHERE sender_id = ? AND status = 'PASSED' ORDER BY created_at DESC LIMIT 1"
      )
      .get(session.userId) as { id: string; receiver_id: string } | undefined;

    if (!lastPass) {
      return NextResponse.json({ error: "Aucun passage récent à annuler." }, { status: 404 });
    }

    db.prepare("DELETE FROM likes WHERE id = ?").run(lastPass.id);
    db.prepare(
      `INSERT INTO recommendation_events (id, user_id, candidate_id, event_type, created_at)
       VALUES (?, ?, ?, 'UNDO', ?)`
    ).run(generateId("rev"), session.userId, lastPass.receiver_id, now);

    return NextResponse.json({ ok: true, restoredUserId: lastPass.receiver_id });
  }

  return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
}
