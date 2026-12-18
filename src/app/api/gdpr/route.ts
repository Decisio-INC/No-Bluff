import { NextResponse } from "next/server";
import { getCurrentSession, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { deleteUserAccountCascade, exportUserGdprData } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const db = getDb();
  ensureSeeded(db);

  const payload = exportUserGdprData(db, session.userId);
  return NextResponse.json(payload);
}

export async function PUT(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  ensureSeeded(db);
  const now = new Date().toISOString();

  if (Array.isArray(body.consents)) {
    for (const item of body.consents) {
      db.prepare(
        `INSERT INTO user_consents (id, user_id, consent_type, granted, policy_version, updated_at)
         VALUES (?, ?, ?, ?, '2026-12', ?)
         ON CONFLICT(user_id, consent_type) DO UPDATE SET granted = excluded.granted, updated_at = excluded.updated_at`
      ).run(generateId("cns"), session.userId, String(item.consentType), item.granted ? 1 : 0, now);
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const db = getDb();
  ensureSeeded(db);
  deleteUserAccountCascade(db, session.userId);

  const res = NextResponse.json({ ok: true, deleted: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
