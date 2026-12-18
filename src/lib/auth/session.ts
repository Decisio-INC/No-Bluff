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

interface StatelessSessionPayload {
  v: 1;
  sid: string;
  uid: string;
  email?: string;
  exp: number;
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function encodePayload(payload: StatelessSessionPayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodePayload(raw: string): StatelessSessionPayload | null {
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Partial<StatelessSessionPayload>;
    if (parsed && parsed.v === 1 && typeof parsed.uid === "string" && typeof parsed.sid === "string" && typeof parsed.exp === "number") {
      return parsed as StatelessSessionPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export function createUserSession(userId: string, userAgent = "web"): {
  cookieValue: string;
  expiresAt: string;
} {
  const db = getDb();
  ensureSeeded(db);

  const userRow = db
    .prepare("SELECT email FROM users WHERE id = ?")
    .get(userId) as { email: string } | undefined;

  const sid = crypto.randomBytes(16).toString("hex");
  const expiresMs = Date.now() + 1000 * 60 * 60 * 24 * 14;
  const expiresAt = new Date(expiresMs).toISOString();
  const now = new Date().toISOString();

  const encoded = encodePayload({
    v: 1,
    sid,
    uid: userId,
    email: userRow?.email,
    exp: expiresMs,
  });

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, user_agent, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(generateId("ses"), userId, hashSessionToken(encoded), userAgent, expiresAt, now);

  return {
    cookieValue: signToken(encoded),
    expiresAt,
  };
}

export function revokeSessionByCookie(cookieValue: string | undefined): void {
  if (!cookieValue) return;
  const rawToken = verifySignedToken(cookieValue);
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
  db.prepare(
    "INSERT OR IGNORE INTO revoked_sessions (token_hash, revoked_at) VALUES (?, ?)"
  ).run(tokenHash, new Date().toISOString());
}

export function getSessionFromToken(cookieValue: string | undefined): AuthSession | null {
  if (!cookieValue) return null;
  const rawToken = verifySignedToken(cookieValue);
  if (!rawToken) return null;

  const db = getDb();
  ensureSeeded(db);

  const tokenHash = hashSessionToken(rawToken);
  const revoked = db
    .prepare("SELECT 1 FROM revoked_sessions WHERE token_hash = ?")
    .get(tokenHash);
  if (revoked) return null;

  const stateless = decodePayload(rawToken);
  if (stateless) {
    if (stateless.exp < Date.now()) return null;

    const userRow = db
      .prepare(
        `SELECT u.id as user_id, u.email, u.status, COALESCE(ar.role, 'NONE') as admin_role
         FROM users u
         LEFT JOIN admin_roles ar ON ar.user_id = u.id
         WHERE u.id = ?`
      )
      .get(stateless.uid) as
      | { user_id: string; email: string; status: string; admin_role: AdminRoleType }
      | undefined;

    if (userRow) {
      if (userRow.status === "DELETED" || userRow.status === "BANNED") return null;
      return {
        userId: userRow.user_id,
        email: userRow.email,
        status: userRow.status,
        adminRole: userRow.admin_role,
      };
    }

    // Sur Vercel sans base externe, un nouvel inscrit sur une instance /tmp peut toucher une autre instance :
    // le jeton HMAC valide évite toute déconnexion brutale en attendant PostgreSQL.
    if (process.env.VERCEL && stateless.email) {
      const now = new Date().toISOString();
      const stubName = stateless.email.split("@")[0] || "Membre";
      try {
        db.prepare(
          `INSERT OR IGNORE INTO users (id, email, password_hash, birth_date, age_verified, status, last_active_at, created_at, updated_at)
           VALUES (?, ?, 'stateless-stub', '1994-01-01', 1, 'ACTIVE', ?, ?, ?)`
        ).run(stateless.uid, stateless.email, now, now, now);
        db.prepare(
          `INSERT OR IGNORE INTO user_profiles (
            user_id, display_name, gender, seeking_genders, city, approximate_area, latitude, longitude,
            wants_children, completeness_score, updated_at
          ) VALUES (?, ?, 'Autre', '["Femme","Homme"]', 'Paris', 'Paris', 48.8566, 2.3522, 'INDECIS', 40, ?)`
        ).run(stateless.uid, stubName, now);
        db.prepare(
          `INSERT OR IGNORE INTO subscriptions (id, user_id, plan, billing_cycle, status, daily_likes_limit, super_likes_balance, boosts_balance, updated_at)
           VALUES (?, ?, 'FREE', 'MONTHLY', 'ACTIVE', 10, 1, 0, ?)`
        ).run(generateId("sub"), stateless.uid, now);
        db.prepare("INSERT OR IGNORE INTO physical_attributes (user_id, updated_at) VALUES (?, ?)").run(stateless.uid, now);
        db.prepare("INSERT OR IGNORE INTO professional_profiles (user_id, updated_at) VALUES (?, ?)").run(stateless.uid, now);
        db.prepare("INSERT OR IGNORE INTO financial_profiles (user_id, updated_at) VALUES (?, ?)").run(stateless.uid, now);
        db.prepare("INSERT OR IGNORE INTO lifestyle_profiles (user_id, updated_at) VALUES (?, ?)").run(stateless.uid, now);
        db.prepare(
          "INSERT OR IGNORE INTO relationship_intentions (user_id, primary_goal, exclusivity, updated_at) VALUES (?, 'SERIOUS', 'EXCLUSIVE', ?)"
        ).run(stateless.uid, now);
        db.prepare(
          `INSERT OR IGNORE INTO search_preferences (user_id, seeking_genders, min_age, max_age, max_distance_km, desired_goals, desired_exclusivity, updated_at)
           VALUES (?, '["Femme","Homme"]', 20, 48, 50, '["SERIOUS","MARRIAGE","NON_EXCLUSIVE","DISCOVERY"]', 'Peu importe', ?)`
        ).run(stateless.uid, now);
        db.prepare("INSERT OR IGNORE INTO privacy_settings (user_id, updated_at) VALUES (?, ?)").run(stateless.uid, now);
      } catch {
        // Ignore stub race conditions
      }
      return {
        userId: stateless.uid,
        email: stateless.email,
        status: "ACTIVE",
        adminRole: "NONE",
      };
    }

    return null;
  }

  // Fallback legacy opaque session tokens
  const row = db
    .prepare(
      `SELECT s.user_id, s.expires_at, u.email, u.status, COALESCE(ar.role, 'NONE') as admin_role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN admin_roles ar ON ar.user_id = u.id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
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
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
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
  const dob = new Date(birthDateIso);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}
