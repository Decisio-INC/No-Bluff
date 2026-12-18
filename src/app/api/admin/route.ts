import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { getMatchingWeights, writeAuditLog } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.adminRole === "NONE") {
    return NextResponse.json({ error: "Accès administrateur requis." }, { status: 403 });
  }

  const db = getDb();
  ensureSeeded(db);

  const totalUsers = (
    db.prepare("SELECT COUNT(*) as c FROM users WHERE id != 'usr_admin'").get() as { c: number }
  ).c;
  const completedProfiles = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM user_profiles WHERE completeness_score >= 70 AND user_id != 'usr_admin'"
      )
      .get() as { c: number }
  ).c;
  const totalLikes = (db.prepare("SELECT COUNT(*) as c FROM likes WHERE status != 'PASSED'").get() as { c: number }).c;
  const totalMatches = (db.prepare("SELECT COUNT(*) as c FROM matches WHERE status = 'ACTIVE'").get() as { c: number }).c;
  const totalMessages = (db.prepare("SELECT COUNT(*) as c FROM messages").get() as { c: number }).c;
  const paidSubs = (
    db
      .prepare("SELECT COUNT(*) as c FROM subscriptions WHERE plan IN ('PREMIUM', 'GOLD') AND user_id != 'usr_admin'")
      .get() as { c: number }
  ).c;
  const openReports = (
    db.prepare("SELECT COUNT(*) as c FROM reports WHERE status = 'OPEN'").get() as { c: number }
  ).c;
  const revenueRow = db
    .prepare("SELECT COALESCE(SUM(amount_cents), 0) as total FROM payments WHERE status = 'SUCCEEDED'")
    .get() as { total: number };

  const users = db
    .prepare(
      `SELECT u.id, u.email, u.status, u.age_verified, u.created_at,
              up.display_name, up.city, up.completeness_score,
              COALESCE(s.plan, 'FREE') as plan
       FROM users u
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN subscriptions s ON s.user_id = u.id
       WHERE u.id != 'usr_admin'
       ORDER BY u.created_at DESC`
    )
    .all();

  const reports = db
    .prepare(
      `SELECT r.*, rep.display_name as reporter_name, tgt.display_name as reported_name
       FROM reports r
       LEFT JOIN user_profiles rep ON rep.user_id = r.reporter_id
       LEFT JOIN user_profiles tgt ON tgt.user_id = r.reported_user_id
       ORDER BY CASE r.priority WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'NORMAL' THEN 3 ELSE 4 END, r.created_at DESC`
    )
    .all();

  const auditLogs = db
    .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 40")
    .all();

  const matchingWeights = getMatchingWeights(db);

  writeAuditLog(db, session.userId, "ADMIN_DASHBOARD_VIEWED", "SYSTEM", null);

  return NextResponse.json({
    kpis: {
      totalUsers,
      activationRate: totalUsers > 0 ? Math.round((completedProfiles / totalUsers) * 100) : 0,
      totalLikes,
      totalMatches,
      totalMessages,
      paidSubs,
      openReports,
      revenueCents: revenueRow.total,
    },
    users,
    reports,
    auditLogs,
    matchingWeights,
  });
}

export async function PATCH(req: Request) {
  const session = await getCurrentSession();
  if (!session || session.adminRole === "NONE") {
    return NextResponse.json({ error: "Accès administrateur requis." }, { status: 403 });
  }

  const body = await req.json();
  const db = getDb();
  ensureSeeded(db);
  const now = new Date().toISOString();

  if (body.action === "RESOLVE_REPORT" && body.reportId) {
    db.prepare(
      "UPDATE reports SET status = ?, resolution_note = ?, reviewed_by = ?, updated_at = ? WHERE id = ?"
    ).run(
      String(body.status || "RESOLVED"),
      body.note ? String(body.note) : null,
      session.userId,
      now,
      String(body.reportId)
    );
    writeAuditLog(db, session.userId, "REPORT_MODERATED", "REPORT", String(body.reportId), {
      status: body.status,
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "SET_USER_STATUS" && body.userId && body.status) {
    const allowed = ["ACTIVE", "SUSPENDED", "BANNED"];
    if (!allowed.includes(String(body.status))) {
      return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
    }
    db.prepare("UPDATE users SET status = ?, updated_at = ? WHERE id = ?").run(
      String(body.status),
      now,
      String(body.userId)
    );
    writeAuditLog(db, session.userId, "USER_STATUS_CHANGED", "USER", String(body.userId), {
      status: body.status,
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "UPDATE_WEIGHTS" && body.weights) {
    db.prepare(
      `INSERT INTO matching_configs (id, weights_json, updated_by, updated_at)
       VALUES ('default', ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET weights_json = excluded.weights_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
    ).run(JSON.stringify(body.weights), session.userId, now);
    writeAuditLog(db, session.userId, "MATCHING_WEIGHTS_UPDATED", "CONFIG", "default", body.weights);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Action admin inconnue." }, { status: 400 });
}
