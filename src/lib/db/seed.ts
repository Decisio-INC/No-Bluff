import { DatabaseSync } from "node:sqlite";
import { encryptSensitiveJson, generateId, hashPassword } from "@/lib/security/crypto";
import { DEFAULT_MATCHING_WEIGHTS } from "@/lib/types";

export const PROMPT_CATALOG = [
  { id: "p_detail", theme: "Personnalité", question: "Le détail qui me caractérise le mieux…", adult: 0 },
  { id: "p_relation", theme: "Couple", question: "Ma définition d'une relation réussie…", adult: 0 },
  { id: "p_non_neg", theme: "Valeurs", question: "Ce que je ne négocierai jamais dans une relation…", adult: 0 },
  { id: "p_dimanche", theme: "Quotidien", question: "Le dimanche idéal pour moi…", adult: 0 },
  { id: "p_construire", theme: "Projets", question: "Une chose que j'aimerais construire à deux…", adult: 0 },
  { id: "p_rire", theme: "Humour", question: "Ce qui me fait immédiatement rire…", adult: 0 },
  { id: "p_argent", theme: "Mode de vie", question: "Mon rapport à l'argent…", adult: 0 },
  { id: "p_attends", theme: "Relations", question: "Ce que j'attends réellement d'un partenaire…", adult: 0 },
  { id: "p_projet", theme: "Ambition", question: "Mon plus grand projet personnel…", adult: 0 },
  { id: "p_clarifier", theme: "Transparence", question: "Une chose que je préfère clarifier dès le départ…", adult: 0 },
  { id: "p_intime", theme: "Intimité", question: "Ce dont j'ai besoin pour me sentir en confiance dans l'intimité…", adult: 1 },
];

function makeAvatarSvgDataUri(initials: string, bg: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750" viewBox="0 0 600 750">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#111111"/>
      </linearGradient>
      <radialGradient id="halo" cx="50%" cy="38%" r="45%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="600" height="750" fill="url(#g)"/>
    <rect width="600" height="750" fill="url(#halo)"/>
    <!-- Silhouette éditoriale épurée -->
    <circle cx="300" cy="275" r="88" fill="#FFFFFF" fill-opacity="0.14"/>
    <path d="M140 690C140 535 210 455 300 455C390 455 460 535 460 690" fill="#FFFFFF" fill-opacity="0.12"/>
    <text x="300" y="295" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="68" fill="#FFFFFF" letter-spacing="4">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const DEMO_PHOTO_MAP: Record<string, string> = {
  usr_camille: "/images/profiles/camille.jpg",
  usr_lucas: "/images/profiles/lucas.jpg",
  usr_soren: "/images/profiles/soren.jpg",
  usr_ines: "/images/profiles/ines.jpg",
  usr_thomas: "/images/profiles/thomas.jpg",
  usr_marc: "/images/profiles/marc.jpg",
  usr_chloe: "/images/profiles/chloe.jpg",
  usr_julien: "/images/profiles/julien.jpg",
};

const DEMO_SECONDARY_PHOTO_MAP: Record<string, string> = {
  usr_camille: "/images/approach-courtyard.jpg",
  usr_lucas: "/images/hero-terrace.jpg",
  usr_soren: "/images/approach-courtyard.jpg",
  usr_ines: "/images/hero-terrace.jpg",
  usr_thomas: "/images/approach-courtyard.jpg",
  usr_marc: "/images/hero-terrace.jpg",
  usr_chloe: "/images/approach-courtyard.jpg",
  usr_julien: "/images/hero-terrace.jpg",
};

export function ensureSeeded(db: DatabaseSync): void {
  const countRow = db.prepare("SELECT COUNT(*) as c FROM prompts").get() as { c: number };
  if (countRow.c === 0) {
    const stmt = db.prepare(
      "INSERT INTO prompts (id, theme, question, is_adult_private, is_active) VALUES (?, ?, ?, ?, 1)"
    );
    for (const p of PROMPT_CATALOG) {
      stmt.run(p.id, p.theme, p.question, p.adult);
    }
  }

  const configRow = db.prepare("SELECT COUNT(*) as c FROM matching_configs").get() as { c: number };
  if (configRow.c === 0) {
    db.prepare(
      "INSERT INTO matching_configs (id, weights_json, updated_by, updated_at) VALUES (?, ?, ?, ?)"
    ).run("default", JSON.stringify(DEFAULT_MATCHING_WEIGHTS), "system", new Date().toISOString());
  }

  const userCount = db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number };
  const isFreshSeed = userCount.c === 0;
  if (!isFreshSeed) {
    // Mettre à jour les portraits démo vers les photos éditoriales si anciens SVG en base locale
    for (const [uid, photoPath] of Object.entries(DEMO_PHOTO_MAP)) {
      db.prepare(
        "UPDATE profile_media SET url = ? WHERE user_id = ? AND is_primary = 1 AND url LIKE 'data:image/svg+xml%'"
      ).run(photoPath, uid);
    }
    const chloeExists = db.prepare("SELECT 1 FROM users WHERE id = 'usr_chloe'").get();
    if (chloeExists) {
      db.prepare("UPDATE relationship_intentions SET primary_goal = 'STEADY', secondary_goal = COALESCE(secondary_goal, 'MARRIAGE_FAMILY') WHERE primary_goal IN ('SERIOUS', 'LONG_TERM_NO_MARRIAGE')").run();
      db.prepare("UPDATE relationship_intentions SET primary_goal = 'MARRIAGE_FAMILY', secondary_goal = COALESCE(secondary_goal, 'STEADY') WHERE primary_goal = 'MARRIAGE'").run();
      db.prepare("UPDATE relationship_intentions SET primary_goal = 'LIGHT' WHERE primary_goal IN ('NON_EXCLUSIVE', 'CASUAL', 'DISCOVERY', 'FRIENDSHIP')").run();
      db.prepare("UPDATE user_profiles SET wants_children = 'PEUT_ETRE' WHERE wants_children = 'INDECIS'").run();
      db.prepare("UPDATE user_profiles SET wants_children = 'JE_NE_SAIS_PAS' WHERE wants_children = 'UNDISCLOSED'").run();
      const defaults: Array<[string, string, string, string, string]> = [
        ["usr_camille", "Européenne", "Blanc / Caucasien", "Française / Européenne", "Centre"],
        ["usr_lucas", "Européenne", "Blanc / Caucasien", "Française / Européenne", "Écologiste"],
        ["usr_soren", "Européenne", "Non renseigné", "Méditerranéenne", "Libéral / Libertarien"],
        ["usr_ines", "Nord-Africaine / Maghrébine", "Maghrébin / Arabe", "Multiculturelle / Cosmopolite", "Gauche"],
        ["usr_thomas", "Européenne", "Blanc / Caucasien", "Française / Européenne", "Apolitique"],
        ["usr_marc", "Je préfère ne pas répondre", "Non renseigné", "Française / Européenne", "Apolitique"],
        ["usr_chloe", "Européenne", "Blanc / Caucasien", "Française / Européenne", "Centre"],
        ["usr_julien", "Métissée / Multiple", "Métis / Multiracial", "Multiculturelle / Cosmopolite", "Écologiste"],
        ["usr_admin", "Je préfère ne pas répondre", "Non renseigné", "Multiculturelle / Cosmopolite", "Apolitique"],
      ];
      for (const [uid, eth, rac, cult, pol] of defaults) {
        db.prepare(
          `UPDATE user_profiles
           SET ethnic_origin = COALESCE(ethnic_origin, ?),
               racial_origin = COALESCE(racial_origin, ?),
               cultural_background = COALESCE(cultural_background, ?),
               political_orientation = COALESCE(political_orientation, ?)
           WHERE user_id = ?`
        ).run(eth, rac, cult, pol, uid);
      }
      return;
    }
  }

  const now = new Date().toISOString();
  const demoPass = hashPassword("NoBluffDemo2026!");

  const demoUsers = [
    {
      id: "usr_camille",
      email: "camille@demo.nobluff.fr",
      birthDate: "1995-04-12",
      name: "Camille",
      gender: "Femme",
      seeking: ["Homme"],
      city: "Paris",
      area: "Paris 11e · Oberkampf",
      lat: 48.865,
      lon: 2.378,
      goal: "STEADY",
      secondaryGoal: "MARRIAGE_FAMILY" as string | null,
      ethnicOrigin: "Européenne",
      racialOrigin: "Blanc / Caucasien",
      culturalBackground: "Française / Européenne",
      politicalOrientation: "Centre",
      exclusivity: "EXCLUSIVE",
      wantsChildren: "OUI",
      hasChildren: "NON",
      height: 168,
      bodyType: "Athlétique",
      sportLevel: "Régulier (3-4x/sem)",
      profession: "Architecte d'intérieur",
      sector: "Architecture & Design",
      employmentStatus: "Indépendant",
      incomeBracket: "45k€ - 70k€",
      housingStatus: "LOCATAIRE",
      tobacco: "Non-fumeur",
      alcohol: "Occasionnel",
      sleep: "Couche-tôt",
      values: ["Transparence", "Autonomie", "Curiosité", "Fiabilité"],
      interests: ["Architecture", "Escalade", "Cinéma d'auteur", "Cuisine méditerranéenne"],
      traits: ["Directe", "Calme", "Organisée"],
      bio: "Profil de démonstration fictif. Je préfère poser les bases dès le début : je construis ma boîte, j'aime les échanges francs et je cherche une vraie complicité durable sur Paris.",
      completeness: 92,
      minAge: 28,
      maxAge: 39,
      maxDist: 35,
      minHeight: 175,
      maxHeight: 196,
      desiredGoals: ["SERIOUS", "MARRIAGE"],
      desiredExcl: "EXCLUSIVE",
      desiredChildren: "OUI",
      ignoreIncome: true,
      desiredTobacco: "Non-fumeur",
      initials: "CA",
      color: "#2B3A42",
      accent: "#F16C4B",
      plan: "PREMIUM",
      prompt1: { id: "p_clarifier", text: "Je cherche une relation exclusive à Paris avec un vrai projet de vie à moyen terme, pas de flou artistique." },
      prompt2: { id: "p_dimanche", text: "Café filtre à 9h, sortie escalade ou expo photo, et grand dîner cuisiné à deux le soir." },
      endorsedBy: { name: "Sarah (amie depuis 10 ans)", content: "Camille dit toujours ce qu'elle pense avec bienveillance. Fiable à 100 %." },
    },
    {
      id: "usr_lucas",
      email: "lucas@demo.nobluff.fr",
      birthDate: "1993-08-22",
      name: "Lucas",
      gender: "Homme",
      seeking: ["Femme"],
      city: "Paris",
      area: "Paris 9e · Pigalle",
      lat: 48.881,
      lon: 2.337,
      goal: "STEADY",
      secondaryGoal: "MARRIAGE_FAMILY" as string | null,
      ethnicOrigin: "Européenne",
      racialOrigin: "Blanc / Caucasien",
      culturalBackground: "Française / Européenne",
      politicalOrientation: "Écologiste",
      exclusivity: "EXCLUSIVE",
      wantsChildren: "OUI",
      hasChildren: "NON",
      height: 182,
      bodyType: "En V / Athlétique",
      sportLevel: "Régulier (3-4x/sem)",
      profession: "Product Lead Fintech",
      sector: "Tech & Produit",
      employmentStatus: "Salarié",
      incomeBracket: "70k€ - 110k€",
      housingStatus: "PROPRIETAIRE",
      tobacco: "Non-fumeur",
      alcohol: "Occasionnel",
      sleep: "Équilibré",
      values: ["Transparence", "Fiabilité", "Engagement", "Curiosité"],
      interests: ["Course à pied", "Architecture", "Gastronomie", "Voyages train"],
      traits: ["Direct", "Posé", "Structuré"],
      bio: "Profil de démonstration fictif. Fatigué des conversations sans intention. Je sais ce que je veux construire et je préfère qu'on soit alignés avant même le premier café.",
      completeness: 94,
      minAge: 26,
      maxAge: 36,
      maxDist: 30,
      minHeight: 160,
      maxHeight: 180,
      desiredGoals: ["SERIOUS", "MARRIAGE"],
      desiredExcl: "EXCLUSIVE",
      desiredChildren: "OUI",
      ignoreIncome: true,
      desiredTobacco: "Non-fumeur",
      initials: "LU",
      color: "#292929",
      accent: "#F16C4B",
      plan: "GOLD",
      prompt1: { id: "p_non_neg", text: "L'honnêteté sur les intentions et le respect du temps de chacun." },
      prompt2: { id: "p_construire", text: "Un équilibre entre nos carrières, des voyages hors saison et une vraie vie de famille." },
      endorsedBy: { name: "Antoine (frère)", content: "Posé, loyal et très clair dans ses choix de vie." },
    },
    {
      id: "usr_soren",
      email: "soren@demo.nobluff.fr",
      birthDate: "1991-02-05",
      name: "Soren",
      gender: "Homme",
      seeking: ["Femme"],
      city: "Paris",
      area: "Paris 16e · Passy",
      lat: 48.857,
      lon: 2.281,
      goal: "MARRIAGE_FAMILY",
      secondaryGoal: "STEADY" as string | null,
      ethnicOrigin: "Européenne",
      racialOrigin: "Non renseigné",
      culturalBackground: "Méditerranéenne",
      politicalOrientation: "Libéral / Libertarien",
      exclusivity: "EXCLUSIVE",
      wantsChildren: "OUI",
      hasChildren: "NON",
      height: 186,
      bodyType: "Elancé",
      sportLevel: "Modéré (1-2x/sem)",
      profession: "Directeur financier",
      sector: "Finance",
      employmentStatus: "Dirigeant",
      incomeBracket: "> 110k€",
      housingStatus: "PROPRIETAIRE",
      tobacco: "Non-fumeur",
      alcohol: "Occasionnel",
      sleep: "Couche-tôt",
      values: ["Stabilité", "Engagement", "Loyauté", "Famille"],
      interests: ["Voile", "Opéra", "Vins", "Tennis"],
      traits: ["Pragmatique", "Loyal", "Exigeant"],
      bio: "Profil de démonstration fictif. Situation stable, projets clairs : fonder une famille dans un cadre serein et transparent.",
      completeness: 89,
      minAge: 26,
      maxAge: 36,
      maxDist: 40,
      minHeight: 162,
      maxHeight: 182,
      desiredGoals: ["SERIOUS", "MARRIAGE"],
      desiredExcl: "EXCLUSIVE",
      desiredChildren: "OUI",
      ignoreIncome: false,
      desiredTobacco: "Non-fumeur",
      initials: "SO",
      color: "#1F2E28",
      accent: "#D9C6AC",
      plan: "PREMIUM",
      prompt1: { id: "p_argent", text: "Un outil de liberté et de sécurité à long terme, jamais un sujet tabou dans un couple." },
      prompt2: { id: "p_relation", text: "Deux personnes autonomes qui choisissent d'avancer dans la même direction." },
      endorsedBy: null,
    },
    {
      id: "usr_ines",
      email: "ines@demo.nobluff.fr",
      birthDate: "1997-11-18",
      name: "Inès",
      gender: "Femme",
      seeking: ["Homme", "Femme"],
      city: "Paris",
      area: "Paris 3e · Haut-Marais",
      lat: 48.864,
      lon: 2.362,
      goal: "LIGHT",
      secondaryGoal: null as string | null,
      ethnicOrigin: "Nord-Africaine / Maghrébine",
      racialOrigin: "Maghrébin / Arabe",
      culturalBackground: "Multiculturelle / Cosmopolite",
      politicalOrientation: "Gauche",
      exclusivity: "NON_EXCLUSIVE",
      wantsChildren: "NON",
      hasChildren: "NON",
      height: 171,
      bodyType: "Elancée",
      sportLevel: "Régulier (3-4x/sem)",
      profession: "Directrice artistique",
      sector: "Mode & Édition",
      employmentStatus: "Indépendant",
      incomeBracket: "45k€ - 70k€",
      housingStatus: "LOCATAIRE",
      tobacco: "Occasionnel",
      alcohol: "Social",
      sleep: "Couche-tard",
      values: ["Liberté", "Consentement", "Créativité", "Transparence"],
      interests: ["Photographie", "Musique électronique", "Cinéma d'auteur", "Design"],
      traits: ["Spontanée", "Franche", "Indépendante"],
      bio: "Profil de démonstration fictif. Relation non exclusive assumée, communication directe et respect strict des limites de chacun.",
      completeness: 86,
      minAge: 25,
      maxAge: 40,
      maxDist: 25,
      minHeight: null,
      maxHeight: null,
      desiredGoals: ["NON_EXCLUSIVE", "CASUAL", "DISCOVERY"],
      desiredExcl: "NON_EXCLUSIVE",
      desiredChildren: "NON",
      ignoreIncome: true,
      desiredTobacco: "Peu importe",
      initials: "IN",
      color: "#3E2623",
      accent: "#F16C4B",
      plan: "FREE",
      prompt1: { id: "p_clarifier", text: "Je ne cherche pas la monogamie : tout est dit ici pour éviter de faire perdre du temps à qui que ce soit." },
      prompt2: { id: "p_rire", text: "Les messages vocaux de 4 minutes qui partent d'une anecdote anodine." },
      endorsedBy: null,
    },
    {
      id: "usr_thomas",
      email: "thomas@demo.nobluff.fr",
      birthDate: "1988-06-30",
      name: "Thomas",
      gender: "Homme",
      seeking: ["Femme"],
      city: "Boulogne-Billancourt",
      area: "Boulogne Nord",
      lat: 48.842,
      lon: 2.24,
      goal: "STEADY",
      secondaryGoal: "MARRIAGE_FAMILY" as string | null,
      ethnicOrigin: "Européenne",
      racialOrigin: "Blanc / Caucasien",
      culturalBackground: "Française / Européenne",
      politicalOrientation: "Apolitique",
      exclusivity: "EXCLUSIVE",
      wantsChildren: "OUI",
      hasChildren: "NON",
      height: 179,
      bodyType: "Standard / Sportif",
      sportLevel: "Modéré (1-2x/sem)",
      profession: "Médecin généraliste",
      sector: "Santé",
      employmentStatus: "Libéral",
      incomeBracket: "70k€ - 110k€",
      housingStatus: "PROPRIETAIRE",
      tobacco: "Non-fumeur",
      alcohol: "Très rare",
      sleep: "Couche-tôt",
      values: ["Fiabilité", "Famille", "Bienveillance", "Transparence"],
      interests: ["Randonnée", "Lecture", "Cuisine méditerranéenne", "Piano"],
      traits: ["À l'écoute", "Stable", "Chaleureux"],
      bio: "Profil de démonstration fictif. Rythme soutenu la semaine, vrai besoin de sérénité et de simplicité à deux.",
      completeness: 84,
      minAge: 27,
      maxAge: 38,
      maxDist: 30,
      minHeight: null,
      maxHeight: null,
      desiredGoals: ["SERIOUS", "MARRIAGE"],
      desiredExcl: "EXCLUSIVE",
      desiredChildren: "OUI",
      ignoreIncome: true,
      desiredTobacco: "Non-fumeur",
      initials: "TH",
      color: "#22313F",
      accent: "#D9C6AC",
      plan: "FREE",
      prompt1: { id: "p_attends", text: "De la constance, de l'humour et l'envie sincère de construire un foyer." },
      prompt2: { id: "p_detail", text: "Je note toujours les petits restaurants que mes proches mentionnent pour les y emmener plus tard." },
      endorsedBy: null,
    },
    {
      id: "usr_marc",
      email: "marc@demo.nobluff.fr",
      birthDate: "1992-09-14",
      name: "Marc",
      gender: "Homme",
      seeking: ["Femme"],
      city: "Paris",
      area: "Paris 15e",
      lat: 48.842,
      lon: 2.299,
      goal: "STEADY",
      secondaryGoal: "LIGHT" as string | null,
      ethnicOrigin: "Je préfère ne pas répondre",
      racialOrigin: "Non renseigné",
      culturalBackground: "Française / Européenne",
      politicalOrientation: "Apolitique",
      exclusivity: "EXCLUSIVE",
      wantsChildren: "JE_NE_SAIS_PAS",
      hasChildren: "NON",
      height: null,
      bodyType: "UNDISCLOSED",
      sportLevel: "UNDISCLOSED",
      profession: "Consultant stratégie",
      sector: "Conseil",
      employmentStatus: "Salarié",
      incomeBracket: "UNDISCLOSED",
      housingStatus: "UNDISCLOSED",
      tobacco: "Non-fumeur",
      alcohol: "Occasionnel",
      sleep: "Variable",
      values: ["Autonomie", "Curiosité"],
      interests: ["Course à pied", "Histoire"],
      traits: ["Réservé", "Analytique"],
      bio: "Profil de démonstration fictif avec informations volontairement partielles pour illustrer le statut « À clarifier ».",
      completeness: 52,
      minAge: 25,
      maxAge: 36,
      maxDist: 20,
      minHeight: null,
      maxHeight: null,
      desiredGoals: ["SERIOUS", "LONG_TERM_NO_MARRIAGE"],
      desiredExcl: "EXCLUSIVE",
      desiredChildren: "Peu importe",
      ignoreIncome: true,
      desiredTobacco: "Non-fumeur",
      initials: "MA",
      color: "#333333",
      accent: "#777777",
      plan: "FREE",
      prompt1: { id: "p_projet", text: "Lancer un projet éditorial indépendant d'ici deux ans." },
      prompt2: null,
      endorsedBy: null,
    },
    {
      id: "usr_chloe",
      email: "chloe@demo.nobluff.fr",
      birthDate: "1996-03-22",
      name: "Chloé",
      gender: "Femme",
      seeking: ["Homme"],
      city: "Paris",
      area: "Paris 6e · Saint-Germain",
      lat: 48.853,
      lon: 2.333,
      goal: "MARRIAGE_FAMILY",
      secondaryGoal: "STEADY" as string | null,
      ethnicOrigin: "Européenne",
      racialOrigin: "Blanc / Caucasien",
      culturalBackground: "Française / Européenne",
      politicalOrientation: "Centre",
      exclusivity: "EXCLUSIVE",
      wantsChildren: "OUI",
      hasChildren: "NON",
      height: 169,
      bodyType: "Elancée",
      sportLevel: "Régulier (3-4x/sem)",
      profession: "Commissaire d'exposition",
      sector: "Art & Culture",
      employmentStatus: "Indépendant",
      incomeBracket: "45k€ - 70k€",
      housingStatus: "LOCATAIRE",
      tobacco: "Non-fumeur",
      alcohol: "Occasionnel",
      sleep: "Équilibré",
      values: ["Transparence", "Engagement", "Curiosité", "Fiabilité"],
      interests: ["Architecture", "Galeries", "Course à pied", "Gastronomie"],
      traits: ["Directe", "Chaleureuse", "Structurée"],
      bio: "Profil de démonstration fictif. Je préfère poser mes attentes dès le premier café : relation sérieuse, projets concrets et zéro faux-semblant.",
      completeness: 92,
      minAge: 28,
      maxAge: 39,
      maxDist: 30,
      minHeight: 174,
      maxHeight: 195,
      desiredGoals: ["SERIOUS", "MARRIAGE"],
      desiredExcl: "EXCLUSIVE",
      desiredChildren: "OUI",
      ignoreIncome: true,
      desiredTobacco: "Non-fumeur",
      initials: "CH",
      color: "#222B38",
      accent: "#1B4BFF",
      plan: "PREMIUM",
      prompt1: { id: "p_clarifier", text: "Je cherche une relation exclusive et construite, pas des échanges interminables sans intention." },
      prompt2: { id: "p_dimanche", text: "Musée le matin, café en terrasse et grand dîner maison le soir." },
      endorsedBy: { name: "Claire (amie)", content: "Franche, lumineuse et toujours fidèle à sa parole." },
    },
    {
      id: "usr_julien",
      email: "julien@demo.nobluff.fr",
      birthDate: "1993-08-19",
      name: "Julien",
      gender: "Homme",
      seeking: ["Femme", "Homme"],
      city: "Paris",
      area: "Paris 10e · Canal Saint-Martin",
      lat: 48.872,
      lon: 2.365,
      goal: "LIGHT",
      secondaryGoal: "STEADY" as string | null,
      ethnicOrigin: "Métissée / Multiple",
      racialOrigin: "Métis / Multiracial",
      culturalBackground: "Multiculturelle / Cosmopolite",
      politicalOrientation: "Écologiste",
      exclusivity: "NON_EXCLUSIVE",
      wantsChildren: "NON",
      hasChildren: "NON",
      height: 181,
      bodyType: "Athlétique",
      sportLevel: "Régulier (3-4x/sem)",
      profession: "Architecte & photographe",
      sector: "Design & Image",
      employmentStatus: "Indépendant",
      incomeBracket: "45k€ - 70k€",
      housingStatus: "LOCATAIRE",
      tobacco: "Occasionnel",
      alcohol: "Social",
      sleep: "Couche-tard",
      values: ["Liberté", "Consentement", "Transparence", "Créativité"],
      interests: ["Photographie", "Musique électronique", "Cinéma d'auteur", "Voyages"],
      traits: ["Franc", "Curieux", "Indépendant"],
      bio: "Profil de démonstration fictif. Relation non exclusive assumée, dialogue net sur les limites et respect total des envies de chacun.",
      completeness: 88,
      minAge: 24,
      maxAge: 38,
      maxDist: 30,
      minHeight: null,
      maxHeight: null,
      desiredGoals: ["NON_EXCLUSIVE", "CASUAL", "DISCOVERY"],
      desiredExcl: "NON_EXCLUSIVE",
      desiredChildren: "NON",
      ignoreIncome: true,
      desiredTobacco: "Peu importe",
      initials: "JU",
      color: "#1B1F24",
      accent: "#60A5FA",
      plan: "FREE",
      prompt1: { id: "p_clarifier", text: "Je privilégie la liberté assumée et des accords clairs dès le départ." },
      prompt2: { id: "p_rire", text: "Les débriefs cinéma qui durent deux heures devant un espresso." },
      endorsedBy: null,
    },
    {
      id: "usr_admin",
      email: "admin@nobluff.fr",
      birthDate: "1990-01-10",
      name: "Admin NO BLUFF",
      gender: "Autre",
      seeking: ["Tous"],
      city: "Paris",
      area: "Paris Centre",
      lat: 48.86,
      lon: 2.34,
      goal: "STEADY",
      secondaryGoal: null as string | null,
      ethnicOrigin: "Je préfère ne pas répondre",
      racialOrigin: "Non renseigné",
      culturalBackground: "Multiculturelle / Cosmopolite",
      politicalOrientation: "Apolitique",
      exclusivity: "EXCLUSIVE",
      wantsChildren: "PEUT_ETRE",
      hasChildren: "NON",
      height: 175,
      bodyType: "Standard",
      sportLevel: "Modéré (1-2x/sem)",
      profession: "Trust & Safety Lead",
      sector: "Plateforme",
      employmentStatus: "Salarié",
      incomeBracket: "45k€ - 70k€",
      housingStatus: "LOCATAIRE",
      tobacco: "Non-fumeur",
      alcohol: "Très rare",
      sleep: "Équilibré",
      values: ["Transparence", "Sécurité"],
      interests: ["Éthique numérique"],
      traits: ["Rigoureux"],
      bio: "Compte administrateur de démonstration pour gérer la modération, les pondérations du matching et les métriques.",
      completeness: 85,
      minAge: 25,
      maxAge: 45,
      maxDist: 50,
      minHeight: null,
      maxHeight: null,
      desiredGoals: ["SERIOUS"],
      desiredExcl: "Peu importe",
      desiredChildren: "Peu importe",
      ignoreIncome: true,
      desiredTobacco: "Peu importe",
      initials: "AD",
      color: "#151515",
      accent: "#F16C4B",
      plan: "GOLD",
      prompt1: { id: "p_detail", text: "Compte d'administration et de modération." },
      prompt2: null,
      endorsedBy: null,
    },
  ];

  for (const u of demoUsers) {
    const alreadyExists = db.prepare("SELECT 1 FROM users WHERE id = ?").get(u.id);
    if (alreadyExists) continue;

    db.prepare(
      `INSERT INTO users (id, email, phone, password_hash, birth_date, age_verified, status, is_paused, invisible_mode, last_active_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, 'ACTIVE', 0, ?, ?, ?, ?)`
    ).run(
      u.id,
      u.email,
      "+33600000000",
      demoPass,
      u.birthDate,
      u.id === "usr_admin" ? 1 : 0,
      now,
      now,
      now
    );

    db.prepare(
      `INSERT INTO user_profiles (
        user_id, display_name, gender, seeking_genders, sexual_orientation, orientation_visibility,
        city, approximate_area, latitude, longitude, languages, marital_status, has_children,
        wants_children, education_level, values_list, interests_list, personality_traits,
        ethnic_origin, racial_origin, cultural_background, political_orientation,
        availability, bio, completeness_score, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'PUBLIC', ?, ?, ?, ?, '["Français","Anglais"]', 'Célibataire', ?, ?, 'Master / Grande École', ?, ?, ?, ?, ?, ?, ?, 'Soirées & week-ends', ?, ?, ?)`
    ).run(
      u.id,
      u.name,
      u.gender,
      JSON.stringify(u.seeking),
      "Hétérosexuel(le)",
      u.city,
      u.area,
      u.lat,
      u.lon,
      u.hasChildren,
      u.wantsChildren,
      JSON.stringify(u.values),
      JSON.stringify(u.interests),
      JSON.stringify(u.traits),
      u.ethnicOrigin || "Je préfère ne pas répondre",
      u.racialOrigin || "Non renseigné",
      u.culturalBackground || "Française / Européenne",
      u.politicalOrientation || "Apolitique",
      u.bio,
      u.completeness,
      now
    );

    db.prepare(
      `INSERT INTO physical_attributes (
        user_id, height_cm, body_type, sport_level, visibility_map, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      u.id,
      u.height,
      u.bodyType,
      u.sportLevel,
      JSON.stringify({ heightCm: "PUBLIC", bodyType: "PUBLIC", sportLevel: "PUBLIC" }),
      now
    );

    db.prepare(
      `INSERT INTO professional_profiles (
        user_id, profession, sector, employment_status, career_stability, verification_status, visibility, updated_at
      ) VALUES (?, ?, ?, ?, 'Stable', 'DECLARED', 'PUBLIC', ?)`
    ).run(u.id, u.profession, u.sector, u.employmentStatus, now);

    db.prepare(
      `INSERT INTO financial_profiles (
        user_id, income_bracket, housing_status, declaration_status, verification_status, visibility, updated_at
      ) VALUES (?, ?, ?, 'DECLARED', 'UNVERIFIED', ?, ?)`
    ).run(
      u.id,
      u.incomeBracket,
      u.housingStatus,
      u.incomeBracket === "UNDISCLOSED" ? "PRIVATE" : "MATCH_ONLY",
      now
    );

    db.prepare(
      `INSERT INTO lifestyle_profiles (
        user_id, tobacco, alcohol, sport_frequency, sleep_rhythm, visibility, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'PUBLIC', ?)`
    ).run(u.id, u.tobacco, u.alcohol, u.sportLevel, u.sleep, now);

    db.prepare(
      `INSERT INTO relationship_intentions (
        user_id, primary_goal, secondary_goal, exclusivity, family_project, visibility, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'PUBLIC', ?)`
    ).run(
      u.id,
      u.goal,
      u.secondaryGoal ?? null,
      u.exclusivity,
      u.wantsChildren === "OUI" ? "Fondation d'un foyer" : "Sans enfant",
      now
    );

    db.prepare(
      `INSERT INTO intimacy_preferences (user_id, encrypted_payload, share_scope, consent_acknowledged, updated_at)
       VALUES (?, ?, 'PRIVATE', 1, ?)`
    ).run(
      u.id,
      encryptSensitiveJson({
        libidoLevel: "Modéré à élevé",
        sexualityImportance: "Importante",
        communicationNeed: "Dialogue ouvert et consentement explicite",
        boundaries: "Respect strict du rythme et aucune pression",
      }),
      now
    );

    db.prepare(
      `INSERT INTO search_preferences (
        user_id, seeking_genders, min_age, max_age, max_distance_km, min_height_cm, max_height_cm,
        desired_goals, desired_exclusivity, desired_wants_children, ignore_income, desired_tobacco, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      u.id,
      JSON.stringify(u.seeking),
      u.minAge,
      u.maxAge,
      u.maxDist,
      u.minHeight,
      u.maxHeight,
      JSON.stringify(u.desiredGoals),
      u.desiredExcl,
      u.desiredChildren,
      u.ignoreIncome ? 1 : 0,
      u.desiredTobacco,
      now
    );

    // Règles explicites (Dealbreakers / Important)
    db.prepare(
      `INSERT INTO preference_rules (id, user_id, dimension, criterion_key, expected_value, importance, updated_at)
       VALUES (?, ?, 'intentions', 'primaryGoal', ?, 'DEALBREAKER', ?)`
    ).run(generateId("rule"), u.id, u.desiredGoals.join(","), now);

    if (u.desiredChildren === "OUI" || u.desiredChildren === "NON") {
      db.prepare(
        `INSERT INTO preference_rules (id, user_id, dimension, criterion_key, expected_value, importance, updated_at)
         VALUES (?, ?, 'familyProject', 'wantsChildren', ?, 'IMPORTANT', ?)`
      ).run(generateId("rule"), u.id, u.desiredChildren, now);
    }

    db.prepare(
      `INSERT INTO profile_media (id, user_id, url, media_type, is_primary, sort_order, caption, moderation_status, created_at)
       VALUES (?, ?, ?, 'PHOTO', 1, 0, ?, 'APPROVED', ?)`
    ).run(
      generateId("med"),
      u.id,
      DEMO_PHOTO_MAP[u.id] || makeAvatarSvgDataUri(u.initials, u.color, u.accent),
      `${u.name} · ${u.city}`,
      now
    );

    if (DEMO_SECONDARY_PHOTO_MAP[u.id]) {
      db.prepare(
        `INSERT INTO profile_media (id, user_id, url, media_type, is_primary, sort_order, caption, moderation_status, created_at)
         VALUES (?, ?, ?, 'PHOTO', 0, 1, ?, 'APPROVED', ?)`
      ).run(
        generateId("med"),
        u.id,
        DEMO_SECONDARY_PHOTO_MAP[u.id],
        `${u.name} · Cadre de vie à ${u.city}`,
        now
      );
    }

    if (u.prompt1) {
      db.prepare(
        `INSERT INTO prompt_answers (id, user_id, prompt_id, answer_text, sort_order, updated_at)
         VALUES (?, ?, ?, ?, 0, ?)`
      ).run(generateId("pa"), u.id, u.prompt1.id, u.prompt1.text, now);
    }
    if (u.prompt2) {
      db.prepare(
        `INSERT INTO prompt_answers (id, user_id, prompt_id, answer_text, sort_order, updated_at)
         VALUES (?, ?, ?, ?, 1, ?)`
      ).run(generateId("pa"), u.id, u.prompt2.id, u.prompt2.text, now);
    }
    if (u.endorsedBy) {
      db.prepare(
        `INSERT INTO close_endorsements (id, user_id, author_name, relationship_label, content, approved_by_owner, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`
      ).run(generateId("end"), u.id, u.endorsedBy.name, "Proche", u.endorsedBy.content, now);
    }

    // Vérifications
    db.prepare(
      `INSERT INTO verification_records (id, user_id, verification_type, status, provider_name, verified_at, created_at)
       VALUES (?, ?, 'EMAIL', 'VERIFIED', 'internal', ?, ?)`
    ).run(generateId("ver"), u.id, now, now);

    if (u.id === "usr_camille" || u.id === "usr_lucas" || u.id === "usr_soren") {
      db.prepare(
        `INSERT INTO verification_records (id, user_id, verification_type, status, provider_name, verified_at, created_at)
         VALUES (?, ?, 'SELFIE', 'VERIFIED', 'liveness-demo', ?, ?)`
      ).run(generateId("ver"), u.id, now, now);
    }

    // Abonnement & paramètres
    const likesLimit = u.plan === "FREE" ? 10 : 50;
    const superLikes = u.plan === "GOLD" ? 5 : u.plan === "PREMIUM" ? 3 : 1;
    db.prepare(
      `INSERT INTO subscriptions (id, user_id, plan, billing_cycle, status, daily_likes_limit, super_likes_balance, boosts_balance, updated_at)
       VALUES (?, ?, ?, 'MONTHLY', 'ACTIVE', ?, ?, ?, ?)`
    ).run(generateId("sub"), u.id, u.plan, likesLimit, superLikes, u.plan === "GOLD" ? 2 : 0, now);

    db.prepare(
      `INSERT INTO privacy_settings (user_id, show_exact_city, show_profession, show_financial_bracket, show_physical_measurements, read_receipts_enabled, typing_indicator_enabled, reduce_motion, updated_at)
       VALUES (?, 1, 1, ?, ?, 1, 1, 0, ?)`
    ).run(u.id, u.incomeBracket !== "UNDISCLOSED" ? 1 : 0, u.height ? 1 : 0, now);

    for (const cType of ["TERMS", "PRIVACY_CORE", "INTIMACY_DATA"]) {
      db.prepare(
        `INSERT INTO user_consents (id, user_id, consent_type, granted, policy_version, updated_at)
         VALUES (?, ?, ?, 1, '2026-12', ?)`
      ).run(generateId("cns"), u.id, cType, now);
    }
  }

  if (!isFreshSeed) return;

  // Rôle Admin
  db.prepare(
    `INSERT OR IGNORE INTO admin_roles (user_id, role, granted_by, created_at) VALUES ('usr_admin', 'SUPER_ADMIN', 'system', ?)`
  ).run(now);

  // Interactions de démo réalistes (IDs déterministes pour compatibilité multi-instances serverless) :
  // 1) Thomas a liké Camille avec un commentaire ciblé (visible dans Likes reçus de Camille)
  const likeThomasId = "lik_thomas_camille";
  db.prepare(
    `INSERT OR IGNORE INTO likes (id, sender_id, receiver_id, target_type, is_super_like, status, created_at)
     VALUES (?, 'usr_thomas', 'usr_camille', 'PROMPT', 1, 'PENDING', ?)`
  ).run(likeThomasId, now);
  db.prepare(
    `INSERT OR IGNORE INTO comments (id, like_id, author_id, content, moderation_flag, created_at)
     VALUES (?, ?, 'usr_thomas', 'Ta franchise sur le projet de vie donne vraiment confiance. Ton dimanche escalade + cuisine me parle beaucoup.', 'CLEAN', ?)`
  ).run("cmt_thomas_camille", likeThomasId, now);

  // 2) Match actif entre Camille et Lucas + conversation démarrée
  const matchId = "mat_camille_lucas";
  db.prepare(
    `INSERT OR IGNORE INTO matches (id, user_a_id, user_b_id, mutual_score, status, created_at)
     VALUES (?, 'usr_camille', 'usr_lucas', 91, 'ACTIVE', ?)`
  ).run(matchId, now);

  const convId = "cnv_camille_lucas";
  db.prepare(
    `INSERT OR IGNORE INTO conversations (id, match_id, last_message_at, created_at) VALUES (?, ?, ?, ?)`
  ).run(convId, matchId, now, now);

  db.prepare(
    `INSERT OR IGNORE INTO messages (id, conversation_id, sender_id, body, message_type, created_at)
     VALUES (?, ?, 'usr_lucas', 'Bonjour Camille ! J''ai vu qu''on avait 91 % de compatibilité et le même alignement sur la transparence. Qu''est-ce qui te plaît le plus dans l''architecture intérieure en ce moment ?', 'TEXT', ?)`
  ).run("msg_lucas_camille_1", convId, now);

  // 3) Notification pour Camille
  db.prepare(
    `INSERT OR IGNORE INTO notifications (id, user_id, type, title, body, link_url, is_read, created_at)
     VALUES (?, 'usr_camille', 'COUP_DE_COEUR', 'Nouveau coup de cœur reçu', 'Thomas a réagi à ton prompt avec un message.', '/app/likes', 0, ?)`
  ).run("ntf_camille_1", now);

  // 4) Signalement exemple dans la file Admin
  db.prepare(
    `INSERT OR IGNORE INTO reports (id, reporter_id, reported_user_id, target_type, reason, details, priority, status, created_at, updated_at)
     VALUES (?, 'usr_camille', 'usr_marc', 'PROFILE', 'Profil incomplet ou flou', 'Exemple de signalement de test pour la file de modération Admin.', 'LOW', 'OPEN', ?, ?)`
  ).run("rep_demo_1", now, now);
}
