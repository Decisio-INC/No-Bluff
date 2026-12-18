# Checklist de mise en production — NO BLUFF

1. **Base de données PostgreSQL + PostGIS** :
   - Appliquer `db/migrations/001_init_postgres.sql` sur l'instance PostgreSQL managée (région UE pour RGPD).
   - Configurer les sauvegardes automatiques chiffrées et la rotation des secrets (`AUTH_SECRET`, `INTIMACY_ENCRYPTION_KEY`).
2. **Paiements Stripe & Stores** :
   - Renseigner `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` dans l'environnement serveur.
   - Pointer le webhook Stripe vers `POST /api/billing/webhook` (signature HMAC-SHA256 vérifiée).
3. **Vérification d'identité & Selfie Liveness** :
   - Brancher le prestataire KYC/Liveness choisi (ex. Onfido / Veriff / Stripe Identity) sur `POST /api/safety` sans stocker les justificatifs bruts dans la base profil.
4. **Médias & CDN privés** :
   - Configurer un bucket privé Cloudflare R2 ou AWS S3 avec URLs signées et modération préalable.
5. **Conformité RGPD (obligatoire avant ouverture publique)** :
   - Valider l'Analyse d'Impact relative à la Protection des Données (AIPD) pour les données particulières (Art. 9 RGPD — préférences intimes).
   - Activer le suivi d'erreurs (Sentry sans PII) et le monitoring de l'endpoint `GET /api/health`.
