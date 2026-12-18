import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const db = getDb();
  ensureSeeded(db);

  const blocked = db
    .prepare(
      `SELECT b.id, b.blocked_id, b.reason, b.created_at, up.display_name
       FROM blocks b
       JOIN user_profiles up ON up.user_id = b.blocked_id
       WHERE b.blocker_id = ?
       ORDER BY b.created_at DESC`
    )
    .all(session.userId);

  const verifications = db
    .prepare("SELECT verification_type, status, provider_name, verified_at FROM verification_records WHERE user_id = ?")
    .all(session.userId);

  return NextResponse.json({ blocked, verifications });
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  ensureSeeded(db);
  const now = new Date().toISOString();

  if (body.action === "BLOCK" && body.targetUserId) {
    const targetId = String(body.targetUserId);
    if (targetId === session.userId) {
      return NextResponse.json({ error: "Action invalide." }, { status: 400 });
    }
    db.prepare(
      `INSERT OR IGNORE INTO blocks (id, blocker_id, blocked_id, reason, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(generateId("blk"), session.userId, targetId, body.reason ? String(body.reason) : null, now);

    db.prepare(
      `UPDATE matches SET status = 'UNMATCHED'
       WHERE (user_a_id = ? AND user_b_id = ?) OR (user_a_id = ? AND user_b_id = ?)`
    ).run(session.userId, targetId, targetId, session.userId);

    writeAuditLog(db, session.userId, "USER_BLOCKED", "USER", targetId);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "REPORT" && body.targetUserId && body.reason) {
    const targetId = String(body.targetUserId);
    const reason = String(body.reason);
    const highPriorityReasons = [
      "Menaces",
      "Sollicitations sexuelles non consenties",
      "Arnaque financière",
      "Comportement dangereux",
      "Usurpation d'identité",
    ];
    const priority = highPriorityReasons.includes(reason) ? "HIGH" : "NORMAL";

    const reportId = generateId("rep");
    db.prepare(
      `INSERT INTO reports (id, reporter_id, reported_user_id, target_type, target_id, reason, details, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?)`
    ).run(
      reportId,
      session.userId,
      targetId,
      String(body.targetType || "PROFILE"),
      body.targetId ? String(body.targetId) : null,
      reason,
      body.details ? String(body.details) : null,
      priority,
      now,
      now
    );

    writeAuditLog(db, session.userId, "USER_REPORTED", "REPORT", reportId, { reason, priority });
    return NextResponse.json({ ok: true, reportId }, { status: 201 });
  }

  if (body.action === "VERIFY" && body.verificationType) {
    const vType = String(body.verificationType);
    const allowed = ["EMAIL", "PHONE", "SELFIE", "PROFESSIONAL"];
    if (!allowed.includes(vType)) {
      return NextResponse.json({ error: "Type de vérification non supporté." }, { status: 400 });
    }
    const existing = db
      .prepare("SELECT id FROM verification_records WHERE user_id = ? AND verification_type = ?")
      .get(session.userId, vType) as { id: string } | undefined;
    if (existing) {
      db.prepare(
        "UPDATE verification_records SET status = 'VERIFIED', verified_at = ? WHERE id = ?"
      ).run(now, existing.id);
    } else {
      db.prepare(
        `INSERT INTO verification_records (id, user_id, verification_type, status, provider_name, verified_at, created_at)
         VALUES (?, ?, ?, 'VERIFIED', 'selfie-liveness-demo', ?, ?)`
      ).run(generateId("ver"), session.userId, vType, now, now);
    }
    if (vType === "PROFESSIONAL") {
      db.prepare("UPDATE professional_profiles SET verification_status = 'VERIFIED' WHERE user_id = ?").run(
        session.userId
      );
    }
    writeAuditLog(db, session.userId, "VERIFICATION_COMPLETED", "VERIFICATION", vType);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Action sécurité invalide." }, { status: 400 });
}
