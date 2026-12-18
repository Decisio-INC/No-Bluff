import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import { verifyStripeWebhookSignature } from "@/app/api/billing/webhook/route";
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
import {
  decryptSensitiveJson,
  encryptSensitiveJson,
  hashPassword,
  verifyPassword,
  verifySignedToken,
  signToken,
} from "@/lib/security/crypto";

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
    const alice = makePerson({ userId: "alice" });
    const casualBob = makePerson({
      userId: "bob",
      gender: "Homme",
      intentions: {
        primaryGoal: "NON_EXCLUSIVE",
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
});
