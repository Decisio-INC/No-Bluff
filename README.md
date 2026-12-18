# NO BLUFF — *CARTE SUR TABLE.*

Application de rencontre complète, structurée et persistante fondée sur la transparence des attentes et la compatibilité réciproque.

## Architecture Technique

- **Frontend & Back-office** : Next.js (App Router) + TypeScript + Tailwind CSS v4 (`Manrope` & `Inter`, charte `#151515`, `#F8F7F4`, `#292929`, `#F16C4B`, `#D9C6AC`).
- **Base de données** : 31 entités relationnelles normalisées via SQLite natif Node 24 (`node:sqlite`, fichier `./data/no-bluff.db`) et schéma cible PostgreSQL + PostGIS documenté dans `db/schema.postgres.sql`.
- **Sécurité & RGPD** :
  - Sessions signées HMAC-SHA256 en cookies `HttpOnly`, mots de passe hachés via `scrypt`.
  - Module `intimacy_preferences` chiffré au niveau applicatif en AES-256-GCM, privé par défaut.
  - Contrôle de majorité (18+), séparation stricte déclaratif vs vérifié, export JSON RGPD et suppression en cascade.
- **Passerelle IA 4 couches (Optionnelle / Free Tier)** :
  - Modération déterministe instantanée + routage optionnel vers **9Router / LiteLLM**, **Groq Free Tier** et **Google AI Studio Free Tier** avec fallback déterministe garanti sans clé externe.

## Installation & Lancement

```bash
npm install
npm run dev
```

Ouvrir `http://localhost:3000`.

### Comptes de démonstration fictifs (mot de passe : `NoBluffDemo2026!`)
- `camille@demo.nobluff.fr` (Relation sérieuse · Premium)
- `lucas@demo.nobluff.fr` (Relation sérieuse · Gold)
- `ines@demo.nobluff.fr` (Relation non exclusive · Gratuit)
- `admin@nobluff.fr` (Back-office Administrateur & Modération)

## Vérification & Tests

```bash
npm run typecheck
npm test
npm run build
```
