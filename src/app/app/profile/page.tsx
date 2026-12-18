"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { computeRealityCheck } from "@/lib/matching/reality-check";
import {
  CULTURE_OPTIONS,
  ETHNIC_ORIGIN_OPTIONS,
  normalizeRelationshipGoal,
  normalizeWantsChildren,
  POLITICAL_ORIENTATION_OPTIONS,
  RACIAL_ORIGIN_OPTIONS,
  RELATIONSHIP_GOALS,
  RelationshipGoalCategory,
  WANTS_CHILDREN_OPTIONS,
} from "@/lib/types";
import { AlertTriangle, BarChart3, Check, Lock, Sparkles } from "lucide-react";

export default function ProfilePage() {
  const [tab, setTab] = useState<"general" | "physical" | "profin" | "intimacy" | "criteria">(
    "general"
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [completeness, setCompleteness] = useState(0);
  const [qualityTips, setQualityTips] = useState<Array<{ level: string; message: string }>>([]);
  const [promptsCatalog, setPromptsCatalog] = useState<
    Array<{ id: string; theme: string; question: string; is_adult_private: number }>
  >([]);

  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [physical, setPhysical] = useState<Record<string, unknown>>({});
  const [professional, setProfessional] = useState<Record<string, unknown>>({});
  const [financial, setFinancial] = useState<Record<string, unknown>>({});
  const [lifestyle, setLifestyle] = useState<Record<string, unknown>>({});
  const [intentions, setIntentions] = useState<Record<string, unknown>>({});
  const [intimacy, setIntimacy] = useState<{
    shareScope: string;
    consentAcknowledged: boolean;
    values: Record<string, string>;
  }>({ shareScope: "PRIVATE", consentAcknowledged: false, values: {} });
  const [promptAnswers, setPromptAnswers] = useState<
    Array<{ promptId: string; answerText: string }>
  >([]);
  const [search, setSearch] = useState<Record<string, unknown>>({});
  const [rules, setRules] = useState<
    Array<{ dimension: string; criterion_key: string; expected_value: string; importance: string }>
  >([]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    const [pRes, cRes] = await Promise.all([fetch("/api/profile"), fetch("/api/criteria")]);
    if (pRes.ok) {
      const d = await pRes.json();
      setProfile(d.profile || {});
      setPhysical(d.physical || {});
      setProfessional(d.professional || {});
      setFinancial(d.financial || {});
      setLifestyle(d.lifestyle || {});
      setIntentions(d.intentions || {});
      setIntimacy(d.intimacy || { shareScope: "PRIVATE", consentAcknowledged: false, values: {} });
      setPromptsCatalog(d.promptsCatalog || []);
      setPromptAnswers(
        (d.promptAnswers || []).map((a: Record<string, unknown>) => ({
          promptId: String(a.prompt_id),
          answerText: String(a.answer_text || ""),
        }))
      );
      setCompleteness(Number(d.profile?.completeness_score || 0));
      setQualityTips(d.qualityTips || []);
      setAvatarUrl(d.media?.[0]?.url ? String(d.media[0].url) : null);
    }
    if (cRes.ok) {
      const c = await cRes.json();
      setSearch(c.search || {});
      setRules(c.rules || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveProfileModules() {
    if (!profile.ethnic_origin || !profile.political_orientation) {
      setStatusMsg(
        "Origine ethnique et orientation politique sont obligatoires (tu peux choisir « Je préfère ne pas répondre » ou « Apolitique »)."
      );
      return;
    }
    setSaving(true);
    setStatusMsg(null);
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile,
        physical,
        professional,
        financial,
        lifestyle,
        intentions,
        intimacy,
        prompts: promptAnswers,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCompleteness(data.completenessScore);
      setStatusMsg("Profil enregistré et indice de complétude mis à jour.");
      await loadAll();
    } else {
      setStatusMsg(data.error || "Erreur d'enregistrement.");
    }
    setSaving(false);
  }

  async function saveCriteria() {
    setSaving(true);
    setStatusMsg(null);
    let parsedGoals: string[] = [];
    try {
      parsedGoals =
        typeof search.desired_goals === "string"
          ? JSON.parse(search.desired_goals)
          : (search.desired_goals as string[]) || [];
    } catch {
      parsedGoals = [];
    }
    let parsedSeeking: string[] = [];
    try {
      parsedSeeking =
        typeof search.seeking_genders === "string"
          ? JSON.parse(search.seeking_genders)
          : (search.seeking_genders as string[]) || [];
    } catch {
      parsedSeeking = [];
    }

    const res = await fetch("/api/criteria", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        search: {
          ...search,
          desired_goals: parsedGoals,
          seeking_genders: parsedSeeking,
        },
        rules,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCompleteness(data.completenessScore);
      setStatusMsg("Critères de recherche et dealbreakers mis à jour.");
    }
    setSaving(false);
  }

  function updateRuleImportance(criterionKey: string, dimension: string, importance: string) {
    setRules((prev) => {
      const idx = prev.findIndex((r) => r.criterion_key === criterionKey);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], importance };
        return copy;
      }
      return [...prev, { dimension, criterion_key: criterionKey, expected_value: "", importance }];
    });
  }

  function getRuleImportance(criterionKey: string): string {
    return rules.find((r) => r.criterion_key === criterionKey)?.importance || "PREFERRED";
  }

  function toggleIntentionGoal(goal: RelationshipGoalCategory) {
    const primary = normalizeRelationshipGoal(String(intentions.primary_goal || "STEADY"));
    const secondary = intentions.secondary_goal
      ? normalizeRelationshipGoal(String(intentions.secondary_goal))
      : null;

    if (primary === goal) {
      if (secondary) {
        setIntentions({ ...intentions, primary_goal: secondary, secondary_goal: null });
      }
      return; // Au moins 1 objectif requis
    }
    if (secondary === goal) {
      setIntentions({ ...intentions, secondary_goal: null });
      return;
    }
    setIntentions({ ...intentions, primary_goal: primary, secondary_goal: goal });
  }

  const realityCheck = useMemo(() => {
    let seeking: string[] = ["Femme", "Homme"];
    try {
      seeking =
        typeof search.seeking_genders === "string"
          ? JSON.parse(search.seeking_genders)
          : (search.seeking_genders as string[]) || ["Femme", "Homme"];
    } catch {
      seeking = ["Femme", "Homme"];
    }
    let goals: RelationshipGoalCategory[] = [];
    try {
      const rawGoals =
        typeof search.desired_goals === "string"
          ? JSON.parse(search.desired_goals)
          : (search.desired_goals as string[]) || [];
      goals = rawGoals.map((g: string) => normalizeRelationshipGoal(g));
    } catch {
      goals = [];
    }
    return computeRealityCheck({
      seekingGenders: seeking,
      minAge: Number(search.min_age || 18),
      maxAge: Number(search.max_age || 45),
      minHeightCm: search.min_height_cm ? Number(search.min_height_cm) : null,
      maxHeightCm: search.max_height_cm ? Number(search.max_height_cm) : null,
      minIncomeBracket: search.min_income_bracket ? String(search.min_income_bracket) : null,
      ignoreIncome: Boolean(search.ignore_income ?? true),
      desiredSport: search.desired_sport ? String(search.desired_sport) : null,
      desiredTobacco: search.desired_tobacco ? String(search.desired_tobacco) : null,
      desiredGoals: goals,
      singlesOnly: true,
    });
  }, [search]);

  if (loading) {
    return (
      <AppShell>
        <div className="p-8 text-sm text-[#666B75]">Chargement du profil...</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt="Photo de profil"
                className="w-14 h-14 rounded-2xl object-cover border border-[#E3E6EC] shrink-0 bg-[#111111]"
              />
            )}
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-extrabold">
                Ton profil prend forme.
              </h1>
              <p className="text-xs text-[#666B75]">
                Complété à <strong className="text-[#111111] tabular-nums">{completeness}%</strong> ·
                Plus tu renseignes d&apos;informations, plus les compatibilités sont précises.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-52 h-2.5 rounded-full bg-[#ECEEF2] overflow-hidden">
            <div
              className="h-full bg-[#1B4BFF] transition-all"
              style={{ width: `${completeness}%` }}
            />
          </div>
        </div>

        {qualityTips.length > 0 && (
          <div className="rounded-[24px] bg-[#EEF2FF] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B4BFF]">
              <Sparkles className="w-4 h-4" />
              <span>Conseils qualité du profil</span>
            </div>
            {qualityTips.map((t, i) => (
              <p key={i} className="text-xs text-[#2E3138]">
                • {t.message}
              </p>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { id: "general", label: "Général & Prompts" },
            { id: "physical", label: "Physique & Mode de vie" },
            { id: "profin", label: "Pro & Finances" },
            { id: "intimacy", label: "Module Intime (Privé)" },
            { id: "criteria", label: "Ce que je recherche" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                tab === t.id
                  ? "bg-[#111111] text-white"
                  : "bg-[#F5F6F8] text-[#2E3138] hover:bg-[#ECEEF2]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] text-[#0E9F6E] px-4 py-2 text-xs font-bold">
            <Check className="w-4 h-4" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-5">
          {tab === "general" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Prénom ou pseudo</label>
                  <input
                    type="text"
                    value={String(profile.display_name || "")}
                    onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Ville / Zone</label>
                  <input
                    type="text"
                    value={String(profile.city || "")}
                    onChange={(e) =>
                      setProfile({ ...profile, city: e.target.value, approximate_area: e.target.value })
                    }
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Exclusivité</label>
                  <select
                    value={String(intentions.exclusivity || "EXCLUSIVE")}
                    onChange={(e) => setIntentions({ ...intentions, exclusivity: e.target.value })}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  >
                    <option value="EXCLUSIVE">Monogame / Exclusive</option>
                    <option value="NON_EXCLUSIVE">Non exclusive</option>
                    <option value="OPEN_TO_DISCUSS">Ouvert(e) à la discussion</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Souhaites-tu avoir des enfants ?
                  </label>
                  <select
                    value={normalizeWantsChildren(String(profile.wants_children || "JE_NE_SAIS_PAS"))}
                    onChange={(e) => setProfile({ ...profile, wants_children: e.target.value })}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  >
                    {WANTS_CHILDREN_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Objectifs relationnels : 3 catégories uniquement (1 ou 2 max) */}
              <div className="space-y-2.5 pt-2 border-t border-[#E3E6EC]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#666B75]">
                    Objectifs relationnels (3 catégories · 1 ou 2 maximum)
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {RELATIONSHIP_GOALS.map((g) => {
                    const pGoal = normalizeRelationshipGoal(
                      String(intentions.primary_goal || "STEADY")
                    );
                    const sGoal = intentions.secondary_goal
                      ? normalizeRelationshipGoal(String(intentions.secondary_goal))
                      : null;
                    const isPrimary = pGoal === g.id;
                    const isSecondary = sGoal === g.id;
                    const active = isPrimary || isSecondary;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleIntentionGoal(g.id)}
                        className={`text-left rounded-2xl p-3.5 border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#111111] text-white border-[#111111]"
                            : "bg-[#F5F6F8] text-[#111111] border-[#E3E6EC]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <span>{g.label}</span>
                          {active && (
                            <span className="px-2 py-0.5 rounded-full bg-[#1B4BFF] text-white text-[10px]">
                              {isPrimary ? "Objectif 1" : "Objectif 2"}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[11px] mt-1 leading-relaxed ${
                            active ? "text-white/75" : "text-[#666B75]"
                          }`}
                        >
                          {g.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Origines, Culture & Orientation politique (RGPD Art. 9) */}
              <div className="space-y-3 pt-2 border-t border-[#E3E6EC]">
                <div className="text-xs font-bold uppercase tracking-wider text-[#666B75]">
                  Origines, culture &amp; orientation politique
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Origine ethnique *
                    </label>
                    <select
                      required
                      value={String(profile.ethnic_origin || "")}
                      onChange={(e) => setProfile({ ...profile, ethnic_origin: e.target.value })}
                      className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                    >
                      <option value="" disabled>
                        Sélectionner...
                      </option>
                      {ETHNIC_ORIGIN_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Orientation politique *
                    </label>
                    <select
                      required
                      value={String(profile.political_orientation || "")}
                      onChange={(e) =>
                        setProfile({ ...profile, political_orientation: e.target.value })
                      }
                      className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                    >
                      <option value="" disabled>
                        Sélectionner...
                      </option>
                      {POLITICAL_ORIENTATION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Culture</label>
                    <select
                      value={String(profile.cultural_background || "Française / Européenne")}
                      onChange={(e) =>
                        setProfile({ ...profile, cultural_background: e.target.value })
                      }
                      className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                    >
                      {CULTURE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Origine raciale (facultatif)
                    </label>
                    <select
                      value={String(profile.racial_origin || "Non renseigné")}
                      onChange={(e) => setProfile({ ...profile, racial_origin: e.target.value })}
                      className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                    >
                      {RACIAL_ORIGIN_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-[11px] text-[#666B75] leading-relaxed">
                  Ces données déclarées ne sont jamais déduites automatiquement ni utilisées à des
                  fins discriminatoires. Leur collecte obligatoire définitive reste soumise à
                  validation juridique RGPD avant lancement commercial.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Présentation claire</label>
                <textarea
                  rows={3}
                  value={String(profile.bio || "")}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] p-3.5 text-sm"
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-[#E3E6EC]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#666B75]">
                    Mes Prompts éditoriaux
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPromptAnswers([
                        ...promptAnswers,
                        { promptId: promptsCatalog[0]?.id || "p_detail", answerText: "" },
                      ])
                    }
                    className="text-xs font-bold text-[#1B4BFF] cursor-pointer"
                  >
                    + Ajouter un prompt
                  </button>
                </div>
                {promptAnswers.map((pa, idx) => (
                  <div key={idx} className="rounded-2xl bg-[#F5F6F8] p-4 space-y-2.5">
                    <select
                      value={pa.promptId}
                      onChange={(e) => {
                        const copy = [...promptAnswers];
                        copy[idx].promptId = e.target.value;
                        setPromptAnswers(copy);
                      }}
                      className="w-full rounded-xl border border-[#E3E6EC] bg-white px-3 py-2 text-xs font-semibold"
                    >
                      {promptsCatalog
                        .filter((p) => p.is_adult_private === 0)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            [{p.theme}] {p.question}
                          </option>
                        ))}
                    </select>
                    <textarea
                      rows={2}
                      value={pa.answerText}
                      onChange={(e) => {
                        const copy = [...promptAnswers];
                        copy[idx].answerText = e.target.value;
                        setPromptAnswers(copy);
                      }}
                      className="w-full rounded-xl border border-[#E3E6EC] bg-white p-3 text-sm"
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "physical" && (
            <div className="space-y-4">
              <div className="text-xs text-[#666B75]">
                <strong className="text-[#111111]">Carte sur table : parlons physique.</strong> Si
                certaines caractéristiques comptent dans tes rencontres, tu peux les renseigner ici.
                Aucune réponse n&apos;est obligatoire.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Taille (cm · facultatif)</label>
                <input
                  type="number"
                  value={physical.height_cm ? String(physical.height_cm) : ""}
                  onChange={(e) => setPhysical({ ...physical, height_cm: e.target.value })}
                  className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Poids (kg · facultatif)</label>
                <input
                  type="number"
                  value={physical.weight_kg ? String(physical.weight_kg) : ""}
                  onChange={(e) => setPhysical({ ...physical, weight_kg: e.target.value })}
                  className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Morphologie descriptive</label>
                <select
                  value={String(physical.body_type || "UNDISCLOSED")}
                  onChange={(e) => setPhysical({ ...physical, body_type: e.target.value })}
                  className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                >
                  <option value="UNDISCLOSED">Je préfère ne pas communiquer</option>
                  <option value="Elancé">Élancé(e)</option>
                  <option value="Athlétique">Athlétique</option>
                  <option value="En V / Athlétique">En V / Sportif</option>
                  <option value="Standard">Standard</option>
                  <option value="Rondeurs assumées">Rondeurs assumées</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Niveau sportif</label>
                <select
                  value={String(physical.sport_level || "UNDISCLOSED")}
                  onChange={(e) => setPhysical({ ...physical, sport_level: e.target.value })}
                  className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                >
                  <option value="UNDISCLOSED">Non communiqué</option>
                  <option value="Régulier (3-4x/sem)">Régulier (3-4x/sem)</option>
                  <option value="Modéré (1-2x/sem)">Modéré (1-2x/sem)</option>
                  <option value="Occasionnel">Occasionnel</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Tabac</label>
                <select
                  value={String(lifestyle.tobacco || "UNDISCLOSED")}
                  onChange={(e) => setLifestyle({ ...lifestyle, tobacco: e.target.value })}
                  className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                >
                  <option value="UNDISCLOSED">Non communiqué</option>
                  <option value="Non-fumeur">Non-fumeur</option>
                  <option value="Occasionnel">Occasionnel</option>
                  <option value="Régulier">Régulier</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Rythme de vie</label>
                <select
                  value={String(lifestyle.sleep_rhythm || "")}
                  onChange={(e) => setLifestyle({ ...lifestyle, sleep_rhythm: e.target.value })}
                  className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                >
                  <option value="">Non renseigné</option>
                  <option value="Couche-tôt">Couche-tôt</option>
                  <option value="Équilibré">Équilibré</option>
                  <option value="Couche-tard">Couche-tard</option>
                </select>
              </div>
            </div>
            </div>
          )}

          {tab === "profin" && (
            <div className="space-y-4">
              <p className="text-xs text-[#666B75]">
                <strong className="text-[#111111]">On peut aussi parler d&apos;argent.</strong>{" "}
                Revenus, stabilité, profession : tu choisis ce que tu renseignes et partages. Une
                information déclarée n&apos;est pas une information vérifiée.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Profession</label>
                  <input
                    type="text"
                    value={String(professional.profession || "")}
                    onChange={(e) =>
                      setProfessional({ ...professional, profession: e.target.value })
                    }
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Statut</label>
                  <select
                    value={String(professional.employment_status || "")}
                    onChange={(e) =>
                      setProfessional({ ...professional, employment_status: e.target.value })
                    }
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  >
                    <option value="">Non renseigné</option>
                    <option value="Salarié">Salarié</option>
                    <option value="Indépendant">Indépendant / Libéral</option>
                    <option value="Dirigeant">Dirigeant / Entrepreneur</option>
                    <option value="Fonctionnaire">Fonctionnaire</option>
                    <option value="Étudiant">Étudiant</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Tranche de revenus annuels (déclaratif)
                  </label>
                  <select
                    value={String(financial.income_bracket || "UNDISCLOSED")}
                    onChange={(e) =>
                      setFinancial({ ...financial, income_bracket: e.target.value })
                    }
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  >
                    <option value="UNDISCLOSED">Je préfère ne pas communiquer</option>
                    <option value="< 25k€">&lt; 25k€</option>
                    <option value="25k€ - 45k€">25k€ - 45k€</option>
                    <option value="45k€ - 70k€">45k€ - 70k€</option>
                    <option value="70k€ - 110k€">70k€ - 110k€</option>
                    <option value="> 110k€">&gt; 110k€</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Visibilité financière</label>
                  <select
                    value={String(financial.visibility || "PRIVATE")}
                    onChange={(e) => setFinancial({ ...financial, visibility: e.target.value })}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  >
                    <option value="PRIVATE">Strictement privée</option>
                    <option value="MATCH_ONLY">Visible uniquement après un match</option>
                    <option value="PUBLIC">Visible sur mon profil</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {tab === "intimacy" && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-2xl bg-[#111111] text-white p-4 text-xs">
                <Lock className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                <div>
                  <strong>Module Intimité chiffré (AES-256-GCM) et privé par défaut.</strong>{" "}
                  Aucune préférence intime n&apos;est publique ni interprétée comme un consentement.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Portée de partage</label>
                  <select
                    value={intimacy.shareScope}
                    onChange={(e) => setIntimacy({ ...intimacy, shareScope: e.target.value })}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  >
                    <option value="PRIVATE">Strictement privée (recommandé)</option>
                    <option value="MATCH_EXPLICIT">Après match et accord explicite</option>
                    <option value="MUTUAL_COMPATIBILITY_ONLY">Compatibilité mutuelle uniquement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Importance dans le couple
                  </label>
                  <input
                    type="text"
                    value={intimacy.values.sexualityImportance || ""}
                    onChange={(e) =>
                      setIntimacy({
                        ...intimacy,
                        values: { ...intimacy.values, sexualityImportance: e.target.value },
                      })
                    }
                    placeholder="Ex. Essentielle, Équilibrée..."
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Limites personnelles & besoin de communication
                </label>
                <textarea
                  rows={2}
                  value={intimacy.values.boundaries || ""}
                  onChange={(e) =>
                    setIntimacy({
                      ...intimacy,
                      values: { ...intimacy.values, boundaries: e.target.value },
                    })
                  }
                  className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] p-3.5 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={intimacy.consentAcknowledged}
                  onChange={(e) =>
                    setIntimacy({ ...intimacy, consentAcknowledged: e.target.checked })
                  }
                  className="accent-[#1B4BFF]"
                />
                <span>
                  Je consens explicitement au traitement protégé de ces préférences (RGPD Art. 9).
                </span>
              </label>
            </div>
          )}

          {tab === "criteria" && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#EEF2FF] p-4 text-xs text-[#111111] space-y-1">
                <div className="font-extrabold uppercase tracking-wider text-[#1B4BFF]">
                  Maintenant, parlons de ce que tu recherches.
                </div>
                <p className="text-[#2E3138]">
                  Tu as le droit de savoir ce qui te plaît. Et tu as le droit de le dire. Tes
                  préférences ne sont pas des obligations pour les autres : chacun garde le contrôle
                  de ses informations et de ses choix.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Âge min</label>
                  <input
                    type="number"
                    min={18}
                    value={Number(search.min_age || 18)}
                    onChange={(e) => setSearch({ ...search, min_age: Number(e.target.value) })}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Âge max</label>
                  <input
                    type="number"
                    max={99}
                    value={Number(search.max_age || 45)}
                    onChange={(e) => setSearch({ ...search, max_age: Number(e.target.value) })}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Distance max (km)</label>
                  <input
                    type="number"
                    min={5}
                    value={Number(search.max_distance_km || 50)}
                    onChange={(e) =>
                      setSearch({ ...search, max_distance_km: Number(e.target.value) })
                    }
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Taille min (cm)</label>
                  <input
                    type="number"
                    value={search.min_height_cm ? String(search.min_height_cm) : ""}
                    onChange={(e) =>
                      setSearch({
                        ...search,
                        min_height_cm: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Taille max (cm)</label>
                  <input
                    type="number"
                    value={search.max_height_cm ? String(search.max_height_cm) : ""}
                    onChange={(e) =>
                      setSearch({
                        ...search,
                        max_height_cm: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Sportivité recherchée</label>
                  <select
                    value={String(search.desired_sport || "Peu importe")}
                    onChange={(e) => setSearch({ ...search, desired_sport: e.target.value })}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-2.5 text-sm"
                  >
                    <option value="Peu importe">Peu importe</option>
                    <option value="Modéré (1-2x/sem)">Modéré (1-2x/sem)</option>
                    <option value="Régulier (3-4x/sem)">Régulier (3-4x/sem)</option>
                    <option value="Quotidien / Très sportif">Quotidien / Très sportif</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Revenus minimums souhaités</label>
                  <select
                    value={search.ignore_income ? "IGNORE" : String(search.min_income_bracket || "45k€ - 70k€")}
                    onChange={(e) => {
                      if (e.target.value === "IGNORE") {
                        setSearch({ ...search, ignore_income: true, min_income_bracket: null });
                      } else {
                        setSearch({
                          ...search,
                          ignore_income: false,
                          min_income_bracket: e.target.value,
                        });
                      }
                    }}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-2.5 text-sm"
                  >
                    <option value="IGNORE">Sans préférence financière</option>
                    <option value="25k€ - 45k€">25 000 € / an min</option>
                    <option value="45k€ - 70k€">45 000 € / an min</option>
                    <option value="70k€ - 110k€">70 000 € / an min</option>
                    <option value="> 100k€">&gt; 100 000 € / an</option>
                    <option value="> 110k€">&gt; 110 000 € / an</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Projet familial</label>
                  <select
                    value={String(search.desired_wants_children || "Peu importe")}
                    onChange={(e) =>
                      setSearch({ ...search, desired_wants_children: e.target.value })
                    }
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-2.5 text-sm"
                  >
                    <option value="Peu importe">Peu importe</option>
                    <option value="OUI">Oui</option>
                    <option value="NON">Non</option>
                    <option value="PEUT_ETRE">Peut-être</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Tabac recherché</label>
                  <select
                    value={String(search.desired_tobacco || "Peu importe")}
                    onChange={(e) => setSearch({ ...search, desired_tobacco: e.target.value })}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-2.5 text-sm"
                  >
                    <option value="Peu importe">Peu importe</option>
                    <option value="Non-fumeur">Non-fumeur</option>
                    <option value="Occasionnel">Occasionnel</option>
                  </select>
                </div>
              </div>

              {/* DELUSIONAL MODE — RÉALITÉ STATISTIQUE FRANCE */}
              <section
                id="reality-check"
                className="rounded-[24px] bg-[#111111] text-white p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#60A5FA]">
                    <BarChart3 className="w-4 h-4" />
                    <span>Delusional Mode · Réalité statistique France</span>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-bold text-[#FBBF24]">
                    {realityCheck.rarityLabel}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-white/5 p-3.5">
                    <div className="text-[11px] text-white/65">Célibataires en France</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums text-[#34D399] mt-0.5">
                      {realityCheck.percentOfSinglesPool} %
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-3.5">
                    <div className="text-[11px] text-white/65">Population adulte 18–64 ans</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums text-white mt-0.5">
                      {realityCheck.percentOfAdultPopulation} %
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-3.5">
                    <div className="text-[11px] text-white/65">Célibataires estimés (FR)</div>
                    <div className="font-display text-2xl font-extrabold tabular-nums text-[#60A5FA] mt-0.5">
                      {realityCheck.estimatedSinglesCount.toLocaleString("fr-FR")}
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm font-medium text-white/95 leading-relaxed">
                  {realityCheck.provocativeVerdict}
                </p>

                <div className="space-y-1.5 pt-2 border-t border-white/10 text-[11px] text-white/75">
                  <div className="font-bold text-white/90">Paramètres croisés &amp; sources :</div>
                  <div className="flex flex-wrap gap-1.5">
                    {realityCheck.factorsUsed.map((f) => (
                      <span key={f.label} className="px-2.5 py-1 rounded-full bg-white/10">
                        {f.label} : <strong className="text-white">{f.factorPct} %</strong>
                      </span>
                    ))}
                  </div>
                  <div>Sources : {realityCheck.sources.join(" · ")}</div>
                </div>

                {realityCheck.insufficientDataWarnings.length > 0 && (
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3 text-[11px] text-amber-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Limites statistiques signalées (aucun chiffre inventé)</span>
                    </div>
                    {realityCheck.insufficientDataWarnings.map((w, idx) => (
                      <p key={idx}>• {w}</p>
                    ))}
                  </div>
                )}

                <p className="text-[10px] text-white/55 leading-relaxed">
                  {realityCheck.reliabilityNote}
                </p>
              </section>

              <div className="pt-3 border-t border-[#E3E6EC] space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#666B75]">
                  Tes non-négociables (un dealbreaker ne remplace jamais le consentement)
                </div>
                {[
                  { key: "primaryGoal", dim: "intentions", label: "Intention relationnelle" },
                  { key: "exclusivity", dim: "intentions", label: "Exclusivité" },
                  { key: "wantsChildren", dim: "familyProject", label: "Projet d'enfants" },
                  { key: "tobacco", dim: "lifestyle", label: "Tabac" },
                  { key: "height", dim: "physical", label: "Plage de taille" },
                ].map((r) => (
                  <div
                    key={r.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5F6F8] px-4 py-3"
                  >
                    <span className="text-xs font-bold">{r.label}</span>
                    <select
                      value={getRuleImportance(r.key)}
                      onChange={(e) => updateRuleImportance(r.key, r.dim, e.target.value)}
                      className="rounded-xl border border-[#E3E6EC] bg-white px-3 py-1.5 text-xs font-semibold"
                    >
                      <option value="NONE">Sans préférence</option>
                      <option value="WISHED">J&apos;aime bien</option>
                      <option value="PREFERRED">Préféré</option>
                      <option value="IMPORTANT">Important</option>
                      <option value="DEALBREAKER">Indispensable (Non-négociable)</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={tab === "criteria" ? saveCriteria : saveProfileModules}
              className="px-7 py-3.5 rounded-full bg-[#1B4BFF] text-white text-sm font-semibold hover:bg-[#103BE0] cursor-pointer"
            >
              {saving
                ? "Enregistrement..."
                : tab === "criteria"
                  ? "Enregistrer mes critères"
                  : "Enregistrer ce module"}
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
