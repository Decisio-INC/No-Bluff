import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import { verifyStripeWebhookSignature } from "@/app/api/billing/webhook/route";
import { GET as getHealth } from "@/app/api/health/route";
import { POST as postWaitlist } from "@/app/api/waitlist/route";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import manifest from "@/app/manifest";
import { createUserSession, getSessionFromToken, revokeSessionByCookie } from "@/lib/auth/session";
import { moderateUserText } from "@/lib/ai/router";
import {
  buildPublicProfileCard,
  deleteUserAccountCascade,
  exportUserGdprData,
  getDiscoverProfiles,
} from "@/lib/db/repository";
import { resetDbForTests } from "@/lib/db/schema";
import { ensureSeeded } from "@/lib/db/seed";
import { computeReciprocalCompatibility, MatchablePerson } from "@/lib/matching/engine";
import { computeRealityCheck } from "@/lib/matching/reality-check";
import {
  decryptSensitiveJson,
  encryptSensitiveJson,
  hashPassword,
  verifyPassword,
  verifySignedToken,
  signToken,
} from "@/lib/security/crypto";
import { checkRateLimit, clearRateLimitsForTests } from "@/lib/security/rate-limit";

function makePerson(overrides: Partial<MatchablePerson> = {}): MatchablePerson {
  return {
    userId: "u1",
    age: 30,
    gender: "Femme",
    seekingGenders: ["Homme"],
    latitude: 48.8566,
    longitude: 2.3522,
    hasChildren: "NON",
    wantsChildren: "OUI",
    valuesList: ["Transparence", "Fiabilité"],
    interestsList: ["Architecture", "Escalade"],
    personalityTraits: ["Directe"],
    completenessScore: 90,
    physical: { heightCm: 168, bodyType: "Athlétique", sportLevel: "Régulier (3-4x/sem)" },
    professional: { employmentStatus: "Salarié", careerStability: "Stable" },
    financial: { incomeBracket: "45k€ - 70k€", financialStability: "Stable" },
    lifestyle: {
      tobacco: "Non-fumeur",
      alcohol: "Occasionnel",
      sportFrequency: "Régulier (3-4x/sem)",
      sleepRhythm: "Couche-tôt",
      pets: "Aucun",
    },
    intentions: {
      primaryGoal: "SERIOUS",
      exclusivity: "EXCLUSIVE",
      familyProject: "Fondation d'un foyer",
      desiredPace: "Naturel",
    },
    search: {
      seekingGenders: ["Homme"],
      minAge: 26,
      maxAge: 38,
      maxDistanceKm: 40,
      minHeightCm: 175,
      maxHeightCm: 195,
      desiredGoals: ["SERIOUS", "MARRIAGE"],
      desiredExclusivity: "EXCLUSIVE",
      desiredWantsChildren: "OUI",
      minIncomeBracket: null,
      ignoreIncome: true,
      desiredTobacco: "Non-fumeur",
      desiredSport: "Peu importe",
      desiredBodyTypes: [],
    },
    rules: [{ criterionKey: "primaryGoal", expectedValue: "SERIOUS", importance: "DEALBREAKER" }],
    ...overrides,
  };
}

describe("NO BLUFF — Moteur de compatibilité réciproque", () => {
  it("calcule un score mutuel élevé pour deux profils alignés dans les deux sens", () => {
    const alice = makePerson({ userId: "alice", gender: "Femme", seekingGenders: ["Homme"] });
    const bob = makePerson({
      userId: "bob",
      gender: "Homme",
      seekingGenders: ["Femme"],
      physical: { heightCm: 182, bodyType: "Athlétique", sportLevel: "Régulier (3-4x/sem)" },
      search: {
        seekingGenders: ["Femme"],
        minAge: 25,
        maxAge: 36,
        maxDistanceKm: 40,
        minHeightCm: 160,
        maxHeightCm: 178,
        desiredGoals: ["SERIOUS"],
        desiredExclusivity: "EXCLUSIVE",
        desiredWantsChildren: "OUI",
        minIncomeBracket: null,
        ignoreIncome: true,
        desiredTobacco: "Non-fumeur",
        desiredSport: "Peu importe",
        desiredBodyTypes: [],
      },
    });

    const result = computeReciprocalCompatibility(alice, bob);
    expect(result.hasDealbreaker).toBe(false);
    expect(result.mutualScore).toBeGreaterThanOrEqual(80);
    expect(result.scoreAtoB).toBeGreaterThanOrEqual(80);
    expect(result.scoreBtoA).toBeGreaterThanOrEqual(80);
  });

  it("détecte un dealbreaker explicite mutuel sur l'intention relationnelle", () => {
    const alice = makePerson({
      userId: "alice",
      intentions: {
        primaryGoal: "MARRIAGE_FAMILY",
        exclusivity: "EXCLUSIVE",
        familyProject: "Fondation d'un foyer",
        desiredPace: "Naturel",
      },
    });
    const casualBob = makePerson({
      userId: "bob",
      gender: "Homme",
      intentions: {
        primaryGoal: "LIGHT",
        exclusivity: "NON_EXCLUSIVE",
        familyProject: "Sans enfant",
        desiredPace: "Libre",
      },
      search: {
        seekingGenders: ["Femme"],
        minAge: 25,
        maxAge: 40,
        maxDistanceKm: 40,
        minHeightCm: null,
        maxHeightCm: null,
        desiredGoals: ["NON_EXCLUSIVE"],
        desiredExclusivity: "NON_EXCLUSIVE",
        desiredWantsChildren: "NON",
        minIncomeBracket: null,
        ignoreIncome: true,
        desiredTobacco: "Peu importe",
        desiredSport: "Peu importe",
        desiredBodyTypes: [],
      },
    });

    const result = computeReciprocalCompatibility(alice, casualBob);
    expect(result.hasDealbreaker).toBe(true);
    expect(result.dealbreakerReasons.length).toBeGreaterThan(0);
  });

  it("ne pénalise jamais une information manquante comme un dealbreaker", () => {
    const alice = makePerson({
      userId: "alice",
      rules: [{ criterionKey: "height", expectedValue: "175", importance: "DEALBREAKER" }],
    });
    const partialBob = makePerson({
      userId: "bob",
      gender: "Homme",
      completenessScore: 50,
      wantsChildren: "UNDISCLOSED",
      physical: { heightCm: null, bodyType: "UNDISCLOSED", sportLevel: "UNDISCLOSED" },
      search: {
        seekingGenders: ["Femme"],
        minAge: 25,
        maxAge: 40,
        maxDistanceKm: 40,
        minHeightCm: null,
        maxHeightCm: null,
        desiredGoals: ["SERIOUS"],
        desiredExclusivity: "EXCLUSIVE",
        desiredWantsChildren: "Peu importe",
        minIncomeBracket: null,
        ignoreIncome: true,
        desiredTobacco: "Peu importe",
        desiredSport: "Peu importe",
        desiredBodyTypes: [],
      },
    });

    const result = computeReciprocalCompatibility(alice, partialBob);
    expect(result.hasDealbreaker).toBe(false);
    expect(result.unknownCriteriaCount).toBeGreaterThan(0);
    expect(result.mutualScore).toBeLessThan(98);
  });

  it("calcule des scores séparés par objectif pour les doubles objectifs et trouve le meilleur point de rencontre", () => {
    const dualA = makePerson({
      userId: "a",
      gender: "Femme",
      seekingGenders: ["Homme"],
      wantsChildren: "OUI",
      intentions: {
        primaryGoal: "LIGHT",
        secondaryGoal: "MARRIAGE_FAMILY",
        exclusivity: "OPEN_TO_DISCUSS",
        familyProject: "Fondation d'un foyer",
        desiredPace: "Naturel",
      },
      search: {
        seekingGenders: ["Homme"],
        minAge: 26,
        maxAge: 38,
        maxDistanceKm: 40,
        minHeightCm: null,
        maxHeightCm: null,
        desiredGoals: ["LIGHT", "MARRIAGE_FAMILY"],
        desiredExclusivity: "Peu importe",
        desiredWantsChildren: "Peu importe",
        minIncomeBracket: null,
        ignoreIncome: true,
        desiredTobacco: "Non-fumeur",
        desiredSport: "Peu importe",
        desiredBodyTypes: [],
      },
      rules: [],
    });
    const dualB = makePerson({
      userId: "b",
      gender: "Homme",
      seekingGenders: ["Femme"],
      wantsChildren: "NON",
      intentions: {
        primaryGoal: "STEADY",
        secondaryGoal: "LIGHT",
        exclusivity: "OPEN_TO_DISCUSS",
        familyProject: "Sans enfant",
        desiredPace: "Naturel",
      },
      search: {
        seekingGenders: ["Femme"],
        minAge: 26,
        maxAge: 38,
        maxDistanceKm: 40,
        minHeightCm: null,
        maxHeightCm: null,
        desiredGoals: ["STEADY", "LIGHT"],
        desiredExclusivity: "Peu importe",
        desiredWantsChildren: "Peu importe",
        minIncomeBracket: null,
        ignoreIncome: true,
        desiredTobacco: "Non-fumeur",
        desiredSport: "Peu importe",
        desiredBodyTypes: [],
      },
      rules: [],
    });

    const res = computeReciprocalCompatibility(dualA, dualB);
    const lightScore = res.objectiveScores.find((o) => o.goal === "LIGHT");
    const marriageScore = res.objectiveScores.find((o) => o.goal === "MARRIAGE_FAMILY");
    expect(lightScore).toBeDefined();
    expect(marriageScore).toBeDefined();
    expect((lightScore?.score ?? 0)).toBeGreaterThan((marriageScore?.score ?? 100) + 35);
    expect(res.bestMeetingGoal.goal).toBe("LIGHT");
  });

  it("calcule le Delusional Mode statistique France et signale les données croisées manquantes sans inventer", () => {
    const check = computeRealityCheck({
      seekingGenders: ["Homme"],
      minAge: 28,
      maxAge: 38,
      minHeightCm: 185,
      minIncomeBracket: "> 100k€",
      ignoreIncome: false,
      desiredSport: "Quotidien / Très sportif",
      desiredTobacco: "Non-fumeur",
      desiredBodyTypes: ["Athlétique"],
      desiredGoals: ["MARRIAGE_FAMILY"],
      singlesOnly: true,
    });

    expect(check.percentOfSinglesPool).toBeGreaterThan(0);
    expect(check.percentOfSinglesPool).toBeLessThan(0.5);
    expect(check.estimatedSinglesCount).toBeGreaterThan(0);
    expect(check.sources.length).toBeGreaterThanOrEqual(3);
    expect(check.insufficientDataWarnings.length).toBeGreaterThanOrEqual(2);
  });
});

describe("NO BLUFF — Sécurité, Persistance SQLite, Confidentialité & Modération", () => {
  it("chiffre le module intime, hache les mots de passe et signe les tokens", () => {
    const hash = hashPassword("SecretRobust2026!");
    expect(verifyPassword("SecretRobust2026!", hash)).toBe(true);
    expect(verifyPassword("WrongPass", hash)).toBe(false);

    const token = signToken("session_abc");
    expect(verifySignedToken(token)).toBe("session_abc");
    expect(verifySignedToken(`${token}tamper`)).toBeNull();

    const enc = encryptSensitiveJson({ boundaries: "Dialogue explicite", libidoLevel: "Modéré" });
    expect(enc).not.toContain("Dialogue explicite");
    const dec = decryptSensitiveJson<{ boundaries: string }>(enc);
    expect(dec?.boundaries).toBe("Dialogue explicite");
  });

  it("applique le blocage, la confidentialité financière et l'export/suppression RGPD", () => {
    const db = new DatabaseSync(":memory:");
    resetDbForTests(db);
    ensureSeeded(db);

    // Marc a masqué ses revenus : jamais exposés à Camille
    const marcCard = buildPublicProfileCard(db, "usr_marc", "usr_camille");
    expect(marcCard?.financialSummary).toBeNull();

    // Soren est visible dans le flux Découvrir de Camille avant blocage
    const initialDiscover = getDiscoverProfiles(db, "usr_camille");
    expect(initialDiscover.some((p) => p.userId === "usr_soren")).toBe(true);
    // Inès (NON_EXCLUSIVE) est exclue par dealbreaker réciproque pour Camille (SERIOUS/EXCLUSIVE)
    expect(initialDiscover.some((p) => p.userId === "usr_ines")).toBe(false);

    // Blocage de Soren par Camille -> disparaît immédiatement
    db.prepare(
      "INSERT INTO blocks (id, blocker_id, blocked_id, created_at) VALUES ('blk_test', 'usr_camille', 'usr_soren', ?)"
    ).run(new Date().toISOString());
    const afterBlock = getDiscoverProfiles(db, "usr_camille");
    expect(afterBlock.some((p) => p.userId === "usr_soren")).toBe(false);

    // Export RGPD pour Camille puis suppression en cascade
    const exported = exportUserGdprData(db, "usr_camille");
    expect(exported.intimacyPreferences).toBeTruthy();

    deleteUserAccountCascade(db, "usr_camille");
    const deletedCheck = db.prepare("SELECT id FROM users WHERE id = 'usr_camille'").get();
    expect(deletedCheck).toBeUndefined();
  });

  it("bloque les sollicitations agressives, liens externes et mots-clés masqués", async () => {
    const scam = await moderateUserText("Rejoins moi sur https://scam.example pour crypto");
    expect(scam.allowed).toBe(false);

    const kwBlocked = await moderateUserText("Salut on parle de crypto ?", ["crypto"]);
    expect(kwBlocked.allowed).toBe(false);

    const clean = await moderateUserText("Ta réponse sur l'architecture m'a beaucoup plu !");
    expect(clean.allowed).toBe(true);
  });

  it("vérifie la signature HMAC-SHA256 des webhooks Stripe", () => {
    const secret = "whsec_test_secret_123";
    const payload = JSON.stringify({ type: "checkout.session.completed" });
    const ts = "1734500000";
    const sig = crypto.createHmac("sha256", secret).update(`${ts}.${payload}`).digest("hex");

    expect(verifyStripeWebhookSignature(payload, `t=${ts},v1=${sig}`, secret)).toBe(true);
    expect(verifyStripeWebhookSignature(payload, `t=${ts},v1=${sig}zz`, secret)).toBe(false);
    expect(verifyStripeWebhookSignature('{"tampered":true}', `t=${ts},v1=${sig}`, secret)).toBe(false);
  });

  it("génère un tag QR ISO valide vers /rejoindre", () => {
    const qr = QRCode.create("https://no-bluff.vercel.app/rejoindre?utm_source=qr_tag", {
      errorCorrectionLevel: "M",
    });
    expect(qr.modules.size).toBeGreaterThanOrEqual(21);
    expect(qr.modules.data.some((v) => Boolean(v))).toBe(true);
  });

  it("applique le rate-limiting serveur et nettoie la fenêtre", () => {
    clearRateLimitsForTests();
    const key = "test:ip-1";
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    clearRateLimitsForTests();
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
  });

  it("expose robots.txt et sitemap.xml conformes en protégeant /app, /api et /auth", () => {
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rules.disallow).toEqual(expect.arrayContaining(["/app/", "/api/", "/auth"]));
    expect(rules.allow).toEqual(
      expect.arrayContaining(["/", "/rejoindre", "/confidentialite", "/cgu", "/mentions-legales"])
    );

    const urls = sitemap().map((entry) => entry.url);
    expect(urls.some((u) => u.endsWith("/confidentialite"))).toBe(true);
    expect(urls.some((u) => u.includes("/app"))).toBe(false);

    const pwa = manifest();
    expect(pwa.display).toBe("standalone");
    expect(pwa.start_url).toBe("/app");
    expect((pwa.icons || []).length).toBeGreaterThanOrEqual(2);
  });

  it("filtre les bots via honeypot sur /api/waitlist et expose /api/health", async () => {
    clearRateLimitsForTests();
    const db = new DatabaseSync(":memory:");
    resetDbForTests(db);
    ensureSeeded(db);

    const botReq = new Request("http://localhost:3000/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.5" },
      body: JSON.stringify({ email: "bot@spam.invalid", city: "Paris", website: "http://spam.tld" }),
    });
    const botRes = await postWaitlist(botReq);
    expect(botRes.status).toBe(200);
    const botCount = db
      .prepare("SELECT COUNT(*) as c FROM waitlist_entries WHERE email = ?")
      .get("bot@spam.invalid") as { c: number };
    expect(botCount.c).toBe(0);

    const humanReq = new Request("http://localhost:3000/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.6" },
      body: JSON.stringify({
        email: "claire@example.fr",
        city: "Lyon",
        utmSource: "qr_tag",
        utmCampaign: "launch_fr",
      }),
    });
    const humanRes = await postWaitlist(humanReq);
    expect(humanRes.status).toBe(200);
    const row = db
      .prepare("SELECT utm_source, utm_campaign FROM waitlist_entries WHERE email = ?")
      .get("claire@example.fr") as { utm_source: string; utm_campaign: string } | undefined;
    expect(row?.utm_source).toBe("qr_tag");
    expect(row?.utm_campaign).toBe("launch_fr");

    const healthRes = await getHealth();
    expect(healthRes.status).toBe(200);
    const healthBody = (await healthRes.json()) as { status: string; service: string };
    expect(healthBody.status).toBe("ok");
    expect(healthBody.service).toBe("no-bluff");
  });

  it("maintient les sessions stateless multi-instances, gère la révocation et peuple les photos Découvrir", () => {
    const db1 = new DatabaseSync(":memory:");
    resetDbForTests(db1);
    ensureSeeded(db1);

    const { cookieValue } = createUserSession("usr_camille", "test-agent");
    // Simule un autre conteneur serverless (/tmp vierge mais re-seedé)
    const db2 = new DatabaseSync(":memory:");
    resetDbForTests(db2);
    ensureSeeded(db2);

    const recovered = getSessionFromToken(cookieValue);
    expect(recovered?.userId).toBe("usr_camille");

    revokeSessionByCookie(cookieValue);
    expect(getSessionFromToken(cookieValue)).toBeNull();

    // Chaque profil démo (Camille, Lucas, Inès) a au moins 1 profil compatible avec vraies photos
    for (const viewer of ["usr_camille", "usr_lucas", "usr_ines"]) {
      const feed = getDiscoverProfiles(db2, viewer);
      expect(feed.length).toBeGreaterThanOrEqual(1);
      for (const card of feed) {
        expect(card.media.length).toBeGreaterThanOrEqual(2);
        expect(card.media[0].url.startsWith("/images/profiles/")).toBe(true);
      }
    }
  });
});
