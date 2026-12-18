-- NO BLUFF — Schéma PostgreSQL + PostGIS de production (31 entités)
-- Ce fichier documente le schéma relationnel cible pour le déploiement PostgreSQL managé / Kubernetes.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Les 31 tables relationnelles (alignées sur src/lib/db/schema.ts) :
-- 1. users (avec birth_date, age_verified, status, is_paused, invisible_mode)
-- 2. user_profiles (avec geography(Point, 4326) en production PostGIS)
-- 3. physical_attributes (avec visibility_map JSONB par champ)
-- 4. professional_profiles (avec verification_status distinct de la déclaration)
-- 5. financial_profiles (avec declaration_status & verification_status séparés)
-- 6. lifestyle_profiles
-- 7. relationship_intentions
-- 8. intimacy_preferences (isolé, chiffré applicativement AES-256-GCM, share_scope strict)
-- 9. search_preferences
-- 10. preference_rules (NONE | WISHED | PREFERRED | IMPORTANT | DEALBREAKER)
-- 11. profile_media
-- 12. prompts
-- 13. prompt_answers
-- 14. likes
-- 15. comments (modérés)
-- 16. matches
-- 17. conversations
-- 18. messages
-- 19. notifications
-- 20. verification_records
-- 21. reports
-- 22. blocks
-- 23. subscriptions
-- 24. payments
-- 25. boosts
-- 26. featured_interests
-- 27. user_consents
-- 28. privacy_settings
-- 29. admin_roles
-- 30. audit_logs
-- 31. recommendation_events
