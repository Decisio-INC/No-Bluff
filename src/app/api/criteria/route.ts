import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { recomputeCompletenessScore } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const db = getDb();
  ensureSeeded(db);

  const search = db
    .prepare("SELECT * FROM search_preferences WHERE user_id = ?")
    .get(session.userId);
  const rules = db
    .prepare("SELECT * FROM preference_rules WHERE user_id = ?")
    .all(session.userId);

  return NextResponse.json({ search, rules });
}

export async function PUT(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  ensureSeeded(db);
  const now = new Date().toISOString();
  const uid = session.userId;

  if (body.search) {
    const s = body.search;
    db.prepare(
      `UPDATE search_preferences SET
        seeking_genders = ?, min_age = ?, max_age = ?, max_distance_km = ?,
        min_height_cm = ?, max_height_cm = ?, desired_goals = ?, desired_exclusivity = ?,
        desired_wants_children = ?, min_income_bracket = ?, ignore_income = ?,
        desired_tobacco = ?, desired_sport = ?, desired_body_types = ?, updated_at = ?
       WHERE user_id = ?`
    ).run(
      JSON.stringify(Array.isArray(s.seeking_genders) ? s.seeking_genders : []),
      Math.max(18, Number(s.min_age || 18)),
      Math.min(99, Number(s.max_age || 60)),
      Math.max(5, Number(s.max_distance_km || 50)),
      s.min_height_cm ? Number(s.min_height_cm) : null,
      s.max_height_cm ? Number(s.max_height_cm) : null,
      JSON.stringify(Array.isArray(s.desired_goals) ? s.desired_goals : []),
      s.desired_exclusivity || "Peu importe",
      s.desired_wants_children || "Peu importe",
      s.min_income_bracket || null,
      s.ignore_income ? 1 : 0,
      s.desired_tobacco || "Peu importe",
      s.desired_sport || "Peu importe",
      JSON.stringify(Array.isArray(s.desired_body_types) ? s.desired_body_types : []),
      now,
      uid
    );
  }

  if (Array.isArray(body.rules)) {
    db.prepare("DELETE FROM preference_rules WHERE user_id = ?").run(uid);
    const ins = db.prepare(
      `INSERT INTO preference_rules (id, user_id, dimension, criterion_key, expected_value, importance, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const r of body.rules) {
      if (r.criterion_key && r.importance) {
        ins.run(
          generateId("rule"),
          uid,
          String(r.dimension || "general"),
          String(r.criterion_key),
          String(r.expected_value || ""),
          String(r.importance),
          now
        );
      }
    }
  }

  const completenessScore = recomputeCompletenessScore(db, uid);
  return NextResponse.json({ ok: true, completenessScore });
}
