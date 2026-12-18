import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { buildPublicProfileCard, isBlockedBetween } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const db = getDb();
  ensureSeeded(db);

  const rows = db
    .prepare(
      `SELECT m.id as match_id, m.user_a_id, m.user_b_id, m.mutual_score, m.created_at,
              c.id as conversation_id, c.last_message_at
       FROM matches m
       JOIN conversations c ON c.match_id = m.id
       WHERE m.status = 'ACTIVE' AND (m.user_a_id = ? OR m.user_b_id = ?)
       ORDER BY COALESCE(c.last_message_at, m.created_at) DESC`
    )
    .all(session.userId, session.userId) as Array<{
    match_id: string;
    user_a_id: string;
    user_b_id: string;
    mutual_score: number;
    created_at: string;
    conversation_id: string;
    last_message_at: string | null;
  }>;

  const matches = rows
    .map((r) => {
      const otherId = r.user_a_id === session.userId ? r.user_b_id : r.user_a_id;
      if (isBlockedBetween(db, session.userId, otherId)) return null;
      const profile = buildPublicProfileCard(db, otherId, session.userId);
      if (!profile) return null;
      const lastMsg = db
        .prepare(
          "SELECT body, sender_id, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 1"
        )
        .get(r.conversation_id) as { body: string; sender_id: string; created_at: string } | undefined;

      return {
        matchId: r.match_id,
        conversationId: r.conversation_id,
        mutualScore: r.mutual_score,
        createdAt: r.created_at,
        lastMessage: lastMsg || null,
        partner: profile,
      };
    })
    .filter(Boolean);

  return NextResponse.json({ matches });
}

export async function DELETE(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const matchId = searchParams.get("matchId");
  if (!matchId) return NextResponse.json({ error: "matchId requis." }, { status: 400 });

  const db = getDb();
  ensureSeeded(db);

  db.prepare(
    "UPDATE matches SET status = 'UNMATCHED' WHERE id = ? AND (user_a_id = ? OR user_b_id = ?)"
  ).run(matchId, session.userId, session.userId);

  return NextResponse.json({ ok: true });
}
