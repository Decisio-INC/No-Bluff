import { RealityCheckInput, RealityCheckResult } from "@/lib/types";

/**
 * Référentiels statistiques français conservateurs (données démographiques publiques) :
 * - INSEE Bilan démographique France 2024 (~39,2M adultes de 18 à 64 ans ; ~50,8 % Femmes, ~49,2 % Hommes ;
 *   part estimée de personnes vivant hors couple / célibataires adultes ~37 %, soit ~14,5M).
 * - INSEE / DGFIP / Observatoire des inégalités : distribution des revenus nets individuels annuels en France.
 * - Santé Publique France / ENNS : taille adulte (H : μ=177,5 cm, σ=7,0 cm ; F : μ=164,5 cm, σ=6,4 cm).
 * - INJEP / Baromètre national des pratiques sportives : pratique régulière (>=3x/semaine) ~22 %, intense/quotidienne ~11 %.
 * - Santé Publique France : tabagisme (~70 % non-fumeurs quotidiens ou non-fumeurs stricts).
 */

const FRANCE_ADULTS_18_64 = 39_200_000;
const FRANCE_SINGLES_SHARE = 0.37; // ~14,5M adultes sans cohabitation de couple (INSEE)

// Part approximative par tranche d'âge au sein des 18-64 ans en France (INSEE 2024)
const AGE_DENSITY_PER_YEAR: Array<{ from: number; to: number; sharePerYear: number }> = [
  { from: 18, to: 24, sharePerYear: 0.0212 },
  { from: 25, to: 34, sharePerYear: 0.0198 },
  { from: 35, to: 44, sharePerYear: 0.0214 },
  { from: 45, to: 54, sharePerYear: 0.0224 },
  { from: 55, to: 64, sharePerYear: 0.0216 },
  { from: 65, to: 99, sharePerYear: 0.008 },
];

// Approximation précise de la fonction d'erreur erf(x) (Abramowitz & Stegun)
function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

function ageShare(minAge: number, maxAge: number): number {
  const low = Math.max(18, Math.min(99, minAge));
  const high = Math.max(low, Math.min(99, maxAge));
  let total = 0;
  for (let age = low; age <= high; age++) {
    const band = AGE_DENSITY_PER_YEAR.find((b) => age >= b.from && age <= b.to);
    total += band ? band.sharePerYear : 0.01;
  }
  return Math.min(1, Math.max(0.01, total));
}

function heightProbability(
  seekingGenders: string[],
  minCm?: number | null,
  maxCm?: number | null
): number | null {
  if (!minCm && !maxCm) return null;
  const lo = minCm ?? 120;
  const hi = maxCm ?? 230;
  if (hi < lo) return 0.001;

  const probFor = (mean: number, sd: number) =>
    Math.max(0.001, normalCdf((hi - mean) / sd) - normalCdf((lo - mean) / sd));

  const wantsMen = seekingGenders.includes("Homme") || seekingGenders.includes("Tous");
  const wantsWomen = seekingGenders.includes("Femme") || seekingGenders.includes("Tous");

  if (wantsMen && !wantsWomen) return probFor(177.5, 7.0);
  if (wantsWomen && !wantsMen) return probFor(164.5, 6.4);
  return 0.492 * probFor(177.5, 7.0) + 0.508 * probFor(164.5, 6.4);
}

// Part estimée des individus atteignant le seuil annuel net en France (INSEE / DGFIP)
const INCOME_MIN_SHARE: Record<string, { share: number; label: string }> = {
  "< 25k€": { share: 1.0, label: "Tous niveaux de revenus" },
  "25k€ - 45k€": { share: 0.42, label: "Revenus >= 25 000 € / an" },
  "45k€ - 70k€": { share: 0.135, label: "Revenus >= 45 000 € / an" },
  "70k€ - 110k€": { share: 0.042, label: "Revenus >= 70 000 € / an" },
  "> 100k€": { share: 0.017, label: "Revenus > 100 000 € / an" },
  "> 110k€": { share: 0.014, label: "Revenus > 110 000 € / an" },
};

export function computeRealityCheck(input: RealityCheckInput): RealityCheckResult {
  const factorsUsed: Array<{ label: string; factorPct: number; source: string }> = [];
  const insufficientDataWarnings: string[] = [];

  // 1. Genre recherché
  const wantsAll =
    input.seekingGenders.includes("Tous") ||
    (input.seekingGenders.includes("Femme") && input.seekingGenders.includes("Homme"));
  let genderShare = 1.0;
  if (!wantsAll) {
    if (input.seekingGenders.includes("Homme")) {
      genderShare = 0.492;
      factorsUsed.push({
        label: "Hommes adultes",
        factorPct: 49.2,
        source: "INSEE — Pyramide des âges 2024",
      });
    } else if (input.seekingGenders.includes("Femme")) {
      genderShare = 0.508;
      factorsUsed.push({
        label: "Femmes adultes",
        factorPct: 50.8,
        source: "INSEE — Pyramide des âges 2024",
      });
    } else {
      insufficientDataWarnings.push(
        "Données insuffisantes : la part nationale exacte pour la catégorie de genre sélectionnée n'est pas publiée par l'INSEE."
      );
    }
  } else {
    factorsUsed.push({
      label: "Hommes et femmes adultes",
      factorPct: 100,
      source: "INSEE — Population 18–64 ans",
    });
  }

  // 2. Tranche d'âge
  const aShare = ageShare(input.minAge, input.maxAge);
  factorsUsed.push({
    label: `Tranche d'âge ${input.minAge}–${input.maxAge} ans`,
    factorPct: Number((aShare * 100).toFixed(1)),
    source: "INSEE — Structure par âge France métropolitaine",
  });

  // 3. Statut célibataire / hors couple (par défaut inclus dans le pool rencontre)
  const useSingles = input.singlesOnly !== false;
  const singlesFactor = useSingles ? FRANCE_SINGLES_SHARE : 1;
  if (useSingles) {
    factorsUsed.push({
      label: "Personnes hors cohabitation de couple",
      factorPct: 37.0,
      source: "INSEE — Enquête Familles & Logements",
    });
  }

  let combinedProbability = genderShare * aShare * singlesFactor;

  // 4. Taille (cm)
  const hProb = heightProbability(input.seekingGenders, input.minHeightCm, input.maxHeightCm);
  if (hProb !== null) {
    combinedProbability *= hProb;
    const rangeLabel =
      input.minHeightCm && input.maxHeightCm
        ? `Taille ${input.minHeightCm}–${input.maxHeightCm} cm`
        : input.minHeightCm
          ? `Taille ≥ ${input.minHeightCm} cm`
          : `Taille ≤ ${input.maxHeightCm} cm`;
    factorsUsed.push({
      label: rangeLabel,
      factorPct: Number((hProb * 100).toFixed(1)),
      source: "Santé Publique France / ENNS",
    });
  }

  // 5. Revenus
  if (!input.ignoreIncome && input.minIncomeBracket && INCOME_MIN_SHARE[input.minIncomeBracket]) {
    const inc = INCOME_MIN_SHARE[input.minIncomeBracket];
    if (inc.share < 1) {
      combinedProbability *= inc.share;
      factorsUsed.push({
        label: inc.label,
        factorPct: Number((inc.share * 100).toFixed(1)),
        source: "INSEE / DGFIP — Distribution des revenus individuels",
      });
    }
  }

  // 6. Niveau sportif
  if (input.desiredSport && input.desiredSport !== "Peu importe") {
    let sportShare: number | null = null;
    if (input.desiredSport.includes("Quotidien")) sportShare = 0.11;
    else if (input.desiredSport.includes("Régulier")) sportShare = 0.22;
    else if (input.desiredSport.includes("Modéré")) sportShare = 0.36;

    if (sportShare !== null) {
      combinedProbability *= sportShare;
      factorsUsed.push({
        label: `Activité sportive : ${input.desiredSport}`,
        factorPct: Number((sportShare * 100).toFixed(1)),
        source: "INJEP — Baromètre national des pratiques sportives",
      });
    } else {
      insufficientDataWarnings.push(
        `Données insuffisantes pour croiser fiablemement le critère sportif « ${input.desiredSport} ».`
      );
    }
  }

  // 7. Tabac
  if (input.desiredTobacco === "Non-fumeur") {
    combinedProbability *= 0.7;
    factorsUsed.push({
      label: "Non-fumeur",
      factorPct: 70.0,
      source: "Santé Publique France — Tabagisme en France",
    });
  }

  // 8. Critères sans statistiques nationales croisées fiables -> signaler sans inventer
  if (input.desiredBodyTypes && input.desiredBodyTypes.length > 0) {
    insufficientDataWarnings.push(
      "Morphologie spécifique : aucune statistique nationale publique croisée fiable (INSEE) ne permet de quantifier ce critère avec le revenu ou la taille — non extrapolé."
    );
  }
  if (input.desiredGoals && input.desiredGoals.length > 0) {
    insufficientDataWarnings.push(
      "Intentions relationnelles (« Relation légère / suivie / Mariage ») : pas de recensement national officiel disponible — non inclus dans le calcul mathématique."
    );
  }

  const roundPct = (prob: number): number => {
    const pct = prob * 100;
    if (pct <= 0) return 0;
    if (pct < 0.01) return Number(pct.toFixed(4));
    if (pct < 0.1) return Number(pct.toFixed(3));
    return Number(pct.toFixed(2));
  };

  const pctAdults = roundPct(combinedProbability);
  const pctSinglesPool = roundPct(
    combinedProbability / (useSingles ? FRANCE_SINGLES_SHARE : 1)
  );
  const estimatedSinglesCount = Math.max(0, Math.round(FRANCE_ADULTS_18_64 * combinedProbability));
  const estimatedFranceAdultsCount = useSingles
    ? Math.round(estimatedSinglesCount / FRANCE_SINGLES_SHARE)
    : estimatedSinglesCount;

  let rarityLabel = "Vivier large";
  let provocativeVerdict =
    "Tes exigences restent statistiquement accessibles. Encore faut-il que l'autre coche aussi tes propres cases.";
  if (pctSinglesPool < 0.2) {
    rarityLabel = "Combinaison rarissime (< 0,2 %)";
    provocativeVerdict =
      "Carte sur table : tu cherches une infime fraction de la population française. Tu as le droit d'être exigeant(e), mais assume que la rareté se paie en patience.";
  } else if (pctSinglesPool < 1.5) {
    rarityLabel = "Combinaison très rare (< 1,5 %)";
    provocativeVerdict =
      "Niveau d'exigence élitiste : moins de 15 célibataires sur 1 000 cochent tout à la fois. Garde l'indispensable, assouplis le secondaire.";
  } else if (pctSinglesPool < 6) {
    rarityLabel = "Sélection exigeante";
    provocativeVerdict =
      "C'est ciblé mais réaliste dans une grande métropole — à condition que la compatibilité soit réciproque.";
  }

  return {
    percentOfAdultPopulation: pctAdults,
    percentOfSinglesPool: pctSinglesPool,
    estimatedFranceAdultsCount,
    estimatedSinglesCount,
    rarityLabel,
    provocativeVerdict,
    factorsUsed,
    insufficientDataWarnings,
    sources: Array.from(new Set(factorsUsed.map((f) => f.source))),
    reliabilityNote:
      "Estimation démographique indicative calculée par produit de distributions marginales publiques françaises (INSEE, DGFIP, Santé Publique France, INJEP). Certains critères corrélés (ex. âge et revenu) peuvent faire varier l'estimation réelle ; aucun chiffre n'est inventé.",
  };
}
