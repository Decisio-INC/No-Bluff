import {
  CompatibilityResult,
  DEFAULT_MATCHING_WEIGHTS,
  DimensionBreakdown,
  ImportanceLevel,
  MatchingDimensionWeights,
} from "@/lib/types";

export interface MatchablePerson {
  userId: string;
  age: number;
  gender: string;
  seekingGenders: string[];
  latitude: number;
  longitude: number;
  hasChildren: string | null;
  wantsChildren: string | null;
  valuesList: string[];
  interestsList: string[];
  personalityTraits: string[];
  completenessScore: number;
  physical: {
    heightCm: number | null;
    bodyType: string | null;
    sportLevel: string | null;
  };
  professional: {
    employmentStatus: string | null;
    careerStability: string | null;
  };
  financial: {
    incomeBracket: string | null;
    financialStability: string | null;
  };
  lifestyle: {
    tobacco: string | null;
    alcohol: string | null;
    sportFrequency: string | null;
    sleepRhythm: string | null;
    pets: string | null;
  };
  intentions: {
    primaryGoal: string | null;
    exclusivity: string | null;
    familyProject: string | null;
    desiredPace: string | null;
  };
  search: {
    seekingGenders: string[];
    minAge: number;
    maxAge: number;
    maxDistanceKm: number;
    minHeightCm: number | null;
    maxHeightCm: number | null;
    desiredGoals: string[];
    desiredExclusivity: string | null;
    desiredWantsChildren: string | null;
    minIncomeBracket: string | null;
    ignoreIncome: boolean;
    desiredTobacco: string | null;
    desiredSport: string | null;
    desiredBodyTypes: string[];
  };
  rules: Array<{
    criterionKey: string;
    expectedValue: string;
    importance: ImportanceLevel;
  }>;
}

const INCOME_RANK: Record<string, number> = {
  "< 25k€": 1,
  "25k€ - 45k€": 2,
  "45k€ - 70k€": 3,
  "70k€ - 110k€": 4,
  "> 110k€": 5,
};

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function jaccardSimilarity(a: string[], b: string[]): number | null {
  if (a.length === 0 || b.length === 0) return null;
  const setA = new Set(a.map((x) => x.toLowerCase().trim()));
  const setB = new Set(b.map((x) => x.toLowerCase().trim()));
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = new Set([...setA, ...setB]).size;
  if (union === 0) return null;
  // Boost léger pour les listes d'intérêts où 2-3 points communs suffisent déjà
  return Math.min(1, (intersection / Math.min(setA.size, setB.size)) * 0.75 + (intersection / union) * 0.25);
}

function evaluateOneWay(
  observer: MatchablePerson,
  candidate: MatchablePerson,
  distanceKm: number,
  weights: MatchingDimensionWeights
): {
  score: number;
  dealbreakers: string[];
  satisfiedCount: number;
  unknownCount: number;
  dimensions: Record<keyof MatchingDimensionWeights, number | null>;
} {
  const dealbreakers: string[] = [];
  let satisfiedCount = 0;
  let unknownCount = 0;

  const ruleMap = new Map(observer.rules.map((r) => [r.criterionKey, r]));

  const isDealbreaker = (key: string, defaultDealbreaker = false): boolean => {
    const rule = ruleMap.get(key);
    if (rule) return rule.importance === "DEALBREAKER";
    return defaultDealbreaker;
  };

  // 1. Genre recherché (règle structurelle)
  const seeking = observer.search.seekingGenders.length
    ? observer.search.seekingGenders
    : observer.seekingGenders;
  if (seeking.length > 0 && !seeking.includes("Tous") && !seeking.includes(candidate.gender)) {
    dealbreakers.push("Le genre recherché ne correspond pas.");
  }

  // 2. Âge
  if (candidate.age < observer.search.minAge || candidate.age > observer.search.maxAge) {
    dealbreakers.push("Vos tranches d'âge recherchées ne correspondent pas.");
  } else {
    satisfiedCount++;
  }

  // 3. Distance
  if (distanceKm > observer.search.maxDistanceKm) {
    dealbreakers.push("La distance dépasse la limite choisie.");
  } else {
    satisfiedCount++;
  }

  // Dimension: Intentions relationnelles
  let intentionsScore: number | null = null;
  if (observer.search.desiredGoals.length > 0 && candidate.intentions.primaryGoal) {
    const goalMatch = observer.search.desiredGoals.includes(candidate.intentions.primaryGoal);
    let exclMatch = true;
    if (
      observer.search.desiredExclusivity &&
      observer.search.desiredExclusivity !== "Peu importe" &&
      candidate.intentions.exclusivity
    ) {
      exclMatch =
        observer.search.desiredExclusivity === candidate.intentions.exclusivity ||
        candidate.intentions.exclusivity === "OPEN_TO_DISCUSS";
    }
    if (!goalMatch && isDealbreaker("primaryGoal", true)) {
      dealbreakers.push("Vos attentes relationnelles principales ne semblent pas correspondre.");
    }
    if (!exclMatch && isDealbreaker("exclusivity", true)) {
      dealbreakers.push("Vos attentes concernant l'exclusivité ne semblent pas correspondre.");
    }
    intentionsScore = (goalMatch ? 0.65 : 0.15) + (exclMatch ? 0.35 : 0.05);
    if (goalMatch && exclMatch) satisfiedCount++;
  } else {
    unknownCount++;
  }

  // Dimension: Projet familial
  let familyScore: number | null = null;
  if (
    observer.search.desiredWantsChildren &&
    observer.search.desiredWantsChildren !== "Peu importe" &&
    candidate.wantsChildren &&
    candidate.wantsChildren !== "UNDISCLOSED"
  ) {
    const exact =
      observer.search.desiredWantsChildren === candidate.wantsChildren ||
      candidate.wantsChildren === "INDECIS";
    if (
      !exact &&
      observer.search.desiredWantsChildren !== "INDECIS" &&
      isDealbreaker("wantsChildren", false)
    ) {
      dealbreakers.push("Vos attentes concernant le projet familial ne semblent pas correspondre.");
    }
    familyScore = exact ? 1 : 0.2;
    if (exact) satisfiedCount++;
  } else {
    unknownCount++;
  }

  // Dimension: Préférences physiques (une donnée manquante n'est JAMAIS éliminatoire)
  const physicalChecks: number[] = [];
  if (observer.search.minHeightCm || observer.search.maxHeightCm) {
    if (candidate.physical.heightCm != null) {
      const minOk = !observer.search.minHeightCm || candidate.physical.heightCm >= observer.search.minHeightCm;
      const maxOk = !observer.search.maxHeightCm || candidate.physical.heightCm <= observer.search.maxHeightCm;
      if ((!minOk || !maxOk) && isDealbreaker("height", false)) {
        dealbreakers.push("Un critère physique défini comme indispensable n'est pas rempli.");
      }
      physicalChecks.push(minOk && maxOk ? 1 : 0.25);
      if (minOk && maxOk) satisfiedCount++;
    } else {
      unknownCount++;
    }
  }
  if (observer.search.desiredBodyTypes.length > 0) {
    if (candidate.physical.bodyType && candidate.physical.bodyType !== "UNDISCLOSED") {
      const match = observer.search.desiredBodyTypes.includes(candidate.physical.bodyType);
      if (!match && isDealbreaker("bodyType", false)) {
        dealbreakers.push("Un critère morphologique indispensable n'est pas rempli.");
      }
      physicalChecks.push(match ? 1 : 0.35);
      if (match) satisfiedCount++;
    } else {
      unknownCount++;
    }
  }
  if (observer.search.desiredSport && observer.search.desiredSport !== "Peu importe") {
    if (candidate.physical.sportLevel && candidate.physical.sportLevel !== "UNDISCLOSED") {
      const match = candidate.physical.sportLevel === observer.search.desiredSport;
      physicalChecks.push(match ? 1 : 0.5);
    } else {
      unknownCount++;
    }
  }
  const physicalScore =
    physicalChecks.length > 0
      ? physicalChecks.reduce((a, b) => a + b, 0) / physicalChecks.length
      : null;

  // Dimension: Mode de vie
  const lifestyleChecks: number[] = [];
  if (observer.search.desiredTobacco && observer.search.desiredTobacco !== "Peu importe") {
    if (candidate.lifestyle.tobacco && candidate.lifestyle.tobacco !== "UNDISCLOSED") {
      const match = observer.search.desiredTobacco === candidate.lifestyle.tobacco;
      if (!match && isDealbreaker("tobacco", false)) {
        dealbreakers.push("Vos habitudes concernant le tabac ne correspondent pas.");
      }
      lifestyleChecks.push(match ? 1 : 0.25);
      if (match) satisfiedCount++;
    } else {
      unknownCount++;
    }
  }
  if (observer.lifestyle.sleepRhythm && candidate.lifestyle.sleepRhythm) {
    lifestyleChecks.push(
      observer.lifestyle.sleepRhythm === candidate.lifestyle.sleepRhythm ? 1 : 0.65
    );
  }
  if (observer.lifestyle.alcohol && candidate.lifestyle.alcohol) {
    lifestyleChecks.push(observer.lifestyle.alcohol === candidate.lifestyle.alcohol ? 1 : 0.65);
  }
  const lifestyleScore =
    lifestyleChecks.length > 0
      ? lifestyleChecks.reduce((a, b) => a + b, 0) / lifestyleChecks.length
      : null;

  // Dimension: Situation pro & financière
  let profFinScore: number | null = null;
  if (!observer.search.ignoreIncome && observer.search.minIncomeBracket) {
    if (candidate.financial.incomeBracket && candidate.financial.incomeBracket !== "UNDISCLOSED") {
      const minR = INCOME_RANK[observer.search.minIncomeBracket] ?? 0;
      const candR = INCOME_RANK[candidate.financial.incomeBracket] ?? 0;
      const ok = candR >= minR;
      if (!ok && isDealbreaker("income", false)) {
        dealbreakers.push("Vos attentes sur la situation financière ne correspondent pas.");
      }
      profFinScore = ok ? 1 : 0.35;
      if (ok) satisfiedCount++;
    } else {
      unknownCount++;
    }
  } else if (observer.professional.careerStability && candidate.professional.careerStability) {
    profFinScore =
      observer.professional.careerStability === candidate.professional.careerStability ? 0.95 : 0.7;
  }

  // Dimension: Valeurs & personnalité
  const valuesScore = jaccardSimilarity(
    [...observer.valuesList, ...observer.personalityTraits],
    [...candidate.valuesList, ...candidate.personalityTraits]
  );

  // Dimension: Centres d'intérêt
  const interestsScore = jaccardSimilarity(observer.interestsList, candidate.interestsList);

  // Dimension: Géographie
  const geoScore = Math.max(
    0.2,
    1 - Math.min(1, distanceKm / Math.max(10, observer.search.maxDistanceKm)) * 0.7
  );

  const dimensions: Record<keyof MatchingDimensionWeights, number | null> = {
    intentions: intentionsScore,
    physical: physicalScore,
    lifestyle: lifestyleScore,
    values: valuesScore,
    professionalFinancial: profFinScore,
    familyProject: familyScore,
    interests: interestsScore,
    geography: geoScore,
  };

  // Pondération dynamique sur les dimensions connues (les inconnues ne comptent pas comme 0%)
  let weightedSum = 0;
  let activeWeightSum = 0;

  (Object.keys(weights) as Array<keyof MatchingDimensionWeights>).forEach((key) => {
    const dimScore = dimensions[key];
    const w = weights[key];
    if (dimScore !== null && w > 0) {
      weightedSum += dimScore * w;
      activeWeightSum += w;
    }
  });

  const normalizedScore =
    activeWeightSum > 0 ? Math.round((weightedSum / activeWeightSum) * 100) : 65;

  return {
    score: Math.max(5, Math.min(99, normalizedScore)),
    dealbreakers,
    satisfiedCount,
    unknownCount,
    dimensions,
  };
}

function toStatus(score: number | null): DimensionBreakdown["status"] {
  if (score === null) return "A_CLARIFIER";
  if (score >= 82) return "TRES_COMPATIBLES";
  if (score >= 60) return "COMPATIBLES";
  return "INCOMPATIBLES";
}

function statusNote(status: DimensionBreakdown["status"]): string {
  switch (status) {
    case "TRES_COMPATIBLES":
      return "Très compatibles";
    case "COMPATIBLES":
      return "Compatibles";
    case "A_CLARIFIER":
      return "À clarifier";
    case "INCOMPATIBLES":
      return "Écart notable";
  }
}

export function computeReciprocalCompatibility(
  personA: MatchablePerson,
  personB: MatchablePerson,
  weights: MatchingDimensionWeights = DEFAULT_MATCHING_WEIGHTS
): CompatibilityResult {
  const distanceKm = haversineKm(
    personA.latitude,
    personA.longitude,
    personB.latitude,
    personB.longitude
  );

  const aToB = evaluateOneWay(personA, personB, distanceKm, weights);
  const bToA = evaluateOneWay(personB, personA, distanceKm, weights);

  const dealbreakerReasons = Array.from(new Set([...aToB.dealbreakers, ...bToA.dealbreakers]));
  const hasDealbreaker = dealbreakerReasons.length > 0;

  let mutualScore = Math.round(Math.sqrt(aToB.score * bToA.score));
  const minCompleteness = Math.min(personA.completenessScore, personB.completenessScore);

  // Règle essentielle : ne jamais afficher 100 % si des informations importantes sont manquantes
  if (minCompleteness < 85 && mutualScore >= 98) {
    mutualScore = 95;
  }

  const dimensionLabels: Record<keyof MatchingDimensionWeights, string> = {
    intentions: "Intentions relationnelles",
    lifestyle: "Mode de vie",
    physical: "Préférences physiques",
    familyProject: "Projet familial",
    professionalFinancial: "Situation pro & finances",
    values: "Valeurs & personnalité",
    interests: "Centres d'intérêt",
    geography: "Proximité géographique",
  };

  const orderedKeys: Array<keyof MatchingDimensionWeights> = [
    "intentions",
    "lifestyle",
    "physical",
    "familyProject",
    "professionalFinancial",
    "values",
    "interests",
    "geography",
  ];

  const breakdown: DimensionBreakdown[] = orderedKeys.map((key) => {
    const sA = aToB.dimensions[key];
    const sB = bToA.dimensions[key];
    let combined: number | null = null;
    if (sA !== null && sB !== null) {
      combined = Math.round(Math.sqrt(sA * sB) * 100);
    } else if (sA !== null) {
      combined = Math.round(sA * 100);
    } else if (sB !== null) {
      combined = Math.round(sB * 100);
    }
    const status = toStatus(combined);
    return {
      key,
      label: dimensionLabels[key],
      score: combined,
      status,
      note: statusNote(status),
    };
  });

  const confidenceLabel =
    minCompleteness >= 80
      ? "Indice de fiabilité élevé"
      : minCompleteness >= 55
        ? "Fiabilité modérée (profil partiel)"
        : "Données partielles : éléments à clarifier";

  return {
    scoreAtoB: aToB.score,
    scoreBtoA: bToA.score,
    mutualScore,
    completenessA: personA.completenessScore,
    completenessB: personB.completenessScore,
    confidenceLabel,
    hasDealbreaker,
    dealbreakerReasons,
    satisfiedCriteriaCount: aToB.satisfiedCount,
    unknownCriteriaCount: aToB.unknownCount,
    breakdown,
  };
}
