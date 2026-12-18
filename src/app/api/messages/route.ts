import { NextResponse } from "next/server";
import { generateIcebreakers, moderateUserText } from "@/lib/ai/router";
import { getCurrentSession } from "@/lib/auth/session";
import { buildPublicProfileCard, isBlockedBetween } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";

function getAuthorizedConversation(db: ReturnType<typeof getDb>, conversationId: string, userId: string) {
  const row = db
    .prepare(
      `SELECT c.id, m.id as match_id, m.user_a_id, m.user_b_id, m.status
       FROM conversations c
       JOIN matches m ON m.id = c.match_id
       WHERE c.id = ?`
    )
    .get(conversationId) as
    | { id: string; match_id: string; user_a_id: string; user_b_id: string; status: string }
    | undefined;

  if (!row || row.status !== "ACTIVE") return null;
  if (row.user_a_id !== userId && row.user_b_id !== userId) return null;
  const partnerId = row.user_a_id === userId ? row.user_b_id : row.user_a_id;
  if (isBlockedBetween(db, userId, partnerId)) return null;
  return { ...row, partnerId };
}

export async function GET(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");
  if (!conversationId) {
    return NextResponse.json({ error: "conversationId requis." }, { status: 400 });
  }

  const db = getDb();
  ensureSeeded(db);

  const auth = getAuthorizedConversation(db, conversationId, session.userId);
  if (!auth) {
    return NextResponse.json({ error: "Conversation inaccessible." }, { status: 403 });
  }

  const messages = db
    .prepare(
      `SELECT * FROM messages WHERE conversation_id = ?
       AND NOT (sender_id = ? AND deleted_for_sender = 1)
       AND NOT (sender_id != ? AND deleted_for_receiver = 1)
       ORDER BY created_at ASC`
    )
    .all(conversationId, session.userId, session.userId);

  // Marquer comme lus si l'option est activée
  const privacy = db
    .prepare("SELECT read_receipts_enabled FROM privacy_settings WHERE user_id = ?")
    .get(session.userId) as { read_receipts_enabled: number } | undefined;
  if (privacy?.read_receipts_enabled !== 0) {
    db.prepare(
      "UPDATE messages SET read_at = ? WHERE conversation_id = ? AND sender_id != ? AND read_at IS NULL"
    ).run(new Date().toISOString(), conversationId, session.userId);
  }

  const partner = buildPublicProfileCard(db, auth.partnerId, session.userId);
  const icebreakers = partner
    ? await generateIcebreakers({
        recipientName: partner.displayName,
        sharedGoal: partner.relationshipGoal,
        visiblePromptQuestion: partner.prompts[0]?.question,
        visiblePromptAnswer: partner.prompts[0]?.answerText,
      })
    : { suggestions: [], providerUsed: "none" };

  return NextResponse.json({
    conversationId,
    partner,
    messages,
    icebreakers,
  });
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const conversationId = String(body.conversationId || "");
  const text = String(body.body || "").trim();
  if (!conversationId || !text) {
    return NextResponse.json({ error: "Message vide ou conversation manquante." }, { status: 400 });
  }

  const db = getDb();
  ensureSeeded(db);

  const auth = getAuthorizedConversation(db, conversationId, session.userId);
  if (!auth) {
    return NextResponse.json({ error: "Conversation inaccessible." }, { status: 403 });
  }

  const partnerPrivacy = db
    .prepare("SELECT blocked_keywords FROM privacy_settings WHERE user_id = ?")
    .get(auth.partnerId) as { blocked_keywords: string } | undefined;
  let kw: string[] = [];
  try {
    kw = partnerPrivacy?.blocked_keywords ? JSON.parse(partnerPrivacy.blocked_keywords) : [];
  } catch {
    kw = [];
  }

  const mod = await moderateUserText(text, kw);
  if (!mod.allowed) {
    return NextResponse.json(
      { error: mod.reason || "Message refusé par les règles de sécurité." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const msgId = generateId("msg");

  db.prepare(
    `INSERT INTO messages (id, conversation_id, sender_id, body, message_type, reply_to_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    msgId,
    conversationId,
    session.userId,
    text,
    String(body.messageType || "TEXT"),
    body.replyToId ? String(body.replyToId) : null,
    now
  );

  db.prepare("UPDATE conversations SET last_message_at = ? WHERE id = ?").run(now, conversationId);

  db.prepare(
    `INSERT INTO notifications (id, user_id, type, title, body, link_url, created_at)
     VALUES (?, ?, 'MESSAGE', 'Nouveau message', 'Vous avez reçu un nouveau message.', '/app/messages', ?)`
  ).run(generateId("ntf"), auth.partnerId, now);

  const created = db.prepare("SELECT * FROM messages WHERE id = ?").get(msgId);
  return NextResponse.json({ ok: true, message: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const messageId = String(body.messageId || "");
  const db = getDb();
  ensureSeeded(db);

  const msg = db.prepare("SELECT * FROM messages WHERE id = ?").get(messageId) as
    | { id: string; conversation_id: string; sender_id: string }
    | undefined;
  if (!msg) return NextResponse.json({ error: "Message introuvable." }, { status: 404 });

  const auth = getAuthorizedConversation(db, msg.conversation_id, session.userId);
  if (!auth) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });

  if (body.reaction !== undefined) {
    db.prepare("UPDATE messages SET reaction = ? WHERE id = ?").run(
      body.reaction ? String(body.reaction) : null,
      messageId
    );
  }
  if (body.deleteLocal) {
    if (msg.sender_id === session.userId) {
      db.prepare("UPDATE messages SET deleted_for_sender = 1 WHERE id = ?").run(messageId);
    } else {
      db.prepare("UPDATE messages SET deleted_for_receiver = 1 WHERE id = ?").run(messageId);
    }
  }

  return NextResponse.json({ ok: true });
}
