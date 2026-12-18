import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const db = getDb();
  ensureSeeded(db);

  const notifications = db
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40")
    .all(session.userId);

  return NextResponse.json({ notifications });
}

export async function PATCH(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const db = getDb();
  ensureSeeded(db);

  if (body.notificationId) {
    db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?").run(
      String(body.notificationId),
      session.userId
    );
  } else {
    db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(session.userId);
  }

  return NextResponse.json({ ok: true });
}
