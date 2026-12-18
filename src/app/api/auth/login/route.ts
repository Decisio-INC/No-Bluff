import { NextResponse } from "next/server";
import { z } from "zod";
import { createUserSession, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { verifyPassword } from "@/lib/security/crypto";
import { checkRateLimit } from "@/lib/security/rate-limit";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de tentatives de connexion. Patiente une minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Identifiants invalides." }, { status: 400 });
    }

    const db = getDb();
    ensureSeeded(db);

    const user = db
      .prepare("SELECT id, email, password_hash, status FROM users WHERE lower(email) = lower(?)")
      .get(parsed.data.email) as
      | { id: string; email: string; password_hash: string; status: string }
      | undefined;

    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      return NextResponse.json({ error: "E-mail ou mot de passe incorrect." }, { status: 401 });
    }

    if (user.status === "BANNED" || user.status === "DELETED") {
      return NextResponse.json({ error: "Ce compte n'est plus actif." }, { status: 403 });
    }

    db.prepare("UPDATE users SET last_active_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      user.id
    );

    const { cookieValue } = createUserSession(user.id, req.headers.get("user-agent") || "web");
    const res = NextResponse.json({ ok: true, userId: user.id });
    res.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Erreur lors de la connexion." }, { status: 500 });
  }
}
