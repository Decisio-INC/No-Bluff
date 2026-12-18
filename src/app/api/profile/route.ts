import { NextResponse } from "next/server";
import { analyzeProfileQuality } from "@/lib/ai/router";
import { getCurrentSession } from "@/lib/auth/session";
import { buildPublicProfileCard, recomputeCompletenessScore } from "@/lib/db/repository";
import { getDb } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { decryptSensitiveJson, encryptSensitiveJson, generateId } from "@/lib/security/crypto";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const db = getDb();
  ensureSeeded(db);

  const user = db
    .prepare("SELECT id, email, birth_date, is_paused, invisible_mode FROM users WHERE id = ?")
    .get(session.userId) as Record<string, unknown> | undefined;
  const profile = db
    .prepare("SELECT * FROM user_profiles WHERE user_id = ?")
    .get(session.userId) as Record<string, unknown> | undefined;
  const physical = db
    .prepare("SELECT * FROM physical_attributes WHERE user_id = ?")
    .get(session.userId) as Record<string, unknown> | undefined;
  const professional = db
    .prepare("SELECT * FROM professional_profiles WHERE user_id = ?")
    .get(session.userId) as Record<string, unknown> | undefined;
  const financial = db
    .prepare("SELECT * FROM financial_profiles WHERE user_id = ?")
    .get(session.userId) as Record<string, unknown> | undefined;
  const lifestyle = db
    .prepare("SELECT * FROM lifestyle_profiles WHERE user_id = ?")
    .get(session.userId) as Record<string, unknown> | undefined;
  const intentions = db
    .prepare("SELECT * FROM relationship_intentions WHERE user_id = ?")
    .get(session.userId) as Record<string, unknown> | undefined;
  const intimacyRow = db
    .prepare("SELECT encrypted_payload, share_scope, consent_acknowledged FROM intimacy_preferences WHERE user_id = ?")
    .get(session.userId) as
    | { encrypted_payload: string; share_scope: string; consent_acknowledged: number }
    | undefined;
  const privacy = db
    .prepare("SELECT * FROM privacy_settings WHERE user_id = ?")
    .get(session.userId);
  const promptsCatalog = db.prepare("SELECT * FROM prompts WHERE is_active = 1").all();
  const promptAnswers = db
    .prepare(
      `SELECT pa.*, p.theme, p.question FROM prompt_answers pa
       JOIN prompts p ON p.id = pa.prompt_id
       WHERE pa.user_id = ? ORDER BY pa.sort_order ASC`
    )
    .all(session.userId) as Array<Record<string, unknown>>;
  const media = db
    .prepare("SELECT * FROM profile_media WHERE user_id = ? ORDER BY is_primary DESC, sort_order ASC")
    .all(session.userId);
  const endorsements = db
    .prepare("SELECT * FROM close_endorsements WHERE user_id = ? ORDER BY created_at DESC")
    .all(session.userId);
  const verifications = db
    .prepare("SELECT verification_type, status, verified_at FROM verification_records WHERE user_id = ?")
    .all(session.userId);

  const previewCard = buildPublicProfileCard(db, session.userId, session.userId);
  const qualityTips = analyzeProfileQuality({
    bio: (profile?.bio as string | null) ?? null,
    promptsCount: promptAnswers.length,
    answers: promptAnswers.map((a) => String(a.answer_text || "")),
    completenessScore: Number(profile?.completeness_score ?? 0),
  });

  return NextResponse.json({
    user,
    profile,
    physical,
    professional,
    financial,
    lifestyle,
    intentions,
    intimacy: intimacyRow
      ? {
          shareScope: intimacyRow.share_scope,
          consentAcknowledged: Boolean(intimacyRow.consent_acknowledged),
          values: decryptSensitiveJson<Record<string, string>>(intimacyRow.encrypted_payload) || {},
        }
      : { shareScope: "PRIVATE", consentAcknowledged: false, values: {} },
    privacy,
    promptsCatalog,
    promptAnswers,
    media,
    endorsements,
    verifications,
    previewCard,
    qualityTips,
  });
}

export async function PUT(req: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  ensureSeeded(db);
  const now = new Date().toISOString();
  const uid = session.userId;

  if (body.accountStatus) {
    db.prepare("UPDATE users SET is_paused = ?, invisible_mode = ?, updated_at = ? WHERE id = ?").run(
      body.accountStatus.isPaused ? 1 : 0,
      body.accountStatus.invisibleMode ? 1 : 0,
      now,
      uid
    );
  }

  if (body.profile) {
    const p = body.profile;
    db.prepare(
      `UPDATE user_profiles SET
        display_name = COALESCE(?, display_name),
        gender = COALESCE(?, gender),
        seeking_genders = COALESCE(?, seeking_genders),
        sexual_orientation = COALESCE(?, sexual_orientation),
        city = COALESCE(?, city),
        approximate_area = COALESCE(?, approximate_area),
        marital_status = COALESCE(?, marital_status),
        has_children = COALESCE(?, has_children),
        wants_children = COALESCE(?, wants_children),
        education_level = COALESCE(?, education_level),
        religion = COALESCE(?, religion),
        ethnic_origin = COALESCE(?, ethnic_origin),
        racial_origin = COALESCE(?, racial_origin),
        cultural_background = COALESCE(?, cultural_background),
        political_orientation = COALESCE(?, political_orientation),
        values_list = COALESCE(?, values_list),
        interests_list = COALESCE(?, interests_list),
        personality_traits = COALESCE(?, personality_traits),
        availability = COALESCE(?, availability),
        bio = COALESCE(?, bio),
        updated_at = ?
       WHERE user_id = ?`
    ).run(
      p.display_name ?? null,
      p.gender ?? null,
      Array.isArray(p.seeking_genders) ? JSON.stringify(p.seeking_genders) : null,
      p.sexual_orientation ?? null,
      p.city ?? null,
      p.approximate_area ?? null,
      p.marital_status ?? null,
      p.has_children ?? null,
      p.wants_children ?? null,
      p.education_level ?? null,
      p.religion ?? null,
      p.ethnic_origin ?? null,
      p.racial_origin ?? null,
      p.cultural_background ?? null,
      p.political_orientation ?? null,
      Array.isArray(p.values_list) ? JSON.stringify(p.values_list) : null,
      Array.isArray(p.interests_list) ? JSON.stringify(p.interests_list) : null,
      Array.isArray(p.personality_traits) ? JSON.stringify(p.personality_traits) : null,
      p.availability ?? null,
      p.bio ?? null,
      now,
      uid
    );
  }

  if (body.physical) {
    const ph = body.physical;
    db.prepare(
      `UPDATE physical_attributes SET
        height_cm = ?, weight_kg = ?, chest_cm = ?, bra_cup = ?, waist_cm = ?, hips_cm = ?,
        body_type = ?, silhouette = ?, musculature = ?, abs_visibility = ?, sport_level = ?,
        beard = ?, hair_loss = ?, hair_description = ?, eye_color = ?, updated_at = ?
       WHERE user_id = ?`
    ).run(
      ph.height_cm ? Number(ph.height_cm) : null,
      ph.weight_kg ? Number(ph.weight_kg) : null,
      ph.chest_cm ? Number(ph.chest_cm) : null,
      ph.bra_cup || null,
      ph.waist_cm ? Number(ph.waist_cm) : null,
      ph.hips_cm ? Number(ph.hips_cm) : null,
      ph.body_type || "UNDISCLOSED",
      ph.silhouette || null,
      ph.musculature || null,
      ph.abs_visibility || null,
      ph.sport_level || "UNDISCLOSED",
      ph.beard || null,
      ph.hair_loss || null,
      ph.hair_description || null,
      ph.eye_color || null,
      now,
      uid
    );
  }

  if (body.professional) {
    const pr = body.professional;
    db.prepare(
      `UPDATE professional_profiles SET
        profession = ?, sector = ?, employment_status = ?, career_stability = ?,
        career_ambition = ?, responsibility_level = ?, updated_at = ?
       WHERE user_id = ?`
    ).run(
      pr.profession || null,
      pr.sector || null,
      pr.employment_status || null,
      pr.career_stability || null,
      pr.career_ambition || null,
      pr.responsibility_level || null,
      now,
      uid
    );
  }

  if (body.financial) {
    const f = body.financial;
    db.prepare(
      `UPDATE financial_profiles SET
        income_bracket = ?, housing_status = ?, financial_stability = ?,
        visibility = ?, declaration_status = 'DECLARED', updated_at = ?
       WHERE user_id = ?`
    ).run(
      f.income_bracket || "UNDISCLOSED",
      f.housing_status || "UNDISCLOSED",
      f.financial_stability || null,
      f.visibility || "PRIVATE",
      now,
      uid
    );
  }

  if (body.lifestyle) {
    const l = body.lifestyle;
    db.prepare(
      `UPDATE lifestyle_profiles SET
        tobacco = ?, alcohol = ?, sport_frequency = ?, going_out_frequency = ?,
        travel_frequency = ?, diet = ?, pets = ?, sleep_rhythm = ?, updated_at = ?
       WHERE user_id = ?`
    ).run(
      l.tobacco || "UNDISCLOSED",
      l.alcohol || "UNDISCLOSED",
      l.sport_frequency || null,
      l.going_out_frequency || null,
      l.travel_frequency || null,
      l.diet || null,
      l.pets || null,
      l.sleep_rhythm || null,
      now,
      uid
    );
  }

  if (body.intentions) {
    const i = body.intentions;
    const primaryGoal = i.primary_goal || "STEADY";
    const secondaryGoal =
      i.secondary_goal && i.secondary_goal !== primaryGoal ? String(i.secondary_goal) : null;
    db.prepare(
      `UPDATE relationship_intentions SET
        primary_goal = ?, secondary_goal = ?, exclusivity = ?, family_project = ?, desired_pace = ?,
        communication_frequency = ?, updated_at = ?
       WHERE user_id = ?`
    ).run(
      primaryGoal,
      secondaryGoal,
      i.exclusivity || "EXCLUSIVE",
      i.family_project || null,
      i.desired_pace || null,
      i.communication_frequency || null,
      now,
      uid
    );
  }

  if (body.intimacy) {
    const im = body.intimacy;
    const encrypted = encryptSensitiveJson(im.values || {});
    db.prepare(
      `UPDATE intimacy_preferences SET
        encrypted_payload = ?, share_scope = ?, consent_acknowledged = ?, updated_at = ?
       WHERE user_id = ?`
    ).run(encrypted, im.shareScope || "PRIVATE", im.consentAcknowledged ? 1 : 0, now, uid);
  }

  if (Array.isArray(body.prompts)) {
    db.prepare("DELETE FROM prompt_answers WHERE user_id = ?").run(uid);
    const ins = db.prepare(
      `INSERT INTO prompt_answers (id, user_id, prompt_id, answer_text, audio_url, video_url, sort_order, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    body.prompts.slice(0, 5).forEach((item: Record<string, unknown>, idx: number) => {
      if (item.promptId && (item.answerText || item.audioUrl || item.videoUrl)) {
        ins.run(
          generateId("pa"),
          uid,
          String(item.promptId),
          item.answerText ? String(item.answerText) : null,
          item.audioUrl ? String(item.audioUrl) : null,
          item.videoUrl ? String(item.videoUrl) : null,
          idx,
          now
        );
      }
    });
  }

  if (body.privacy) {
    const pv = body.privacy;
    db.prepare(
      `UPDATE privacy_settings SET
        show_exact_city = ?, show_profession = ?, show_financial_bracket = ?,
        show_physical_measurements = ?, read_receipts_enabled = ?,
        typing_indicator_enabled = ?, reduce_motion = ?, blocked_keywords = ?, updated_at = ?
       WHERE user_id = ?`
    ).run(
      pv.show_exact_city ? 1 : 0,
      pv.show_profession ? 1 : 0,
      pv.show_financial_bracket ? 1 : 0,
      pv.show_physical_measurements ? 1 : 0,
      pv.read_receipts_enabled ? 1 : 0,
      pv.typing_indicator_enabled ? 1 : 0,
      pv.reduce_motion ? 1 : 0,
      JSON.stringify(Array.isArray(pv.blocked_keywords) ? pv.blocked_keywords : []),
      now,
      uid
    );
  }

  if (body.approveEndorsementId) {
    db.prepare(
      "UPDATE close_endorsements SET approved_by_owner = ? WHERE id = ? AND user_id = ?"
    ).run(body.approveEndorsementValue ? 1 : 0, String(body.approveEndorsementId), uid);
  }

  const completenessScore = recomputeCompletenessScore(db, uid);
  return NextResponse.json({ ok: true, completenessScore });
}
