import { NextResponse } from "next/server";
import { moderateUserText } from "@/lib/ai/router";
import { getCurrentSession } from "@/lib/auth/session";
import {
  buildPublicProfileCard,
  isBlockedBetween,
  isMatchedBetween,
} from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId } from "@/lib/security/crypto";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const db = getDb();
  ensureSeeded(db);

  const receivedRows = db
    .prepare(
      `SELECT l.id, l.sender_id, l.target_type, l.target_ref_id, l.is_super_like, l.status, l.created_at,
              c.content as comment_content
       FROM likes l
       LEFT JOIN comments c ON c.like_id = l.id
       WHERE l.receiver_id = ? AND l.status = 'PENDING'
       ORDER BY l.is_super_like DESC, l.created_at DESC`
    )
    .all(session.userId) as Array<{
    id: string;
    sender_id: string;
    target_type: string;
    target_ref_id: string | null;
    is_super_like: number;
    status: string;
    created_at: string;
    comment_content: string | null;
  }>;

  const received = receivedRows
    .filter((r) => !isBlockedBetween(db, session.userId, r.sender_id))
    .map((r) => ({
      likeId: r.id,
      targetType: r.target_type,
      targetRefId: r.target_ref_id,
      isSuperLike: Boolean(r.is_super_like),
      comment: r.comment_content,
      createdAt: r.created_at,
      sender: buildPublicProfileCard(db, r.sender_id, session.userId),
    }))
    .filter((r) => r.sender !== null);

  const sentRows = db
    .prepare(
      `SELECT l.id, l.receiver_id, l.target_type, l.is_super_like, l.status, l.created_at,
              c.content as comment_content
       FROM likes l
       LEFT JOIN comments c ON c.like_id = l.id
       WHERE l.sender_id = ? AND l.status IN ('PENDING', 'ACCEPTED')
       ORDER BY l.created_at DESC`
    )
    .all(session.userId) as Array<{
    id: string;
    receiver_id: string;
    target_type: string;
    is_super_like: number;
    status: string;
    created_at: string;
    comment_content: string | null;
  }>;

  const sent = sentRows.map((r) => ({
    likeId: r.id,
    status: r.status,
    isSuperLike: Boolean(r.is_super_like),
    comment: r.comment_content,
    createdAt: r.created_at,
    receiver: buildPublicProfileCard(db, r.receiver_id, session.userId),
  }));

  return NextResponse.json({ received, sent });
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const receiverId = String(body.receiverId || "");
  if (!receiverId || receiverId === session.userId) {
    return NextResponse.json({ error: "Destinataire invalide." }, { status: 400 });
  }

  const db = getDb();
  ensureSeeded(db);

  if (isBlockedBetween(db, session.userId, receiverId)) {
    return NextResponse.json({ error: "Action impossible." }, { status: 403 });
  }

  // Vérification des quotas côté serveur
  const sub = db
    .prepare("SELECT id, daily_likes_limit, super_likes_balance FROM subscriptions WHERE user_id = ?")
    .get(session.userId) as
    | { id: string; daily_likes_limit: number; super_likes_balance: number }
    | undefined;

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const sentToday = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM likes WHERE sender_id = ? AND status != 'PASSED' AND created_at LIKE ?"
      )
      .get(session.userId, `${todayPrefix}%`) as { c: number }
  ).c;

  if (sub && sentToday >= sub.daily_likes_limit) {
    return NextResponse.json(
      { error: "Quota quotidien de likes atteint pour votre formule actuelle." },
      { status: 429 }
    );
  }

  const isSuperLike = Boolean(body.isSuperLike);
  if (isSuperLike && (!sub || sub.super_likes_balance < 1)) {
    return NextResponse.json(
      { error: "Vous n'avez plus de Coups de cœur disponibles." },
      { status: 402 }
    );
  }

  // Modération du commentaire ciblé
  const commentText = body.comment ? String(body.comment).trim() : "";
  if (commentText) {
    const recPrivacy = db
      .prepare("SELECT blocked_keywords FROM privacy_settings WHERE user_id = ?")
      .get(receiverId) as { blocked_keywords: string } | undefined;
    let kw: string[] = [];
    try {
      kw = recPrivacy?.blocked_keywords ? JSON.parse(recPrivacy.blocked_keywords) : [];
    } catch {
      kw = [];
    }
    const mod = await moderateUserText(commentText, kw);
    if (!mod.allowed) {
      return NextResponse.json(
        { error: mod.reason || "Commentaire bloqué par la modération." },
        { status: 400 }
      );
    }
  }

  const now = new Date().toISOString();
  const likeId = generateId("lik");

  db.prepare(
    `INSERT INTO likes (id, sender_id, receiver_id, target_type, target_ref_id, is_super_like, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)
     ON CONFLICT(sender_id, receiver_id) DO UPDATE SET
       target_type = excluded.target_type,
       target_ref_id = excluded.target_ref_id,
       is_super_like = excluded.is_super_like,
       status = 'PENDING',
       created_at = excluded.created_at`
  ).run(
    likeId,
    session.userId,
    receiverId,
    String(body.targetType || "PROFILE"),
    body.targetRefId ? String(body.targetRefId) : null,
    isSuperLike ? 1 : 0,
    now
  );

  const actualLike = db
    .prepare("SELECT id FROM likes WHERE sender_id = ? AND receiver_id = ?")
    .get(session.userId, receiverId) as { id: string };

  if (commentText) {
    db.prepare(
      `INSERT INTO comments (id, like_id, author_id, content, moderation_flag, created_at)
       VALUES (?, ?, ?, ?, 'CLEAN', ?)`
    ).run(generateId("cmt"), actualLike.id, session.userId, commentText, now);
  }

  if (isSuperLike && sub) {
    db.prepare(
      "UPDATE subscriptions SET super_likes_balance = super_likes_balance - 1, updated_at = ? WHERE id = ?"
    ).run(now, sub.id);
  }

  // Vérifier si l'autre personne avait déjà envoyé un like -> Match réciproque immédiat
  const reverseLike = db
    .prepare("SELECT id FROM likes WHERE sender_id = ? AND receiver_id = ? AND status = 'PENDING'")
    .get(receiverId, session.userId) as { id: string } | undefined;

  if (reverseLike && !isMatchedBetween(db, session.userId, receiverId)) {
    const card = buildPublicProfileCard(db, receiverId, session.userId);
    const mutualScore = card?.compatibility?.mutualScore ?? 75;
    const matchId = generateId("mat");
    const convId = generateId("cnv");

    db.prepare("UPDATE likes SET status = 'ACCEPTED' WHERE id IN (?, ?)").run(
      actualLike.id,
      reverseLike.id
    );
    db.prepare(
      "INSERT INTO matches (id, user_a_id, user_b_id, mutual_score, status, created_at) VALUES (?, ?, ?, ?, 'ACTIVE', ?)"
    ).run(matchId, session.userId, receiverId, mutualScore, now);
    db.prepare(
      "INSERT INTO conversations (id, match_id, last_message_at, created_at) VALUES (?, ?, ?, ?)"
    ).run(convId, matchId, now, now);

    db.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_url, created_at)
       VALUES (?, ?, 'MATCH', 'C''est réciproque. À vous de jouer.', 'Vous avez choisi de vous découvrir. La conversation commence.', '/app/messages', ?)`
    ).run(generateId("ntf"), receiverId, now);

    return NextResponse.json({ ok: true, matched: true, matchId, conversationId: convId, mutualScore });
  }

  db.prepare(
    `INSERT INTO notifications (id, user_id, type, title, body, link_url, created_at)
     VALUES (?, ?, ?, ?, ?, '/app/likes', ?)`
  ).run(
    generateId("ntf"),
    receiverId,
    isSuperLike ? "COUP_DE_COEUR" : "LIKE",
    isSuperLike ? "Tu veux te faire remarquer ? Coup de cœur reçu." : "Nouveau like",
    "Quelqu'un s'intéresse à ton profil.",
    now
  );

  return NextResponse.json({ ok: true, matched: false, likeId: actualLike.id });
}

export async function PATCH(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const likeId = String(body.likeId || "");
  const decision = body.decision as "ACCEPT" | "DECLINE";

  const db = getDb();
  ensureSeeded(db);

  const like = db
    .prepare("SELECT * FROM likes WHERE id = ? AND receiver_id = ? AND status = 'PENDING'")
    .get(likeId, session.userId) as
    | { id: string; sender_id: string; receiver_id: string }
    | undefined;

  if (!like) {
    return NextResponse.json({ error: "Intérêt introuvable." }, { status: 404 });
  }

  const now = new Date().toISOString();

  if (decision === "DECLINE") {
    db.prepare("UPDATE likes SET status = 'DECLINED' WHERE id = ?").run(likeId);
    return NextResponse.json({ ok: true, matched: false });
  }

  db.prepare("UPDATE likes SET status = 'ACCEPTED' WHERE id = ?").run(likeId);

  if (!isMatchedBetween(db, session.userId, like.sender_id)) {
    const card = buildPublicProfileCard(db, like.sender_id, session.userId);
    const mutualScore = card?.compatibility?.mutualScore ?? 78;
    const matchId = generateId("mat");
    const convId = generateId("cnv");

    db.prepare(
      "INSERT INTO matches (id, user_a_id, user_b_id, mutual_score, status, created_at) VALUES (?, ?, ?, ?, 'ACTIVE', ?)"
    ).run(matchId, like.sender_id, session.userId, mutualScore, now);

    db.prepare(
      "INSERT INTO conversations (id, match_id, last_message_at, created_at) VALUES (?, ?, ?, ?)"
    ).run(convId, matchId, now, now);

    db.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_url, created_at)
       VALUES (?, ?, 'MATCH', 'C''est réciproque. À vous de jouer.', 'Vous avez choisi de vous découvrir.', '/app/messages', ?)`
    ).run(generateId("ntf"), like.sender_id, now);

    return NextResponse.json({ ok: true, matched: true, matchId, conversationId: convId, mutualScore });
  }

  return NextResponse.json({ ok: true, matched: true });
}
