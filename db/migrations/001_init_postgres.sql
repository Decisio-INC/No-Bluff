-- NO BLUFF — Migration 001 : Schéma PostgreSQL + PostGIS complet (31 entités)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 1. User
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  password_hash TEXT NOT NULL,
  birth_date DATE NOT NULL,
  age_verified BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  is_paused BOOLEAN NOT NULL DEFAULT FALSE,
  invisible_mode BOOLEAN NOT NULL DEFAULT FALSE,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. UserProfile (géolocalisation PostGIS)
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  gender TEXT NOT NULL,
  seeking_genders JSONB NOT NULL DEFAULT '[]'::jsonb,
  sexual_orientation TEXT,
  orientation_visibility TEXT NOT NULL DEFAULT 'PRIVATE',
  city TEXT NOT NULL,
  approximate_area TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326),
  languages JSONB NOT NULL DEFAULT '["Français"]'::jsonb,
  marital_status TEXT,
  has_children TEXT,
  wants_children TEXT,
  education_level TEXT,
  religion TEXT,
  values_list JSONB NOT NULL DEFAULT '[]'::jsonb,
  interests_list JSONB NOT NULL DEFAULT '[]'::jsonb,
  personality_traits JSONB NOT NULL DEFAULT '[]'::jsonb,
  availability TEXT,
  bio TEXT,
  completeness_score INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_user_profiles_geo ON user_profiles USING GIST (location);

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
  visibility_map JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. FinancialProfile
CREATE TABLE IF NOT EXISTS financial_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  monthly_net_income INTEGER,
  annual_net_income INTEGER,
  income_bracket TEXT,
  housing_status TEXT,
  property_count INTEGER,
  declared_assets_bracket TEXT,
  financial_stability TEXT,
  financial_goals TEXT,
  declaration_status TEXT NOT NULL DEFAULT 'DECLARED',
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED',
  visibility TEXT NOT NULL DEFAULT 'PRIVATE',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. RelationshipIntentions
CREATE TABLE IF NOT EXISTS relationship_intentions (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  primary_goal TEXT NOT NULL,
  exclusivity TEXT NOT NULL,
  marriage_view TEXT,
  family_project TEXT,
  desired_pace TEXT,
  communication_frequency TEXT,
  geo_proximity_importance TEXT,
  visibility TEXT NOT NULL DEFAULT 'PUBLIC',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. IntimacyPreferences (isolé & chiffré applicativement AES-256-GCM)
CREATE TABLE IF NOT EXISTS intimacy_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  encrypted_payload TEXT NOT NULL,
  share_scope TEXT NOT NULL DEFAULT 'PRIVATE',
  consent_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. SearchPreferences
CREATE TABLE IF NOT EXISTS search_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  seeking_genders JSONB NOT NULL DEFAULT '[]'::jsonb,
  min_age INTEGER NOT NULL DEFAULT 22,
  max_age INTEGER NOT NULL DEFAULT 45,
  max_distance_km INTEGER NOT NULL DEFAULT 50,
  min_height_cm INTEGER,
  max_height_cm INTEGER,
  desired_goals JSONB NOT NULL DEFAULT '[]'::jsonb,
  desired_exclusivity TEXT,
  desired_wants_children TEXT,
  min_income_bracket TEXT,
  ignore_income BOOLEAN NOT NULL DEFAULT TRUE,
  desired_tobacco TEXT,
  desired_sport TEXT,
  desired_body_types JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. PreferenceRules
CREATE TABLE IF NOT EXISTS preference_rules (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dimension TEXT NOT NULL,
  criterion_key TEXT NOT NULL,
  expected_value TEXT NOT NULL,
  importance TEXT NOT NULL DEFAULT 'PREFERRED',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, criterion_key)
);

-- 11. ProfileMedia
CREATE TABLE IF NOT EXISTS profile_media (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'PHOTO',
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  prompt_id TEXT,
  caption TEXT,
  moderation_status TEXT NOT NULL DEFAULT 'APPROVED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Prompts & 13. PromptAnswers
CREATE TABLE IF NOT EXISTS prompts (
  id TEXT PRIMARY KEY,
  theme TEXT NOT NULL,
  question TEXT NOT NULL,
  is_adult_private BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS prompt_answers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt_id TEXT NOT NULL REFERENCES prompts(id) ON DELETE CASCADE,
  answer_text TEXT,
  audio_url TEXT,
  video_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Likes & 15. Comments
CREATE TABLE IF NOT EXISTS likes (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL DEFAULT 'PROFILE',
  target_ref_id TEXT,
  is_super_like BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(sender_id, receiver_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  like_id TEXT NOT NULL REFERENCES likes(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  moderation_flag TEXT NOT NULL DEFAULT 'CLEAN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Matches, 17. Conversations, 18. Messages, 19. Notifications
CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  user_a_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mutual_score INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_a_id, user_b_id)
);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'TEXT',
  reply_to_id TEXT,
  reaction TEXT,
  read_at TIMESTAMPTZ,
  deleted_for_sender BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_for_receiver BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. VerificationRecords, 21. Reports, 22. Blocks
CREATE TABLE IF NOT EXISTS verification_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  verification_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  provider_name TEXT NOT NULL DEFAULT 'internal',
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reported_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL,
  target_id TEXT,
  reason TEXT NOT NULL,
  details TEXT,
  priority TEXT NOT NULL DEFAULT 'NORMAL',
  status TEXT NOT NULL DEFAULT 'OPEN',
  resolution_note TEXT,
  reviewed_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blocks (
  id TEXT PRIMARY KEY,
  blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(blocker_id, blocked_id)
);

-- 23. Subscriptions, 24. Payments, 25. Boosts, 26. FeaturedInterests
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'FREE',
  billing_cycle TEXT NOT NULL DEFAULT 'MONTHLY',
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  stripe_subscription_id TEXT,
  current_period_end TIMESTAMPTZ,
  daily_likes_limit INTEGER NOT NULL DEFAULT 10,
  super_likes_balance INTEGER NOT NULL DEFAULT 1,
  boosts_balance INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EUR',
  kind TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SUCCEEDED',
  provider_ref TEXT,
  invoice_number TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS boosts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS featured_interests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  featured_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  mutual_score INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 27. UserConsents, 28. PrivacySettings, 29. AdminRoles, 30. AuditLogs, 31. RecommendationEvents
CREATE TABLE IF NOT EXISTS user_consents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,
  granted BOOLEAN NOT NULL DEFAULT FALSE,
  policy_version TEXT NOT NULL DEFAULT '2026-12',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, consent_type)
);

CREATE TABLE IF NOT EXISTS privacy_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  show_exact_city BOOLEAN NOT NULL DEFAULT TRUE,
  show_profession BOOLEAN NOT NULL DEFAULT TRUE,
  show_financial_bracket BOOLEAN NOT NULL DEFAULT FALSE,
  show_physical_measurements BOOLEAN NOT NULL DEFAULT FALSE,
  read_receipts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  typing_indicator_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  quiet_hours_start TEXT,
  quiet_hours_end TEXT,
  reduce_motion BOOLEAN NOT NULL DEFAULT FALSE,
  blocked_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_roles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'MODERATOR',
  granted_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recommendation_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  mutual_score INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matching_configs (
  id TEXT PRIMARY KEY,
  weights_json JSONB NOT NULL,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS close_endorsements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  relationship_label TEXT NOT NULL,
  content TEXT NOT NULL,
  approved_by_owner BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS waitlist_entries (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  city TEXT,
  age_range TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
