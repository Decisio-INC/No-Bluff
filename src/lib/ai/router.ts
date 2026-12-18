/**
 * Passerelle IA 4 couches NO BLUFF :
 * 1. Filtre déterministe local instantané (<1ms, zéro fuite de données).
 * 2. Routeur multi-providers optionnel : 9Router / LiteLLM -> Groq Free Tier -> Google AI Studio Free Tier.
 * 3. Fallback déterministe garanti si aucune clé API n'est configurée.
 *
 * Règle RGPD stricte : ne jamais transmettre IntimacyPreferences, données financières brutes ou justificatifs.
 */

export interface ModerationResult {
  allowed: boolean;
  flag: "CLEAN" | "FLAGGED" | "BLOCKED";
  reason: string | null;
  providerUsed: string;
}

const BLOCKED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(connard|salope|pute|fdp|encul[ée]|nique|merde|crevard)\b/i,
    reason: "Propos insultants ou dégradants détectés.",
  },
  {
    pattern: /\b(envoie.*nudes?|photo.*nu[es]?|suce|baise|plan\s*cul\s*forc[ée])\b/i,
    reason: "Sollicitation sexuelle non sollicitée interdite avant consentement mutuel.",
  },
  {
    pattern: /\b(whatsapp|telegram|crypto|bitcoin|investis|virement|western\s*union)\b/i,
    reason: "Sollicitation financière ou redirection externe suspecte détectée.",
  },
  {
    pattern: /(https?:\/\/[^\s]+|bit\.ly|tinyurl\.com)/i,
    reason: "Liens externes désactivés dans les commentaires initiaux par sécurité.",
  },
];

export async function moderateUserText(
  text: string,
  blockedKeywords: string[] = []
): Promise<ModerationResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { allowed: true, flag: "CLEAN", reason: null, providerUsed: "deterministic" };
  }

  for (const rule of BLOCKED_PATTERNS) {
    if (rule.pattern.test(trimmed)) {
      return {
        allowed: false,
        flag: "BLOCKED",
        reason: rule.reason,
        providerUsed: "deterministic-guard",
      };
    }
  }

  const lower = trimmed.toLowerCase();
  for (const kw of blockedKeywords) {
    if (kw.trim() && lower.includes(kw.trim().toLowerCase())) {
      return {
        allowed: false,
        flag: "FLAGGED",
        reason: "Ce message contient un mot masqué par les préférences de sécurité du destinataire.",
        providerUsed: "user-keyword-filter",
      };
    }
  }

  // Enrichissement optionnel via Groq Free Tier ou Routeur 9Router/LiteLLM si configuré
  const groqKey = process.env.GROQ_API_KEY;
  const routerUrl = process.env.AI_ROUTER_BASE_URL;
  const routerKey = process.env.AI_ROUTER_API_KEY;

  if (groqKey || (routerUrl && routerKey)) {
    try {
      const endpoint = groqKey
        ? "https://api.groq.com/openai/v1/chat/completions"
        : `${routerUrl?.replace(/\/$/, "")}/chat/completions`;
      const apiKey = groqKey || routerKey || "";
      const model = groqKey ? "llama-3.3-70b-versatile" : "gemini-2.5-flash";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          max_tokens: 80,
          messages: [
            {
              role: "system",
              content:
                "Tu es un modérateur strict pour une application de rencontre adulte respectueuse. Réponds uniquement par JSON: {\"allowed\": boolean, \"reason\": string|null}. Bloque harcèlement, insultes, menaces, arnaques ou sollicitations sexuelles agressives.",
            },
            { role: "user", content: trimmed },
          ],
        }),
        signal: AbortSignal.timeout(2500),
      });

      if (res.ok) {
        const json = await res.json();
        const raw = json?.choices?.[0]?.message?.content || "";
        const parsed = JSON.parse(raw);
        if (typeof parsed.allowed === "boolean" && !parsed.allowed) {
          return {
            allowed: false,
            flag: "BLOCKED",
            reason: parsed.reason || "Message refusé par la modération.",
            providerUsed: groqKey ? "groq-free-tier" : "ai-router",
          };
        }
        return {
          allowed: true,
          flag: "CLEAN",
          reason: null,
          providerUsed: groqKey ? "groq-free-tier" : "ai-router",
        };
      }
    } catch {
      // Fallback silencieux sur le filtre déterministe
    }
  }

  return { allowed: true, flag: "CLEAN", reason: null, providerUsed: "deterministic" };
}

export async function generateIcebreakers(params: {
  recipientName: string;
  sharedGoal?: string | null;
  visiblePromptQuestion?: string | null;
  visiblePromptAnswer?: string | null;
  visibleInterests?: string[];
}): Promise<{ suggestions: string[]; providerUsed: string }> {
  const deterministic: string[] = [];

  if (params.visiblePromptQuestion && params.visiblePromptAnswer) {
    deterministic.push(
      `Ta réponse sur « ${params.visiblePromptQuestion} » m'a interpellé : qu'est-ce qui t'a amené à voir les choses ainsi ?`
    );
  }
  if (params.visibleInterests && params.visibleInterests.length > 0) {
    deterministic.push(
      `J'ai vu que tu t'intéresses à ${params.visibleInterests[0]} — c'est une passion récente ou de longue date ?`
    );
  }
  if (params.sharedGoal) {
    deterministic.push(
      `On semble alignés sur nos attentes relationnelles : à quoi ressemble une semaine équilibrée pour toi en ce moment ?`
    );
  }
  while (deterministic.length < 3) {
    deterministic.push(
      `Bonjour ${params.recipientName}, quel point de ton profil reflète le mieux ta façon d'aborder une rencontre ?`
    );
  }

  const googleKey = process.env.GOOGLE_AI_STUDIO_API_KEY;
  if (googleKey) {
    try {
      const prompt = `Génère 3 propositions courtes de premier message en français, élégantes, directes et respectueuses pour ${params.recipientName}. N'invente AUCUNE information. Utilise uniquement: prompt="${params.visiblePromptQuestion ?? ""}" réponse="${params.visiblePromptAnswer ?? ""}" intérêts="${(params.visibleInterests ?? []).join(", ")}". Retourne uniquement un tableau JSON de 3 strings.`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${googleKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.5, responseMimeType: "application/json" },
          }),
          signal: AbortSignal.timeout(3000),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return {
            suggestions: parsed.slice(0, 3).map(String),
            providerUsed: "google-ai-studio-free-tier",
          };
        }
      }
    } catch {
      // Fallback déterministe
    }
  }

  return { suggestions: deterministic.slice(0, 3), providerUsed: "deterministic" };
}

export function analyzeProfileQuality(profile: {
  bio: string | null;
  promptsCount: number;
  answers: string[];
  completenessScore: number;
}): Array<{ level: "INFO" | "WARNING"; message: string }> {
  const tips: Array<{ level: "INFO" | "WARNING"; message: string }> = [];

  if (!profile.bio || profile.bio.trim().length < 30) {
    tips.push({
      level: "WARNING",
      message: "Ta présentation est encore courte : ajoute au moins 2 phrases concrètes sur ton quotidien et ce que tu attends.",
    });
  }
  if (profile.promptsCount < 2) {
    tips.push({
      level: "WARNING",
      message: "Ajoute au moins 2 prompts pour donner matière à engager la conversation.",
    });
  }
  const genericPhrases = ["j'aime voyager", "je ne sais pas", "à découvrir", "demande-moi"];
  for (const ans of profile.answers) {
    const trimmed = ans.trim();
    if (trimmed.length < 18 || genericPhrases.some((g) => trimmed.toLowerCase().includes(g))) {
      tips.push({
        level: "INFO",
        message: `La réponse « ${trimmed.slice(0, 32)}… » gagnerait à être plus précise pour éviter les échanges vagues.`,
      });
    }
  }
  if (profile.completenessScore < 65) {
    tips.push({
      level: "INFO",
      message: `Complétude actuelle : ${profile.completenessScore} %. Compléter tes critères augmente la fiabilité de ton score de compatibilité.`,
    });
  }

  if (tips.length === 0) {
    tips.push({
      level: "INFO",
      message: "Profil clair, structuré et cohérent : tes attentes sont lisibles sans ambiguïté.",
    });
  }
  return tips;
}
