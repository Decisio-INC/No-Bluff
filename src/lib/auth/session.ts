import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { generateId, signToken, verifySignedToken } from "@/lib/security/crypto";
import { AdminRoleType } from "@/lib/types";

export const SESSION_COOKIE_NAME = "nobluff_session";

export interface AuthSession {
  userId: string;
  email: string;
  status: string;
  adminRole: AdminRoleType;
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function createUserSession(userId: string, userAgent = "web"): {
  cookieValue: string;
  expiresAt: string;
} {
  const db = getDb();
  ensureSeeded(db);

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, user_agent, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(generateId("ses"), userId, tokenHash, userAgent, expiresAt, now);

  return {
    cookieValue: signToken(rawToken),
    expiresAt,
  };
}

export function revokeSessionByCookie(cookieValue: string | undefined): void {
  if (!cookieValue) return;
  const rawToken = verifySignedToken(cookieValue);
  if (!rawToken) return;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashSessionToken(rawToken));
}

export function getSessionFromToken(cookieValue: string | undefined): AuthSession | null {
  if (!cookieValue) return null;
  const rawToken = verifySignedToken(cookieValue);
  if (!rawToken) return null;

  const db = getDb();
  ensureSeeded(db);

  const row = db
    .prepare(
      `SELECT s.user_id, s.expires_at, u.email, u.status, COALESCE(ar.role, 'NONE') as admin_role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN admin_roles ar ON ar.user_id = u.id
       WHERE s.token_hash = ?`
    )
    .get(hashSessionToken(rawToken)) as
    | {
        user_id: string;
        expires_at: string;
        email: string;
        status: string;
        admin_role: AdminRoleType;
      }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashSessionToken(rawToken));
    return null;
  }
  if (row.status === "DELETED" || row.status === "BANNED") {
    return null;
  }

  return {
    userId: row.user_id,
    email: row.email,
    status: row.status,
    adminRole: row.admin_role,
  };
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(SESSION_COOKIE_NAME);
  return getSessionFromToken(cookie?.value);
}

export function calculateAge(birthDateIso: string): number {
  const birth = new Date(birthDateIso);
  if (Number.isNaN(birth.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}
