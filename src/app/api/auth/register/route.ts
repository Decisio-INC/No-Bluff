import { NextResponse } from "next/server";
import { z } from "zod";
import {
  calculateAge,
  createUserSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { recomputeCompletenessScore, writeAuditLog } from "@/lib/db/repository";
import { encryptSensitiveJson, generateId, hashPassword } from "@/lib/security/crypto";

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Mot de passe : 8 caractères minimum."),
  birthDate: z.string().min(8),
  displayName: z.string().min(2).max(40),
  gender: z.string().min(1),
  seekingGenders: z.array(z.string()).min(1),
  city: z.string().min(2),
  primaryGoal: z.enum(["LIGHT", "STEADY", "MARRIAGE_FAMILY"]).default("STEADY"),
  secondaryGoal: z.enum(["LIGHT", "STEADY", "MARRIAGE_FAMILY"]).nullable().optional(),
  exclusivity: z.string().default("EXCLUSIVE"),
  wantsChildren: z.enum(["OUI", "NON", "PEUT_ETRE", "JE_NE_SAIS_PAS"]).default("JE_NE_SAIS_PAS"),
  ethnicOrigin: z.string().min(1).default("Je préfère ne pas répondre"),
  racialOrigin: z.string().optional().default("Non renseigné"),
  culturalBackground: z.string().min(1).default("Française / Européenne"),
  politicalOrientation: z.string().min(1).default("Apolitique"),
  acceptTerms: z.literal(true),
  acceptPrivacy: z.literal(true),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données d'inscription invalides.", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const age = calculateAge(data.birthDate);
    if (age < 18 || age > 105) {
      return NextResponse.json(
        { error: "NO BLUFF est strictement réservé aux personnes majeures (18 ans minimum)." },
        { status: 403 }
      );
    }

    const db = getDb();
    ensureSeeded(db);

    const existing = db
      .prepare("SELECT id FROM users WHERE lower(email) = lower(?)")
      .get(data.email);
    if (existing) {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cette adresse e-mail." },
        { status: 409 }
      );
    }

    const userId = generateId("usr");
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO users (id, email, password_hash, birth_date, age_verified, status, last_active_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, 'ACTIVE', ?, ?, ?)`
    ).run(userId, data.email.toLowerCase(), hashPassword(data.password), data.birthDate, now, now, now);

    db.prepare(
      `INSERT INTO user_profiles (
        user_id, display_name, gender, seeking_genders, city, approximate_area, latitude, longitude,
        wants_children, ethnic_origin, racial_origin, cultural_background, political_orientation,
        completeness_score, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 48.8566, 2.3522, ?, ?, ?, ?, ?, 35, ?)`
    ).run(
      userId,
      data.displayName.trim(),
      data.gender,
      JSON.stringify(data.seekingGenders),
      data.city.trim(),
      data.city.trim(),
      data.wantsChildren,
      data.ethnicOrigin,
      data.racialOrigin || "Non renseigné",
      data.culturalBackground,
      data.politicalOrientation,
      now
    );

    db.prepare("INSERT INTO physical_attributes (user_id, updated_at) VALUES (?, ?)").run(userId, now);
    db.prepare("INSERT INTO professional_profiles (user_id, updated_at) VALUES (?, ?)").run(userId, now);
    db.prepare("INSERT INTO financial_profiles (user_id, updated_at) VALUES (?, ?)").run(userId, now);
    db.prepare("INSERT INTO lifestyle_profiles (user_id, updated_at) VALUES (?, ?)").run(userId, now);
    const cleanSecondary =
      data.secondaryGoal && data.secondaryGoal !== data.primaryGoal ? data.secondaryGoal : null;
    db.prepare(
      `INSERT INTO relationship_intentions (user_id, primary_goal, secondary_goal, exclusivity, updated_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(userId, data.primaryGoal, cleanSecondary, data.exclusivity, now);

    db.prepare(
      `INSERT INTO intimacy_preferences (user_id, encrypted_payload, share_scope, consent_acknowledged, updated_at)
       VALUES (?, ?, 'PRIVATE', 0, ?)`
    ).run(userId, encryptSensitiveJson({}), now);

    db.prepare(
      `INSERT INTO search_preferences (user_id, seeking_genders, min_age, max_age, max_distance_km, desired_goals, desired_exclusivity, updated_at)
       VALUES (?, ?, ?, ?, 50, ?, ?, ?)`
    ).run(
      userId,
      JSON.stringify(data.seekingGenders),
      Math.max(18, age - 6),
      Math.min(80, age + 8),
      JSON.stringify([data.primaryGoal]),
      data.exclusivity,
      now
    );

    db.prepare(
      `INSERT INTO subscriptions (id, user_id, plan, billing_cycle, status, daily_likes_limit, super_likes_balance, boosts_balance, updated_at)
       VALUES (?, ?, 'FREE', 'MONTHLY', 'ACTIVE', 10, 1, 0, ?)`
    ).run(generateId("sub"), userId, now);

    db.prepare("INSERT INTO privacy_settings (user_id, updated_at) VALUES (?, ?)").run(userId, now);

    for (const cType of ["TERMS", "PRIVACY_CORE"]) {
      db.prepare(
        `INSERT INTO user_consents (id, user_id, consent_type, granted, policy_version, updated_at)
         VALUES (?, ?, ?, 1, '2026-12', ?)`
      ).run(generateId("cns"), userId, cType, now);
    }

    recomputeCompletenessScore(db, userId);
    writeAuditLog(db, userId, "USER_REGISTERED", "USER", userId);

    const { cookieValue } = createUserSession(userId, req.headers.get("user-agent") || "web");
    const res = NextResponse.json({ ok: true, userId }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Erreur serveur lors de l'inscription." }, { status: 500 });
  }
}
