import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const db = getDb();
  ensureSeeded(db);

  const profile = db
    .prepare("SELECT display_name, completeness_score, city FROM user_profiles WHERE user_id = ?")
    .get(session.userId) as
    | { display_name: string; completeness_score: number; city: string }
    | undefined;
  const sub = db
    .prepare(
      "SELECT plan, daily_likes_limit, super_likes_balance, boosts_balance FROM subscriptions WHERE user_id = ?"
    )
    .get(session.userId) as
    | {
        plan: string;
        daily_likes_limit: number;
        super_likes_balance: number;
        boosts_balance: number;
      }
    | undefined;
  const unreadNotifs = (
    db
      .prepare("SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND is_read = 0")
      .get(session.userId) as { c: number }
  ).c;
  const pendingLikes = (
    db
      .prepare("SELECT COUNT(*) as c FROM likes WHERE receiver_id = ? AND status = 'PENDING'")
      .get(session.userId) as { c: number }
  ).c;

  return NextResponse.json({
    authenticated: true,
    userId: session.userId,
    email: session.email,
    adminRole: session.adminRole,
    displayName: profile?.display_name ?? "Membre",
    city: profile?.city ?? "",
    completenessScore: profile?.completeness_score ?? 0,
    subscription: sub ?? {
      plan: "FREE",
      daily_likes_limit: 10,
      super_likes_balance: 1,
      boosts_balance: 0,
    },
    unreadNotifs,
    pendingLikes,
  });
}
