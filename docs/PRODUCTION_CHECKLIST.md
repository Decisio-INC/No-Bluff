# Checklist de mise en production — NO BLUFF (8 couches)

1. **Base de données PostgreSQL + PostGIS (Couche 8 — Fiabilité)** :
   - Appliquer `db/migrations/001_init_postgres.sql` sur l'instance PostgreSQL managée (région UE pour conformité RGPD).
   - Activer les sauvegardes automatiques chiffrées quotidiennes (PITR) et planifier un test de restauration mensuel en environnement de préproduction.
   - Mettre en place une rotation trimestrielle des secrets (`AUTH_SECRET`, `INTIMACY_ENCRYPTION_KEY`) avec clé de déchiffrement secondaire durant la transition.

2. **Monitoring, Préproduction & Rollback (Couche 8 — Fiabilité)** :
   - Surveiller `GET /api/health` toutes les 60 secondes (code 200, temps de réponse < 500 ms, alerte multi-régions).
   - Valider chaque changement via une Preview Deployment Vercel isolée avant promotion en production.
   - En cas de régression critique en production, exécuter un *Instant Rollback* sur le déploiement sain précédent dans Vercel (`Deployments -> Promote / Instant Rollback`).

3. **Paiements Stripe & Stores (Couche 5 & 7)** :
   - Renseigner `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` dans l'environnement serveur.
   - Pointer le webhook Stripe vers `POST /api/billing/webhook` (signature HMAC-SHA256 vérifiée).

4. **Vérification d'identité, Sécurité & Anti-spam (Couche 5 — Confiance)** :
   - Brancher le prestataire KYC/Liveness choisi (ex. Onfido / Veriff / Stripe Identity) sur `POST /api/safety` sans stocker les justificatifs bruts dans la base profil.
   - Vérifier les en-têtes HTTP de production (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `Referrer-Policy`) et l'authentification SPF/DKIM/DMARC du domaine d'envoi e-mail transactionnel.
   - Conserver le rate limiting serveur sur `/api/auth/login` et `/api/waitlist` ainsi que le champ honeypot anti-bot.

5. **Médias & CDN privés (Couche 3 — Vitesse & CWV)** :
   - Configurer un bucket privé Cloudflare R2 ou AWS S3 avec URLs signées et modération préalable.
   - Conserver la diffusion AVIF/WebP via `next/image` et la feuille d'image OG dynamique `/opengraph-image`.

6. **SEO & Indexation (Couche 1 & 2)** :
   - Vérifier `GET /robots.txt`, `GET /sitemap.xml` et la directive `noindex` sur `/app/*` et `/auth`.
   - Maintenir à jour le bloc JSON-LD `Schema.org` (`Organization`, `SoftwareApplication`, `FAQPage`) sur la page d'accueil.

7. **Conformité RGPD & CMP stricte (Couche 6 — Conformité)** :
   - Valider l'Analyse d'Impact relative à la Protection des Données (AIPD) pour les données particulières (Art. 9 RGPD — préférences intimes).
   - Vérifier que les pages `/mentions-legales`, `/confidentialite` et `/cgu` contiennent l'identité définitive de l'éditeur, de l'hébergeur et du DPO avant lancement commercial.
   - Contrôler que `POST /api/analytics` n'est jamais déclenché sans consentement explicite via le bandeau CMP (`nobluff_cookie_consent_v1`).
