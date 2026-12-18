import {
  CompatibilityResult,
  DEFAULT_MATCHING_WEIGHTS,
  DimensionBreakdown,
  getRelationshipGoalLabel,
  ImportanceLevel,
  MatchingDimensionWeights,
  normalizeRelationshipGoal,
  normalizeWantsChildren,
  ObjectiveCompatibilityScore,
  RelationshipGoalCategory,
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
  ethnicOrigin?: string | null;
  racialOrigin?: string | null;
  culturalBackground?: string | null;
  politicalOrientation?: string | null;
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
    secondaryGoal?: string | null;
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
  "> 100k€": 5,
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
  return Math.min(
    1,
    (intersection / Math.min(setA.size, setB.size)) * 0.75 + (intersection / union) * 0.25
  );
}

function extractGoals(person: MatchablePerson): RelationshipGoalCategory[] {
  const out: RelationshipGoalCategory[] = [];
  if (person.intentions.primaryGoal) {
    out.push(normalizeRelationshipGoal(person.intentions.primaryGoal));
  }
  if (person.intentions.secondaryGoal) {
    const sec = normalizeRelationshipGoal(person.intentions.secondaryGoal);
    if (!out.includes(sec)) out.push(sec);
  }
  if (out.length === 0 && person.search.desiredGoals.length > 0) {
    for (const g of person.search.desiredGoals.slice(0, 2)) {
      const norm = normalizeRelationshipGoal(g);
      if (!out.includes(norm)) out.push(norm);
    }
  }
  return out.length > 0 ? out : ["STEADY"];
}

function isUndisclosed(val: string | null | undefined): boolean {
  if (!val) return true;
  const low = val.trim().toLowerCase();
  return low === "" || low === "non renseigné" || low === "je préfère ne pas répondre" || low === "undisclosed";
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

  // 2. Âge (sans jamais déduire ni noter une fertilité à partir de l'âge)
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

  // 4. Dimension: Objectifs relationnels (1 ou 2 objectifs parmi LIGHT | STEADY | MARRIAGE_FAMILY)
  const obsGoals = extractGoals(observer);
  const candGoals = extractGoals(candidate);
  const sharedGoals = obsGoals.filter((g) => candGoals.includes(g));
  let intentionsScore: number | null = null;

  if (sharedGoals.length > 0) {
    const primaryAligned =
      obsGoals[0] === candGoals[0] ? 1.0 : sharedGoals.length > 0 ? 0.88 : 0.7;
    intentionsScore = primaryAligned;
    satisfiedCount++;
  } else {
    // Pas d'objectif identique : vérifier compatibilité adjacente vs incompatibilité franche
    const adjacent =
      (obsGoals.includes("LIGHT") && candGoals.includes("STEADY")) ||
      (obsGoals.includes("STEADY") && candGoals.includes("LIGHT")) ||
      (obsGoals.includes("STEADY") && candGoals.includes("MARRIAGE_FAMILY")) ||
      (obsGoals.includes("MARRIAGE_FAMILY") && candGoals.includes("STEADY"));
    if (!adjacent && isDealbreaker("primaryGoal", true)) {
      dealbreakers.push("Aucun de vos objectifs relationnels (Légère / Suivie / Mariage-enfants) ne coïncide.");
    }
    intentionsScore = adjacent ? 0.48 : 0.16;
  }

  // 5. Dimension: Projet familial (« Souhaites-tu avoir des enfants ? » : OUI | NON | PEUT_ETRE | JE_NE_SAIS_PAS)
  let familyScore: number | null = null;
  const obsChild = normalizeWantsChildren(observer.wantsChildren);
  const candChild = normalizeWantsChildren(candidate.wantsChildren);
  const involvesMarriageFamily =
    obsGoals.includes("MARRIAGE_FAMILY") || candGoals.includes("MARRIAGE_FAMILY");

  if (candChild === "JE_NE_SAIS_PAS") {
    // Information inconnue/incertaine : ne jamais pénaliser comme incompatibilité
    unknownCount++;
  } else if (
    observer.search.desiredWantsChildren &&
    observer.search.desiredWantsChildren !== "Peu importe"
  ) {
    const wanted = normalizeWantsChildren(observer.search.desiredWantsChildren);
    const exact = wanted === candChild || candChild === "PEUT_ETRE";
    if (!exact && wanted !== "PEUT_ETRE" && wanted !== "JE_NE_SAIS_PAS" && isDealbreaker("wantsChildren", false)) {
      dealbreakers.push("Vos réponses sur le souhait d'enfants sont incompatibles.");
    }
    familyScore = wanted === candChild ? 1 : candChild === "PEUT_ETRE" ? 0.65 : 0.15;
    if (exact) satisfiedCount++;
  } else if (obsChild !== "JE_NE_SAIS_PAS") {
    if (obsChild === candChild) {
      familyScore = 1;
      satisfiedCount++;
    } else if (obsChild === "PEUT_ETRE" || candChild === "PEUT_ETRE") {
      familyScore = 0.65;
    } else {
      // OUI vs NON : très critique pour Mariage / enfants, neutre/modéré pour Relation légère
      familyScore = involvesMarriageFamily ? 0.15 : 0.55;
      if (obsGoals.length === 1 && obsGoals[0] === "MARRIAGE_FAMILY" && isDealbreaker("wantsChildren", false)) {
        dealbreakers.push("Divergence nette sur le projet d'enfants pour l'objectif Mariage / enfants.");
      }
    }
  } else {
    unknownCount++;
  }

  // 6. Dimension: Préférences physiques (donnée manquante = jamais éliminatoire)
  const physicalChecks: number[] = [];
  if (observer.search.minHeightCm || observer.search.maxHeightCm) {
    if (candidate.physical.heightCm != null) {
      const minOk =
        !observer.search.minHeightCm || candidate.physical.heightCm >= observer.search.minHeightCm;
      const maxOk =
        !observer.search.maxHeightCm || candidate.physical.heightCm <= observer.search.maxHeightCm;
      if ((!minOk || !maxOk) && isDealbreaker("height", false)) {
        dealbreakers.push("Un critère de taille défini comme indispensable n'est pas rempli.");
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

  // 7. Dimension: Mode de vie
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

  // 8. Dimension: Situation pro & financière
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

  // 9. Dimension: Valeurs, personnalité & culture (sans pénaliser « Je préfère ne pas répondre »)
  const baseValues = jaccardSimilarity(
    [...observer.valuesList, ...observer.personalityTraits],
    [...candidate.valuesList, ...candidate.personalityTraits]
  );
  const culturalSignals: number[] = [];
  if (baseValues !== null) culturalSignals.push(baseValues);
  if (!isUndisclosed(observer.culturalBackground) && !isUndisclosed(candidate.culturalBackground)) {
    culturalSignals.push(
      observer.culturalBackground === candidate.culturalBackground ? 1 : 0.65
    );
  } else if (isUndisclosed(candidate.culturalBackground)) {
    unknownCount++;
  }
  if (!isUndisclosed(observer.politicalOrientation) && !isUndisclosed(candidate.politicalOrientation)) {
    if (
      observer.politicalOrientation === "Apolitique" ||
      candidate.politicalOrientation === "Apolitique"
    ) {
      culturalSignals.push(0.75);
    } else if (observer.politicalOrientation === candidate.politicalOrientation) {
      culturalSignals.push(1.0);
    } else {
      culturalSignals.push(0.5);
    }
  } else if (isUndisclosed(candidate.politicalOrientation)) {
    unknownCount++;
  }
  const valuesScore =
    culturalSignals.length > 0
      ? culturalSignals.reduce((a, b) => a + b, 0) / culturalSignals.length
      : null;

  // 10. Centres d'intérêt & Géographie
  const interestsScore = jaccardSimilarity(observer.interestsList, candidate.interestsList);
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

function computeScoreForSpecificObjective(
  goal: RelationshipGoalCategory,
  personA: MatchablePerson,
  personB: MatchablePerson,
  baseDimensions: Record<keyof MatchingDimensionWeights, number | null>
): ObjectiveCompatibilityScore {
  const goalsA = extractGoals(personA);
  const goalsB = extractGoals(personB);
  const hasA = goalsA.includes(goal);
  const hasB = goalsB.includes(goal);

  let intentMatch = 0.2;
  if (hasA && hasB) {
    intentMatch = goalsA[0] === goal && goalsB[0] === goal ? 1.0 : 0.9;
  } else if (hasA || hasB) {
    const otherGoals = hasA ? goalsB : goalsA;
    if (goal === "LIGHT" && otherGoals.includes("STEADY")) intentMatch = 0.52;
    else if (goal === "STEADY" && (otherGoals.includes("LIGHT") || otherGoals.includes("MARRIAGE_FAMILY")))
      intentMatch = 0.56;
    else if (goal === "MARRIAGE_FAMILY" && otherGoals.includes("STEADY")) intentMatch = 0.45;
    else intentMatch = 0.16; // ex. Relation légère vs Mariage / enfants strictement opposé
  }

  // Pondération spécifique par catégorie relationnelle (jamais de mélange opaque)
  const childA = normalizeWantsChildren(personA.wantsChildren);
  const childB = normalizeWantsChildren(personB.wantsChildren);
  let famAdj = baseDimensions.familyProject;
  if (goal === "LIGHT") {
    famAdj = null; // Le projet d'enfants n'intervient pas sur une relation légère
  } else if (goal === "STEADY") {
    // Relation suivie : sans obligation parentale, divergence douce seulement
    if (famAdj !== null && famAdj < 0.4) famAdj = 0.65;
  } else if (goal === "MARRIAGE_FAMILY") {
    if (childA === "OUI" && childB === "OUI") famAdj = 1.0;
    else if (
      (childA === "OUI" && childB === "NON") ||
      (childA === "NON" && childB === "OUI")
    ) {
      famAdj = 0.08;
    } else if (childA === "PEUT_ETRE" || childB === "PEUT_ETRE") {
      famAdj = 0.62;
    }
  }

  const profileWeights: Record<RelationshipGoalCategory, MatchingDimensionWeights> = {
    LIGHT: {
      intentions: 32,
      physical: 26,
      lifestyle: 18,
      values: 10,
      professionalFinancial: 4,
      familyProject: 0,
      interests: 5,
      geography: 5,
    },
    STEADY: {
      intentions: 28,
      physical: 18,
      lifestyle: 18,
      values: 18,
      professionalFinancial: 8,
      familyProject: 0,
      interests: 5,
      geography: 5,
    },
    MARRIAGE_FAMILY: {
      intentions: 28,
      physical: 12,
      lifestyle: 12,
      values: 18,
      professionalFinancial: 10,
      familyProject: 15,
      interests: 2,
      geography: 3,
    },
  };

  const dimsForGoal: Record<keyof MatchingDimensionWeights, number | null> = {
    ...baseDimensions,
    intentions: intentMatch,
    familyProject: famAdj,
  };

  const wMap = profileWeights[goal];
  let sum = 0;
  let wSum = 0;
  (Object.keys(wMap) as Array<keyof MatchingDimensionWeights>).forEach((k) => {
    const val = dimsForGoal[k];
    const w = wMap[k];
    if (val !== null && w > 0) {
      sum += val * w;
      wSum += w;
    }
  });

  let score = wSum > 0 ? Math.round((sum / wSum) * 100) : 50;
  // Plafonnement honnête lorsqu'un seul utilisateur souhaite cet objectif ou en cas d'opposition familiale
  if (!(hasA && hasB)) {
    score = Math.min(score, intentMatch < 0.25 ? 24 : 58);
  }
  if (goal === "MARRIAGE_FAMILY" && famAdj !== null && famAdj <= 0.15) {
    score = Math.min(score, 22);
  }
  score = Math.max(5, Math.min(98, score));

  const relationToUsers: ObjectiveCompatibilityScore["relationToUsers"] =
    hasA && hasB ? "COMMUN" : hasA ? "OBJECTIF_A" : "OBJECTIF_B";

  const note =
    relationToUsers === "COMMUN"
      ? score >= 75
        ? "Objectif partagé · fort alignement"
        : "Objectif partagé · points à ajuster"
      : relationToUsers === "OBJECTIF_A"
        ? "Dans tes objectifs uniquement"
        : "Dans ses objectifs uniquement";

  return {
    goal,
    label: getRelationshipGoalLabel(goal),
    score,
    mutual: hasA && hasB,
    relationToUsers,
    note,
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

  const dimensionLabels: Record<keyof MatchingDimensionWeights, string> = {
    intentions: "Objectifs relationnels",
    lifestyle: "Mode de vie",
    physical: "Attentes physiques",
    familyProject: "Projet familial",
    professionalFinancial: "Pro & finances",
    values: "Valeurs & culture",
    interests: "Centres d'intérêt",
    geography: "Proximité géographique",
  };

  const orderedKeys: Array<keyof MatchingDimensionWeights> = [
    "intentions",
    "physical",
    "values",
    "lifestyle",
    "professionalFinancial",
    "familyProject",
    "interests",
    "geography",
  ];

  const combinedRawDims: Record<keyof MatchingDimensionWeights, number | null> = {
    intentions: null,
    physical: null,
    lifestyle: null,
    values: null,
    professionalFinancial: null,
    familyProject: null,
    interests: null,
    geography: null,
  };

  const breakdown: DimensionBreakdown[] = orderedKeys.map((key) => {
    const sA = aToB.dimensions[key];
    const sB = bToA.dimensions[key];
    let combined: number | null = null;
    let combinedUnit: number | null = null;
    if (sA !== null && sB !== null) {
      combinedUnit = Math.sqrt(sA * sB);
      combined = Math.round(combinedUnit * 100);
    } else if (sA !== null) {
      combinedUnit = sA;
      combined = Math.round(sA * 100);
    } else if (sB !== null) {
      combinedUnit = sB;
      combined = Math.round(sB * 100);
    }
    combinedRawDims[key] = combinedUnit;
    const status = toStatus(combined);
    return {
      key,
      label: dimensionLabels[key],
      score: combined,
      status,
      note: statusNote(status),
    };
  });

  // Calcul distinct par objectif présent chez A ou B (jamais mélangés sans explication)
  const goalsA = extractGoals(personA);
  const goalsB = extractGoals(personB);
  const activeGoals: RelationshipGoalCategory[] = [];
  for (const g of [...goalsA, ...goalsB]) {
    if (!activeGoals.includes(g)) activeGoals.push(g);
  }

  const objectiveScores = activeGoals
    .map((g) => computeScoreForSpecificObjective(g, personA, personB, combinedRawDims))
    .sort((x, y) => {
      if (x.mutual !== y.mutual) return x.mutual ? -1 : 1;
      return y.score - x.score;
    });

  const bestObj = objectiveScores[0];
  let mutualScore = bestObj ? bestObj.score : Math.round(Math.sqrt(aToB.score * bToA.score));
  const minCompleteness = Math.min(personA.completenessScore, personB.completenessScore);

  if (minCompleteness < 85 && mutualScore >= 98) {
    mutualScore = 95;
  }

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
    objectiveScores,
    bestMeetingGoal: {
      goal: bestObj.goal,
      label: bestObj.label,
      score: mutualScore,
      summary: bestObj.mutual
        ? `Meilleur point de rencontre : ${bestObj.label} (${mutualScore} %)`
        : `Objectif le plus proche : ${bestObj.label} (${mutualScore} %)`,
    },
    breakdown,
  };
}
