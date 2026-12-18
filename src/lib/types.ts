export type VisibilityLevel = "PUBLIC" | "MATCH_ONLY" | "PRIVATE";
export type VerificationStatus = "VERIFIED" | "DECLARED" | "UNVERIFIED" | "UNDISCLOSED";
export type ImportanceLevel = "NONE" | "WISHED" | "PREFERRED" | "IMPORTANT" | "DEALBREAKER";
export type PlanTier = "FREE" | "PREMIUM" | "GOLD";
export type AdminRoleType = "NONE" | "MODERATOR" | "ADMIN" | "SUPER_ADMIN";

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
  breakdown: DimensionBreakdown[];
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
  relationshipGoal: string | null;
  exclusivity: string | null;
  wantsChildren: string | null;
  hasChildren: string | null;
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
