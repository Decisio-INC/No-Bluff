import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

let dbInstance: DatabaseSync | null = null;
let initializedPath: string | null = null;

export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- 1. User
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  password_hash TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  age_verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | SUSPENDED | BANNED | DELETED
  is_paused INTEGER NOT NULL DEFAULT 0,
  invisible_mode INTEGER NOT NULL DEFAULT 0,
  last_active_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  user_agent TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS revoked_sessions (
  token_hash TEXT PRIMARY KEY,
  revoked_at TEXT NOT NULL
);

-- 2. UserProfile
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  gender TEXT NOT NULL,
  seeking_genders TEXT NOT NULL, -- JSON array
  sexual_orientation TEXT,
  orientation_visibility TEXT NOT NULL DEFAULT 'PRIVATE',
  city TEXT NOT NULL,
  approximate_area TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  languages TEXT NOT NULL DEFAULT '["Français"]', -- JSON array
  marital_status TEXT,
  has_children TEXT,
  wants_children TEXT,
  education_level TEXT,
  religion TEXT,
  values_list TEXT NOT NULL DEFAULT '[]', -- JSON array
  interests_list TEXT NOT NULL DEFAULT '[]', -- JSON array
  personality_traits TEXT NOT NULL DEFAULT '[]', -- JSON array
  ethnic_origin TEXT,
  racial_origin TEXT,
  cultural_background TEXT,
  political_orientation TEXT,
  availability TEXT,
  bio TEXT,
  completeness_score INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- 3. PhysicalAttributes
CREATE TABLE IF NOT EXISTS physical_attributes (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  height_cm INTEGER,
  weight_kg INTEGER,
  chest_cm INTEGER,
  bra_cup TEXT,
  waist_cm INTEGER,
  hips_cm INTEGER,
  body_type TEXT,
  silhouette TEXT,
  musculature TEXT,
  abs_visibility TEXT,
  sport_level TEXT,
  fitness_condition TEXT,
  beard TEXT,
  hair_loss TEXT,
  hair_description TEXT,
  eye_color TEXT,
  visibility_map TEXT NOT NULL DEFAULT '{}', -- JSON field -> VisibilityLevel
  updated_at TEXT NOT NULL
);

-- 4. ProfessionalProfile
CREATE TABLE IF NOT EXISTS professional_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  profession TEXT,
  sector TEXT,
  employment_status TEXT,
  seniority_years INTEGER,
  responsibility_level TEXT,
  career_stability TEXT,
  career_ambition TEXT,
  entrepreneurial_project TEXT,
  verification_status TEXT NOT NULL DEFAULT 'DECLARED',
  visibility TEXT NOT NULL DEFAULT 'PUBLIC',
  updated_at TEXT NOT NULL
);

-- 5. FinancialProfile
CREATE TABLE IF NOT EXISTS financial_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  monthly_net_income INTEGER,
  annual_net_income INTEGER,
  income_bracket TEXT,
  housing_status TEXT, -- PROPRIETAIRE | LOCATAIRE | HEBERGE | AUTRE | UNDISCLOSED
  property_count INTEGER,
  declared_assets_bracket TEXT,
  financial_stability TEXT,
  financial_goals TEXT,
  declaration_status TEXT NOT NULL DEFAULT 'DECLARED', -- Toujours explicite
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED',
  visibility TEXT NOT NULL DEFAULT 'PRIVATE',
  updated_at TEXT NOT NULL
);

-- 6. LifestyleProfile
CREATE TABLE IF NOT EXISTS lifestyle_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  tobacco TEXT,
  alcohol TEXT,
  sport_frequency TEXT,
  going_out_frequency TEXT,
  travel_frequency TEXT,
  diet TEXT,
  pets TEXT,
  sleep_rhythm TEXT,
  social_life TEXT,
  work_life_balance TEXT,
  money_relationship TEXT,
  vacation_style TEXT,
  autonomy_level TEXT,
  visibility TEXT NOT NULL DEFAULT 'PUBLIC',
  updated_at TEXT NOT NULL
);

-- 7. RelationshipIntentions
CREATE TABLE IF NOT EXISTS relationship_intentions (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  primary_goal TEXT NOT NULL, -- LIGHT | STEADY | MARRIAGE_FAMILY
  secondary_goal TEXT, -- NULL | LIGHT | STEADY | MARRIAGE_FAMILY
  exclusivity TEXT NOT NULL, -- EXCLUSIVE | NON_EXCLUSIVE | OPEN_TO_DISCUSS
  marriage_view TEXT,
  family_project TEXT,
  desired_pace TEXT,
  communication_frequency TEXT,
  geo_proximity_importance TEXT,
  visibility TEXT NOT NULL DEFAULT 'PUBLIC',
  updated_at TEXT NOT NULL
);

-- 8. IntimacyPreferences (isolé & chiffré applicativement)
CREATE TABLE IF NOT EXISTS intimacy_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  encrypted_payload TEXT NOT NULL,
  share_scope TEXT NOT NULL DEFAULT 'PRIVATE', -- PRIVATE | MATCH_EXPLICIT | MUTUAL_COMPATIBILITY_ONLY
  consent_acknowledged INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- 9. SearchPreferences
CREATE TABLE IF NOT EXISTS search_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  seeking_genders TEXT NOT NULL DEFAULT '[]',
  min_age INTEGER NOT NULL DEFAULT 22,
  max_age INTEGER NOT NULL DEFAULT 45,
  max_distance_km INTEGER NOT NULL DEFAULT 50,
  min_height_cm INTEGER,
  max_height_cm INTEGER,
  desired_goals TEXT NOT NULL DEFAULT '[]',
  desired_exclusivity TEXT,
  desired_wants_children TEXT,
  min_income_bracket TEXT,
  ignore_income INTEGER NOT NULL DEFAULT 1,
  desired_tobacco TEXT,
  desired_sport TEXT,
  desired_body_types TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

-- 10. PreferenceRules (niveaux d'importance & dealbreakers)
CREATE TABLE IF NOT EXISTS preference_rules (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dimension TEXT NOT NULL,
  criterion_key TEXT NOT NULL,
  expected_value TEXT NOT NULL,
  importance TEXT NOT NULL DEFAULT 'PREFERRED', -- NONE | WISHED | PREFERRED | IMPORTANT | DEALBREAKER
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, criterion_key)
);

-- 11. ProfileMedia
CREATE TABLE IF NOT EXISTS profile_media (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'PHOTO', -- PHOTO | VIDEO | AUDIO
  is_primary INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  prompt_id TEXT,
  caption TEXT,
  moderation_status TEXT NOT NULL DEFAULT 'APPROVED',
  created_at TEXT NOT NULL
);

-- 12. Prompts
CREATE TABLE IF NOT EXISTS prompts (
  id TEXT PRIMARY KEY,
  theme TEXT NOT NULL,
  question TEXT NOT NULL,
  is_adult_private INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

-- 13. PromptAnswers
CREATE TABLE IF NOT EXISTS prompt_answers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt_id TEXT NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
  answer_text TEXT,
  audio_url TEXT,
  video_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  endorsed_by TEXT,
  endorsement_approved INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- 14. Likes
CREATE TABLE IF NOT EXISTS likes (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL DEFAULT 'PROFILE', -- PHOTO | PROMPT | ATTRIBUTE | PROFILE
  target_ref_id TEXT,
  is_super_like INTEGER NOT NULL DEFAULT 0, -- Coup de coeur
  status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING | ACCEPTED | DECLINED | PASSED
  created_at TEXT NOT NULL,
  UNIQUE(sender_id, receiver_id)
);

-- 15. Comments
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  like_id TEXT NOT NULL REFERENCES likes(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  moderation_flag TEXT NOT NULL DEFAULT 'CLEAN', -- CLEAN | FLAGGED | BLOCKED
  created_at TEXT NOT NULL
);

-- 16. Matches
CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  user_a_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mutual_score INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | UNMATCHED
  intimacy_shared_by_a INTEGER NOT NULL DEFAULT 0,
  intimacy_shared_by_b INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE(user_a_id, user_b_id)
);

-- 17. Conversations
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
  last_message_at TEXT,
  created_at TEXT NOT NULL
);

-- 18. Messages
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'TEXT', -- TEXT | AUDIO | IMAGE | ICEBREAKER
  reply_to_id TEXT,
  reaction TEXT,
  read_at TEXT,
  deleted_for_sender INTEGER NOT NULL DEFAULT 0,
  deleted_for_receiver INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- 19. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link_url TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- 20. VerificationRecords
CREATE TABLE IF NOT EXISTS verification_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  verification_type TEXT NOT NULL, -- EMAIL | PHONE | SELFIE | IDENTITY | PROFESSIONAL | FINANCIAL
  status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING | VERIFIED | REJECTED
  provider_name TEXT NOT NULL DEFAULT 'internal',
  verified_at TEXT,
  created_at TEXT NOT NULL
);

-- 21. Reports
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reported_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL, -- PROFILE | MESSAGE | PHOTO
  target_id TEXT,
  reason TEXT NOT NULL,
  details TEXT,
  priority TEXT NOT NULL DEFAULT 'NORMAL', -- LOW | NORMAL | HIGH | CRITICAL
  status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN | IN_REVIEW | RESOLVED | DISMISSED
  resolution_note TEXT,
  reviewed_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 22. Blocks
CREATE TABLE IF NOT EXISTS blocks (
  id TEXT PRIMARY KEY,
  blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(blocker_id, blocked_id)
);

-- 23. Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'FREE', -- FREE | PREMIUM | GOLD
  billing_cycle TEXT NOT NULL DEFAULT 'MONTHLY', -- MONTHLY | QUARTERLY | ANNUAL
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | CANCELED | PAST_DUE
  stripe_subscription_id TEXT,
  current_period_end TEXT,
  daily_likes_limit INTEGER NOT NULL DEFAULT 10,
  super_likes_balance INTEGER NOT NULL DEFAULT 1,
  boosts_balance INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- 24. Payments
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EUR',
  kind TEXT NOT NULL, -- SUBSCRIPTION | BOOST_PACK | COUP_DE_COEUR_PACK
  status TEXT NOT NULL DEFAULT 'SUCCEEDED',
  provider_ref TEXT,
  invoice_number TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- 25. Boosts
CREATE TABLE IF NOT EXISTS boosts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1
);

-- 26. FeaturedInterests (Coups de coeur & Compatibilités remarquables)
CREATE TABLE IF NOT EXISTS featured_interests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  featured_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, -- STANDOUT | COUP_DE_COEUR
  mutual_score INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

-- 27. UserConsents
CREATE TABLE IF NOT EXISTS user_consents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL, -- TERMS | PRIVACY_CORE | INTIMACY_DATA | AI_ASSISTANT | MARKETING
  granted INTEGER NOT NULL DEFAULT 0,
  policy_version TEXT NOT NULL DEFAULT '2026-12',
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, consent_type)
);

-- 28. PrivacySettings
CREATE TABLE IF NOT EXISTS privacy_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  show_exact_city INTEGER NOT NULL DEFAULT 1,
  show_profession INTEGER NOT NULL DEFAULT 1,
  show_financial_bracket INTEGER NOT NULL DEFAULT 0,
  show_physical_measurements INTEGER NOT NULL DEFAULT 0,
  read_receipts_enabled INTEGER NOT NULL DEFAULT 1,
  typing_indicator_enabled INTEGER NOT NULL DEFAULT 1,
  quiet_hours_start TEXT,
  quiet_hours_end TEXT,
  reduce_motion INTEGER NOT NULL DEFAULT 0,
  blocked_keywords TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

-- 29. AdminRoles
CREATE TABLE IF NOT EXISTS admin_roles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'MODERATOR', -- MODERATOR | ADMIN | SUPER_ADMIN
  granted_by TEXT,
  created_at TEXT NOT NULL
);

-- 30. AuditLogs
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

-- 31. RecommendationEvents
CREATE TABLE IF NOT EXISTS recommendation_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL, -- IMPRESSION | PASS | UNDO | LIKE | SUPER_LIKE | MATCH
  mutual_score INTEGER,
  created_at TEXT NOT NULL
);

-- Tables support : pondérations configurables, avis d'un proche, liste d'attente
CREATE TABLE IF NOT EXISTS matching_configs (
  id TEXT PRIMARY KEY,
  weights_json TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS close_endorsements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  relationship_label TEXT NOT NULL,
  content TEXT NOT NULL,
  approved_by_owner INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS waitlist_entries (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  city TEXT,
  age_range TEXT,
  utm_source TEXT,
  utm_campaign TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  path TEXT NOT NULL,
  utm_source TEXT,
  utm_campaign TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_likes_receiver ON likes(receiver_id, status);
CREATE INDEX IF NOT EXISTS idx_matches_users ON matches(user_a_id, user_b_id);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, priority);
CREATE INDEX IF NOT EXISTS idx_rec_events_user ON recommendation_events(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_event ON analytics_events(event_name, created_at);
`;

export function getDb(customPath?: string): DatabaseSync {
  const defaultPath = process.env.VERCEL
    ? path.join(os.tmpdir(), "no-bluff.db")
    : path.join(process.cwd(), "data", "no-bluff.db");

  const targetPath = customPath || process.env.DATABASE_FILE || defaultPath;

  if (dbInstance && (initializedPath === targetPath || (initializedPath === ":memory:" && !customPath))) {
    return dbInstance;
  }

  if (targetPath !== ":memory:") {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(targetPath);
  db.exec(SCHEMA_SQL);
  // Safe additive column migration for existing local SQLite files
  for (const stmt of [
    "ALTER TABLE waitlist_entries ADD COLUMN utm_source TEXT",
    "ALTER TABLE waitlist_entries ADD COLUMN utm_campaign TEXT",
    "ALTER TABLE user_profiles ADD COLUMN ethnic_origin TEXT",
    "ALTER TABLE user_profiles ADD COLUMN racial_origin TEXT",
    "ALTER TABLE user_profiles ADD COLUMN cultural_background TEXT",
    "ALTER TABLE user_profiles ADD COLUMN political_orientation TEXT",
    "ALTER TABLE relationship_intentions ADD COLUMN secondary_goal TEXT",
  ]) {
    try {
      db.exec(stmt);
    } catch {
      // Column already exists
    }
  }
  dbInstance = db;
  initializedPath = targetPath;
  return db;
}

export function resetDbForTests(db: DatabaseSync): void {
  dbInstance = db;
  initializedPath = ":memory:";
  db.exec(SCHEMA_SQL);
}
