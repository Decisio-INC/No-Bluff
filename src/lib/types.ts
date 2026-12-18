export type VisibilityLevel = "PUBLIC" | "MATCH_ONLY" | "PRIVATE";
export type VerificationStatus = "VERIFIED" | "DECLARED" | "UNVERIFIED" | "UNDISCLOSED";
export type ImportanceLevel = "NONE" | "WISHED" | "PREFERRED" | "IMPORTANT" | "DEALBREAKER";
export type PlanTier = "FREE" | "PREMIUM" | "GOLD";
export type AdminRoleType = "NONE" | "MODERATOR" | "ADMIN" | "SUPER_ADMIN";

export type RelationshipGoalCategory = "LIGHT" | "STEADY" | "MARRIAGE_FAMILY";
export type WantsChildrenOption = "OUI" | "NON" | "PEUT_ETRE" | "JE_NE_SAIS_PAS";

export const RELATIONSHIP_GOALS: Array<{
  id: RelationshipGoalCategory;
  label: string;
  description: string;
}> = [
  {
    id: "LIGHT",
    label: "Relation légère",
    description: "Rencontre, découverte et relation légère, sans projection sérieuse immédiate.",
  },
  {
    id: "STEADY",
    label: "Relation suivie",
    description:
      "Recherche d'une relation régulière et durable, sans obligation de mariage ou de projet parental.",
  },
  {
    id: "MARRIAGE_FAMILY",
    label: "Mariage / enfants",
    description:
      "Recherche d'un partenaire pour construire une relation avec un projet de mariage et de famille.",
  },
];

export const WANTS_CHILDREN_OPTIONS: Array<{ id: WantsChildrenOption; label: string }> = [
  { id: "OUI", label: "Oui" },
  { id: "NON", label: "Non" },
  { id: "PEUT_ETRE", label: "Peut-être" },
  { id: "JE_NE_SAIS_PAS", label: "Je ne sais pas" },
];

export const ETHNIC_ORIGIN_OPTIONS = [
  "Européenne",
  "Nord-Africaine / Maghrébine",
  "Subsaharienne",
  "Moyen-Orientale",
  "Asiatique de l'Est / Sud-Est",
  "Sud-Asiatique",
  "Latino-Américaine",
  "Caribéenne / Outre-mer",
  "Métissée / Multiple",
  "Autre",
  "Je préfère ne pas répondre",
] as const;

export const RACIAL_ORIGIN_OPTIONS = [
  "Non renseigné",
  "Blanc / Caucasien",
  "Noir / Afro-descendant",
  "Maghrébin / Arabe",
  "Asiatique",
  "Métis / Multiracial",
  "Autre",
  "Je préfère ne pas répondre",
] as const;

export const CULTURE_OPTIONS = [
  "Française / Européenne",
  "Méditerranéenne",
  "Maghrébine",
  "Africaine subsaharienne",
  "Caribéenne / Ultramarine",
  "Asiatique",
  "Moyen-Orientale",
  "Latino-américaine",
  "Anglo-saxonne / Nord-américaine",
  "Multiculturelle / Cosmopolite",
  "Autre",
  "Je préfère ne pas répondre",
] as const;

export const POLITICAL_ORIENTATION_OPTIONS = [
  "Apolitique",
  "Extrême gauche",
  "Gauche",
  "Écologiste",
  "Centre",
  "Droite",
  "Extrême droite",
  "Libéral / Libertarien",
  "Autre sensibilité",
  "Je préfère ne pas répondre",
] as const;

export function normalizeRelationshipGoal(raw: string | null | undefined): RelationshipGoalCategory {
  switch (raw) {
    case "LIGHT":
    case "NON_EXCLUSIVE":
    case "CASUAL":
    case "DISCOVERY":
    case "FRIENDSHIP":
      return "LIGHT";
    case "MARRIAGE_FAMILY":
    case "MARRIAGE":
      return "MARRIAGE_FAMILY";
    case "STEADY":
    case "SERIOUS":
    case "LONG_TERM_NO_MARRIAGE":
    default:
      return "STEADY";
  }
}

export function normalizeWantsChildren(raw: string | null | undefined): WantsChildrenOption {
  switch (raw) {
    case "OUI":
      return "OUI";
    case "NON":
      return "NON";
    case "PEUT_ETRE":
    case "INDECIS":
      return "PEUT_ETRE";
    case "JE_NE_SAIS_PAS":
    case "UNDISCLOSED":
    default:
      return "JE_NE_SAIS_PAS";
  }
}

export function getRelationshipGoalLabel(goal: string | null | undefined): string {
  const norm = normalizeRelationshipGoal(goal);
  return RELATIONSHIP_GOALS.find((g) => g.id === norm)?.label || "Relation suivie";
}

export function getWantsChildrenLabel(val: string | null | undefined): string {
  const norm = normalizeWantsChildren(val);
  return WANTS_CHILDREN_OPTIONS.find((o) => o.id === norm)?.label || "Je ne sais pas";
}

export interface MatchingDimensionWeights {
  intentions: number;
  physical: number;
  lifestyle: number;
  values: number;
  professionalFinancial: number;
  familyProject: number;
  interests: number;
  geography: number;
}

export const DEFAULT_MATCHING_WEIGHTS: MatchingDimensionWeights = {
  intentions: 20,
  physical: 20,
  lifestyle: 15,
  values: 15,
  professionalFinancial: 10,
  familyProject: 10,
  interests: 5,
  geography: 5,
};

export interface DimensionBreakdown {
  key: keyof MatchingDimensionWeights;
  label: string;
  score: number | null; // null = données manquantes, ne pas pénaliser
  status: "TRES_COMPATIBLES" | "COMPATIBLES" | "A_CLARIFIER" | "INCOMPATIBLES";
  note: string;
}

export interface ObjectiveCompatibilityScore {
  goal: RelationshipGoalCategory;
  label: string;
  score: number;
  mutual: boolean;
  relationToUsers: "COMMUN" | "OBJECTIF_A" | "OBJECTIF_B";
  note: string;
}

export interface CompatibilityResult {
  scoreAtoB: number;
  scoreBtoA: number;
  mutualScore: number;
  completenessA: number;
  completenessB: number;
  confidenceLabel: string;
  hasDealbreaker: boolean;
  dealbreakerReasons: string[];
  satisfiedCriteriaCount: number;
  unknownCriteriaCount: number;
  objectiveScores: ObjectiveCompatibilityScore[];
  bestMeetingGoal: {
    goal: RelationshipGoalCategory;
    label: string;
    score: number;
    summary: string;
  };
  breakdown: DimensionBreakdown[];
}

export interface RealityCheckInput {
  seekingGenders: string[];
  minAge: number;
  maxAge: number;
  minHeightCm?: number | null;
  maxHeightCm?: number | null;
  minIncomeBracket?: string | null;
  ignoreIncome?: boolean;
  desiredSport?: string | null;
  desiredTobacco?: string | null;
  desiredBodyTypes?: string[];
  desiredGoals?: RelationshipGoalCategory[];
  singlesOnly?: boolean;
}

export interface RealityCheckResult {
  percentOfAdultPopulation: number;
  percentOfSinglesPool: number;
  estimatedFranceAdultsCount: number;
  estimatedSinglesCount: number;
  rarityLabel: string;
  provocativeVerdict: string;
  factorsUsed: Array<{ label: string; factorPct: number; source: string }>;
  insufficientDataWarnings: string[];
  sources: string[];
  reliabilityNote: string;
}

export interface PublicProfileCard {
  userId: string;
  displayName: string;
  age: number;
  gender: string;
  city: string;
  approximateArea: string;
  distanceKm: number;
  bio: string | null;
  profession: string | null;
  sector: string | null;
  relationshipGoal: RelationshipGoalCategory | null;
  secondaryGoal: RelationshipGoalCategory | null;
  exclusivity: string | null;
  wantsChildren: WantsChildrenOption | null;
  hasChildren: string | null;
  ethnicOrigin: string | null;
  racialOrigin: string | null;
  culturalBackground: string | null;
  politicalOrientation: string | null;
  completenessScore: number;
  verifications: {
    email: VerificationStatus;
    phone: VerificationStatus;
    selfie: VerificationStatus;
    identity: VerificationStatus;
    professional: VerificationStatus;
  };
  physicalHighlights: Array<{ key: string; label: string; value: string; unit?: string }>;
  lifestyleHighlights: Array<{ key: string; label: string; value: string }>;
  financialSummary: { label: string; status: VerificationStatus } | null;
  media: Array<{
    id: string;
    url: string;
    mediaType: "PHOTO" | "VIDEO" | "AUDIO";
    isPrimary: boolean;
    caption: string | null;
    promptId: string | null;
  }>;
  prompts: Array<{
    id: string;
    promptId: string;
    theme: string;
    question: string;
    answerText: string | null;
    audioUrl: string | null;
    videoUrl: string | null;
    endorsedBy: string | null;
  }>;
  compatibility?: CompatibilityResult;
}
