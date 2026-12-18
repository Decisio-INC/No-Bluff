import { DatabaseSync } from "node:sqlite";
import { calculateAge } from "@/lib/auth/session";
import {
  computeReciprocalCompatibility,
  haversineKm,
  MatchablePerson,
} from "@/lib/matching/engine";
import { decryptSensitiveJson, generateId } from "@/lib/security/crypto";
import {
  DEFAULT_MATCHING_WEIGHTS,
  ImportanceLevel,
  MatchingDimensionWeights,
  normalizeRelationshipGoal,
  normalizeWantsChildren,
  PublicProfileCard,
  VerificationStatus,
} from "@/lib/types";

function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function getMatchingWeights(db: DatabaseSync): MatchingDimensionWeights {
  const row = db
    .prepare("SELECT weights_json FROM matching_configs WHERE id = 'default'")
    .get() as { weights_json: string } | undefined;
  if (!row) return DEFAULT_MATCHING_WEIGHTS;
  try {
    return { ...DEFAULT_MATCHING_WEIGHTS, ...JSON.parse(row.weights_json) };
  } catch {
    return DEFAULT_MATCHING_WEIGHTS;
  }
}

export function isBlockedBetween(db: DatabaseSync, a: string, b: string): boolean {
  const row = db
    .prepare(
      "SELECT 1 FROM blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?) LIMIT 1"
    )
    .get(a, b, b, a);
  return Boolean(row);
}

export function isMatchedBetween(db: DatabaseSync, a: string, b: string): boolean {
  const row = db
    .prepare(
      "SELECT 1 FROM matches WHERE status = 'ACTIVE' AND ((user_a_id = ? AND user_b_id = ?) OR (user_a_id = ? AND user_b_id = ?)) LIMIT 1"
    )
    .get(a, b, b, a);
  return Boolean(row);
}

export function recomputeCompletenessScore(db: DatabaseSync, userId: string): number {
  const profile = db
    .prepare("SELECT * FROM user_profiles WHERE user_id = ?")
    .get(userId) as Record<string, unknown> | undefined;
  if (!profile) return 0;

  const phys = db
    .prepare("SELECT * FROM physical_attributes WHERE user_id = ?")
    .get(userId) as Record<string, unknown> | undefined;
  const prof = db
    .prepare("SELECT * FROM professional_profiles WHERE user_id = ?")
    .get(userId) as Record<string, unknown> | undefined;
  const life = db
    .prepare("SELECT * FROM lifestyle_profiles WHERE user_id = ?")
    .get(userId) as Record<string, unknown> | undefined;
  const intent = db
    .prepare("SELECT * FROM relationship_intentions WHERE user_id = ?")
    .get(userId) as Record<string, unknown> | undefined;
  const search = db
    .prepare("SELECT * FROM search_preferences WHERE user_id = ?")
    .get(userId) as Record<string, unknown> | undefined;
  const mediaCount = (
    db.prepare("SELECT COUNT(*) as c FROM profile_media WHERE user_id = ?").get(userId) as {
      c: number;
    }
  ).c;
  const promptCount = (
    db.prepare("SELECT COUNT(*) as c FROM prompt_answers WHERE user_id = ?").get(userId) as {
      c: number;
    }
  ).c;

  let points = 0;
  const total = 16;
  if (profile.display_name) points++;
  if (profile.bio && String(profile.bio).trim().length >= 20) points++;
  if (profile.wants_children && profile.wants_children !== "UNDISCLOSED") points++;
  if (profile.ethnic_origin) points++;
  if (profile.political_orientation) points++;
  if (parseJsonArray(String(profile.values_list)).length >= 2) points++;
  if (parseJsonArray(String(profile.interests_list)).length >= 2) points++;
  if (phys?.height_cm) points++;
  if (phys?.body_type && phys.body_type !== "UNDISCLOSED") points++;
  if (prof?.profession) points++;
  if (life?.tobacco && life.tobacco !== "UNDISCLOSED") points++;
  if (life?.sport_frequency) points++;
  if (intent?.primary_goal) points++;
  if (search?.desired_goals && parseJsonArray(String(search.desired_goals)).length > 0) points++;
  if (mediaCount >= 1) points++;
  if (promptCount >= 1) points++;

  const score = Math.round((points / total) * 100);
  db.prepare("UPDATE user_profiles SET completeness_score = ? WHERE user_id = ?").run(
    score,
    userId
  );
  return score;
}

export function loadMatchablePerson(db: DatabaseSync, userId: string): MatchablePerson | null {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as
    | Record<string, unknown>
    | undefined;
  const profile = db.prepare("SELECT * FROM user_profiles WHERE user_id = ?").get(userId) as
    | Record<string, unknown>
    | undefined;
  if (!user || !profile) return null;

  const phys = (db.prepare("SELECT * FROM physical_attributes WHERE user_id = ?").get(userId) ||
    {}) as Record<string, unknown>;
  const prof = (db.prepare("SELECT * FROM professional_profiles WHERE user_id = ?").get(userId) ||
    {}) as Record<string, unknown>;
  const fin = (db.prepare("SELECT * FROM financial_profiles WHERE user_id = ?").get(userId) ||
    {}) as Record<string, unknown>;
  const life = (db.prepare("SELECT * FROM lifestyle_profiles WHERE user_id = ?").get(userId) ||
    {}) as Record<string, unknown>;
  const intent = (db
    .prepare("SELECT * FROM relationship_intentions WHERE user_id = ?")
    .get(userId) || {}) as Record<string, unknown>;
  const search = (db.prepare("SELECT * FROM search_preferences WHERE user_id = ?").get(userId) ||
    {}) as Record<string, unknown>;
  const rules = db
    .prepare("SELECT criterion_key, expected_value, importance FROM preference_rules WHERE user_id = ?")
    .all(userId) as Array<{
    criterion_key: string;
    expected_value: string;
    importance: ImportanceLevel;
  }>;

  return {
    userId,
    age: calculateAge(String(user.birth_date)),
    gender: String(profile.gender),
    seekingGenders: parseJsonArray(String(profile.seeking_genders)),
    latitude: Number(profile.latitude ?? 48.8566),
    longitude: Number(profile.longitude ?? 2.3522),
    hasChildren: (profile.has_children as string | null) ?? null,
    wantsChildren: normalizeWantsChildren((profile.wants_children as string | null) ?? null),
    ethnicOrigin: (profile.ethnic_origin as string | null) ?? null,
    racialOrigin: (profile.racial_origin as string | null) ?? null,
    culturalBackground: (profile.cultural_background as string | null) ?? null,
    politicalOrientation: (profile.political_orientation as string | null) ?? null,
    valuesList: parseJsonArray(String(profile.values_list)),
    interestsList: parseJsonArray(String(profile.interests_list)),
    personalityTraits: parseJsonArray(String(profile.personality_traits)),
    completenessScore: Number(profile.completeness_score ?? 0),
    physical: {
      heightCm: phys.height_cm != null ? Number(phys.height_cm) : null,
      bodyType: (phys.body_type as string | null) ?? null,
      sportLevel: (phys.sport_level as string | null) ?? null,
    },
    professional: {
      employmentStatus: (prof.employment_status as string | null) ?? null,
      careerStability: (prof.career_stability as string | null) ?? null,
    },
    financial: {
      incomeBracket: (fin.income_bracket as string | null) ?? null,
      financialStability: (fin.financial_stability as string | null) ?? null,
    },
    lifestyle: {
      tobacco: (life.tobacco as string | null) ?? null,
      alcohol: (life.alcohol as string | null) ?? null,
      sportFrequency: (life.sport_frequency as string | null) ?? null,
      sleepRhythm: (life.sleep_rhythm as string | null) ?? null,
      pets: (life.pets as string | null) ?? null,
    },
    intentions: {
      primaryGoal: intent.primary_goal
        ? normalizeRelationshipGoal(String(intent.primary_goal))
        : null,
      secondaryGoal: intent.secondary_goal
        ? normalizeRelationshipGoal(String(intent.secondary_goal))
        : null,
      exclusivity: (intent.exclusivity as string | null) ?? null,
      familyProject: (intent.family_project as string | null) ?? null,
      desiredPace: (intent.desired_pace as string | null) ?? null,
    },
    search: {
      seekingGenders: parseJsonArray(search.seeking_genders as string | undefined),
      minAge: Number(search.min_age ?? 18),
      maxAge: Number(search.max_age ?? 65),
      maxDistanceKm: Number(search.max_distance_km ?? 50),
      minHeightCm: search.min_height_cm != null ? Number(search.min_height_cm) : null,
      maxHeightCm: search.max_height_cm != null ? Number(search.max_height_cm) : null,
      desiredGoals: parseJsonArray(search.desired_goals as string | undefined),
      desiredExclusivity: (search.desired_exclusivity as string | null) ?? null,
      desiredWantsChildren: (search.desired_wants_children as string | null) ?? null,
      minIncomeBracket: (search.min_income_bracket as string | null) ?? null,
      ignoreIncome: Boolean(search.ignore_income ?? 1),
      desiredTobacco: (search.desired_tobacco as string | null) ?? null,
      desiredSport: (search.desired_sport as string | null) ?? null,
      desiredBodyTypes: parseJsonArray(search.desired_body_types as string | undefined),
    },
    rules: rules.map((r) => ({
      criterionKey: r.criterion_key,
      expectedValue: r.expected_value,
      importance: r.importance,
    })),
  };
}

export function buildPublicProfileCard(
  db: DatabaseSync,
  targetUserId: string,
  viewerUserId: string | null,
  weights?: MatchingDimensionWeights
): PublicProfileCard | null {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(targetUserId) as
    | Record<string, unknown>
    | undefined;
  const profile = db.prepare("SELECT * FROM user_profiles WHERE user_id = ?").get(targetUserId) as
    | Record<string, unknown>
    | undefined;
  if (!user || !profile) return null;

  const isSelf = viewerUserId === targetUserId;
  const isMatched = viewerUserId ? isMatchedBetween(db, viewerUserId, targetUserId) : false;

  const privacy = (db.prepare("SELECT * FROM privacy_settings WHERE user_id = ?").get(targetUserId) ||
    {}) as Record<string, unknown>;
  const phys = (db.prepare("SELECT * FROM physical_attributes WHERE user_id = ?").get(targetUserId) ||
    {}) as Record<string, unknown>;
  const prof = (db.prepare("SELECT * FROM professional_profiles WHERE user_id = ?").get(targetUserId) ||
    {}) as Record<string, unknown>;
  const fin = (db.prepare("SELECT * FROM financial_profiles WHERE user_id = ?").get(targetUserId) ||
    {}) as Record<string, unknown>;
  const life = (db.prepare("SELECT * FROM lifestyle_profiles WHERE user_id = ?").get(targetUserId) ||
    {}) as Record<string, unknown>;
  const intent = (db
    .prepare("SELECT * FROM relationship_intentions WHERE user_id = ?")
    .get(targetUserId) || {}) as Record<string, unknown>;

  const verRows = db
    .prepare("SELECT verification_type, status FROM verification_records WHERE user_id = ?")
    .all(targetUserId) as Array<{ verification_type: string; status: string }>;
  const verMap = new Map(verRows.map((v) => [v.verification_type, v.status]));
  const toVerStatus = (type: string): VerificationStatus => {
    const s = verMap.get(type);
    if (s === "VERIFIED") return "VERIFIED";
    return "UNVERIFIED";
  };

  const showPhysical = isSelf || Boolean(privacy.show_physical_measurements ?? 1);
  const physicalHighlights: PublicProfileCard["physicalHighlights"] = [];
  if (showPhysical) {
    if (phys.height_cm) {
      physicalHighlights.push({ key: "height", label: "Taille", value: String(phys.height_cm), unit: "cm" });
    }
    if (phys.body_type && phys.body_type !== "UNDISCLOSED") {
      physicalHighlights.push({ key: "bodyType", label: "Morphologie", value: String(phys.body_type) });
    }
    if (phys.sport_level && phys.sport_level !== "UNDISCLOSED") {
      physicalHighlights.push({ key: "sport", label: "Sport", value: String(phys.sport_level) });
    }
  }

  const lifestyleHighlights: PublicProfileCard["lifestyleHighlights"] = [];
  if (life.tobacco && life.tobacco !== "UNDISCLOSED") {
    lifestyleHighlights.push({ key: "tobacco", label: "Tabac", value: String(life.tobacco) });
  }
  if (life.alcohol && life.alcohol !== "UNDISCLOSED") {
    lifestyleHighlights.push({ key: "alcohol", label: "Alcool", value: String(life.alcohol) });
  }
  if (life.sleep_rhythm && life.sleep_rhythm !== "UNDISCLOSED") {
    lifestyleHighlights.push({ key: "sleep", label: "Rythme", value: String(life.sleep_rhythm) });
  }

  // Données financières : jamais publiques par défaut ; respect strict de visibility & show_financial_bracket
  let financialSummary: PublicProfileCard["financialSummary"] = null;
  const finVis = String(fin.visibility || "PRIVATE");
  const canSeeFinance =
    isSelf ||
    (Boolean(privacy.show_financial_bracket) &&
      (finVis === "PUBLIC" || (finVis === "MATCH_ONLY" && isMatched)));
  if (canSeeFinance && fin.income_bracket && fin.income_bracket !== "UNDISCLOSED") {
    financialSummary = {
      label: `${fin.income_bracket} (déclaratif)`,
      status: (fin.verification_status as VerificationStatus) || "DECLARED",
    };
  }

  const media = db
    .prepare(
      "SELECT id, url, media_type, is_primary, caption, prompt_id FROM profile_media WHERE user_id = ? AND moderation_status = 'APPROVED' ORDER BY is_primary DESC, sort_order ASC"
    )
    .all(targetUserId) as Array<{
    id: string;
    url: string;
    media_type: "PHOTO" | "VIDEO" | "AUDIO";
    is_primary: number;
    caption: string | null;
    prompt_id: string | null;
  }>;

  const prompts = db
    .prepare(
      `SELECT pa.id, pa.prompt_id, p.theme, p.question, pa.answer_text, pa.audio_url, pa.video_url
       FROM prompt_answers pa
       JOIN prompts p ON p.id = pa.prompt_id
       WHERE pa.user_id = ? AND p.is_adult_private = 0
       ORDER BY pa.sort_order ASC`
    )
    .all(targetUserId) as Array<{
    id: string;
    prompt_id: string;
    theme: string;
    question: string;
    answer_text: string | null;
    audio_url: string | null;
    video_url: string | null;
  }>;

  const endorsement = db
    .prepare(
      "SELECT author_name, content FROM close_endorsements WHERE user_id = ? AND approved_by_owner = 1 LIMIT 1"
    )
    .get(targetUserId) as { author_name: string; content: string } | undefined;

  let distanceKm = 0;
  let compatibility = undefined;
  if (viewerUserId && viewerUserId !== targetUserId) {
    const viewerPerson = loadMatchablePerson(db, viewerUserId);
    const targetPerson = loadMatchablePerson(db, targetUserId);
    if (viewerPerson && targetPerson) {
      distanceKm = haversineKm(
        viewerPerson.latitude,
        viewerPerson.longitude,
        targetPerson.latitude,
        targetPerson.longitude
      );
      compatibility = computeReciprocalCompatibility(
        viewerPerson,
        targetPerson,
        weights || getMatchingWeights(db)
      );
    }
  }

  return {
    userId: targetUserId,
    displayName: String(profile.display_name),
    age: calculateAge(String(user.birth_date)),
    gender: String(profile.gender),
    city: privacy.show_exact_city === 0 ? "Zone confidentielle" : String(profile.city),
    approximateArea: String(profile.approximate_area),
    distanceKm,
    bio: (profile.bio as string | null) ?? null,
    profession: privacy.show_profession === 0 ? null : ((prof.profession as string | null) ?? null),
    sector: privacy.show_profession === 0 ? null : ((prof.sector as string | null) ?? null),
    relationshipGoal: intent.primary_goal
      ? normalizeRelationshipGoal(String(intent.primary_goal))
      : null,
    secondaryGoal: intent.secondary_goal
      ? normalizeRelationshipGoal(String(intent.secondary_goal))
      : null,
    exclusivity: (intent.exclusivity as string | null) ?? null,
    wantsChildren: normalizeWantsChildren((profile.wants_children as string | null) ?? null),
    hasChildren: (profile.has_children as string | null) ?? null,
    ethnicOrigin: (profile.ethnic_origin as string | null) ?? null,
    racialOrigin: (profile.racial_origin as string | null) ?? null,
    culturalBackground: (profile.cultural_background as string | null) ?? null,
    politicalOrientation: (profile.political_orientation as string | null) ?? null,
    completenessScore: Number(profile.completeness_score ?? 0),
    verifications: {
      email: toVerStatus("EMAIL"),
      phone: toVerStatus("PHONE"),
      selfie: toVerStatus("SELFIE"),
      identity: toVerStatus("IDENTITY"),
      professional: prof.verification_status === "VERIFIED" ? "VERIFIED" : "DECLARED",
    },
    physicalHighlights,
    lifestyleHighlights,
    financialSummary,
    media: media.map((m) => ({
      id: m.id,
      url: m.url,
      mediaType: m.media_type,
      isPrimary: Boolean(m.is_primary),
      caption: m.caption,
      promptId: m.prompt_id,
    })),
    prompts: prompts.map((p, idx) => ({
      id: p.id,
      promptId: p.prompt_id,
      theme: p.theme,
      question: p.question,
      answerText: p.answer_text,
      audioUrl: p.audio_url,
      videoUrl: p.video_url,
      endorsedBy: idx === 0 && endorsement ? `${endorsement.author_name} : « ${endorsement.content} »` : null,
    })),
    compatibility,
  };
}

export function getDiscoverProfiles(
  db: DatabaseSync,
  viewerId: string,
  options?: {
    minScore?: number;
    maxDistanceKm?: number;
    goalFilter?: string;
    includePassed?: boolean;
  }
): PublicProfileCard[] {
  const weights = getMatchingWeights(db);
  const candidates = db
    .prepare(
      `SELECT id FROM users
       WHERE id != ? AND status = 'ACTIVE' AND is_paused = 0 AND invisible_mode = 0 AND id != 'usr_admin'`
    )
    .all(viewerId) as Array<{ id: string }>;

  const results: PublicProfileCard[] = [];
  for (const cand of candidates) {
    if (isBlockedBetween(db, viewerId, cand.id)) continue;
    if (isMatchedBetween(db, viewerId, cand.id)) continue;

    if (!options?.includePassed) {
      const existingLike = db
        .prepare("SELECT status FROM likes WHERE sender_id = ? AND receiver_id = ?")
        .get(viewerId, cand.id) as { status: string } | undefined;
      if (existingLike) continue;
    }

    const card = buildPublicProfileCard(db, cand.id, viewerId, weights);
    if (!card || !card.compatibility) continue;
    if (card.compatibility.hasDealbreaker) continue;
    if (options?.minScore && card.compatibility.mutualScore < options.minScore) continue;
    if (options?.maxDistanceKm && card.distanceKm > options.maxDistanceKm) continue;
    if (options?.goalFilter && card.relationshipGoal !== options.goalFilter) continue;

    results.push(card);
  }

  results.sort((a, b) => {
    const scoreDiff = (b.compatibility?.mutualScore ?? 0) - (a.compatibility?.mutualScore ?? 0);
    if (scoreDiff !== 0) return scoreDiff;
    return b.completenessScore - a.completenessScore;
  });

  return results;
}

export function writeAuditLog(
  db: DatabaseSync,
  actorId: string,
  action: string,
  targetType: string,
  targetId: string | null,
  metadata: Record<string, unknown> = {}
): void {
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, action, target_type, target_id, metadata, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(generateId("aud"), actorId, action, targetType, targetId, JSON.stringify(metadata), new Date().toISOString());
}

export function exportUserGdprData(db: DatabaseSync, userId: string): Record<string, unknown> {
  const user = db
    .prepare("SELECT id, email, phone, birth_date, age_verified, status, created_at FROM users WHERE id = ?")
    .get(userId);
  const profile = db.prepare("SELECT * FROM user_profiles WHERE user_id = ?").get(userId);
  const physical = db.prepare("SELECT * FROM physical_attributes WHERE user_id = ?").get(userId);
  const professional = db.prepare("SELECT * FROM professional_profiles WHERE user_id = ?").get(userId);
  const financial = db.prepare("SELECT * FROM financial_profiles WHERE user_id = ?").get(userId);
  const lifestyle = db.prepare("SELECT * FROM lifestyle_profiles WHERE user_id = ?").get(userId);
  const intentions = db.prepare("SELECT * FROM relationship_intentions WHERE user_id = ?").get(userId);
  const intimacyRow = db
    .prepare("SELECT encrypted_payload, share_scope, updated_at FROM intimacy_preferences WHERE user_id = ?")
    .get(userId) as { encrypted_payload: string; share_scope: string; updated_at: string } | undefined;
  const search = db.prepare("SELECT * FROM search_preferences WHERE user_id = ?").get(userId);
  const rules = db.prepare("SELECT * FROM preference_rules WHERE user_id = ?").all(userId);
  const consents = db.prepare("SELECT * FROM user_consents WHERE user_id = ?").all(userId);
  const privacy = db.prepare("SELECT * FROM privacy_settings WHERE user_id = ?").get(userId);
  const subscriptions = db.prepare("SELECT * FROM subscriptions WHERE user_id = ?").all(userId);
  const payments = db.prepare("SELECT * FROM payments WHERE user_id = ?").all(userId);

  writeAuditLog(db, userId, "GDPR_DATA_EXPORT", "USER", userId);

  return {
    exportedAt: new Date().toISOString(),
    user,
    profile,
    physical,
    professional,
    financial,
    lifestyle,
    intentions,
    intimacyPreferences: intimacyRow
      ? {
          shareScope: intimacyRow.share_scope,
          updatedAt: intimacyRow.updated_at,
          decryptedValues: decryptSensitiveJson(intimacyRow.encrypted_payload),
        }
      : null,
    searchPreferences: search,
    preferenceRules: rules,
    consents,
    privacySettings: privacy,
    subscriptions,
    payments,
  };
}

export function deleteUserAccountCascade(db: DatabaseSync, userId: string): void {
  writeAuditLog(db, userId, "ACCOUNT_DELETED_GDPR", "USER", userId);
  db.prepare("DELETE FROM users WHERE id = ?").run(userId);
}
