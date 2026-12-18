"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NoBluffLogo } from "@/components/NoBluffLogo";
import {
  CULTURE_OPTIONS,
  ETHNIC_ORIGIN_OPTIONS,
  POLITICAL_ORIENTATION_OPTIONS,
  RACIAL_ORIGIN_OPTIONS,
  RELATIONSHIP_GOALS,
  RelationshipGoalCategory,
  WANTS_CHILDREN_OPTIONS,
} from "@/lib/types";
import { ArrowLeft, ShieldAlert, Sparkles } from "lucide-react";

const DEMO_ACCOUNTS = [
  { email: "camille@demo.nobluff.fr", label: "Camille · 31 ans · Relation sérieuse (Premium)" },
  { email: "lucas@demo.nobluff.fr", label: "Lucas · 33 ans · Relation sérieuse (Gold)" },
  { email: "ines@demo.nobluff.fr", label: "Inès · 29 ans · Non-exclusif assumé (Gratuit)" },
  { email: "admin@nobluff.fr", label: "Admin NO BLUFF · Modération & Analytics" },
];

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [loginEmail, setLoginEmail] = useState("camille@demo.nobluff.fr");
  const [loginPassword, setLoginPassword] = useState("NoBluffDemo2026!");

  const [step, setStep] = useState<1 | 2>(1);
  const [reg, setReg] = useState({
    email: "",
    password: "",
    birthDate: "1994-05-15",
    displayName: "",
    gender: "Femme",
    seekingGenders: ["Homme"],
    city: "Paris",
    primaryGoal: "STEADY" as RelationshipGoalCategory,
    secondaryGoal: null as RelationshipGoalCategory | null,
    exclusivity: "EXCLUSIVE",
    wantsChildren: "OUI",
    ethnicOrigin: "",
    racialOrigin: "Non renseigné",
    culturalBackground: "Française / Européenne",
    politicalOrientation: "",
    acceptTerms: true,
    acceptPrivacy: true,
  });

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Connexion impossible.");
      } else {
        router.push(loginEmail === "admin@nobluff.fr" ? "/app/admin" : "/app");
      }
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(email: string) {
    setLoginEmail(email);
    setLoginPassword("NoBluffDemo2026!");
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "NoBluffDemo2026!" }),
      });
      if (res.ok) {
        router.push(email === "admin@nobluff.fr" ? "/app/admin" : "/app");
      } else {
        const data = await res.json();
        setError(data.error || "Erreur de connexion démo.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reg),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Inscription impossible.");
      } else {
        router.push("/app/profile");
      }
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }

  function toggleSeeking(g: string) {
    setReg((prev) => {
      const exists = prev.seekingGenders.includes(g);
      const next = exists
        ? prev.seekingGenders.filter((x) => x !== g)
        : [...prev.seekingGenders, g];
      return { ...prev, seekingGenders: next.length ? next : [g] };
    });
  }

  function toggleGoal(goal: RelationshipGoalCategory) {
    setReg((prev) => {
      if (prev.primaryGoal === goal) {
        if (prev.secondaryGoal) {
          return { ...prev, primaryGoal: prev.secondaryGoal, secondaryGoal: null };
        }
        return prev; // au moins 1 objectif requis
      }
      if (prev.secondaryGoal === goal) {
        return { ...prev, secondaryGoal: null };
      }
      // Ajouter en 2e objectif (max 2)
      return { ...prev, secondaryGoal: goal };
    });
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#111111] px-4 py-8">
      <div className="max-w-lg mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#666B75] hover:text-[#111111]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à l&apos;accueil</span>
        </Link>

        <div className="rounded-[32px] bg-white border border-[#E3E6EC] p-6 md:p-8 space-y-6">
          <div className="space-y-3">
            <NoBluffLogo size="md" showTagline />
            <h1 className="font-display text-2xl font-extrabold">
              {mode === "login"
                ? "Content de te revoir."
                : "Bienvenue sur NO BLUFF."}
            </h1>
            <p className="text-xs text-[#666B75] leading-relaxed">
              {mode === "login"
                ? "Tes critères. Tes envies. Tes attentes. Sur la table."
                : "Ici, pas besoin de jouer un rôle. Tu as des critères et tu sais ce que tu recherches ? C'est précisément pour ça qu'on est là."}
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-full p-1 bg-[#F5F6F8]">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                mode === "login" ? "bg-[#111111] text-white" : "text-[#666B75]"
              }`}
            >
              J&apos;ai déjà un compte
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                mode === "register" ? "bg-[#111111] text-white" : "text-[#666B75]"
              }`}
            >
              Je commence
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-2xl bg-[#FEF2F2] p-3.5 text-xs text-[#DC2626] font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === "login" ? (
            <>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Adresse e-mail</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm outline-none focus:border-[#1B4BFF] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Mot de passe</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm outline-none focus:border-[#1B4BFF] focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#1B4BFF] text-white py-3.5 text-sm font-semibold hover:bg-[#103BE0] transition-colors cursor-pointer"
                >
                  {loading ? "Connexion..." : "Accéder à NO BLUFF"}
                </button>
              </form>

              <div className="pt-5 border-t border-[#E3E6EC] space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#111111]">
                  <Sparkles className="w-3.5 h-3.5 text-[#1B4BFF]" />
                  <span>Comptes de démonstration (accès 1 clic)</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() => quickLogin(acc.email)}
                      className="text-left px-4 py-3 rounded-2xl bg-[#F5F6F8] hover:bg-[#EEF2FF] hover:text-[#1B4BFF] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="text-xs font-bold text-[#666B75]">
                Étape {step} / 2 ·{" "}
                {step === 1 ? "Identité & Majorité" : "Profil de base & Intentions"}
              </div>

              {step === 1 ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Adresse e-mail</label>
                    <input
                      type="email"
                      required
                      value={reg.email}
                      onChange={(e) => setReg({ ...reg, email: e.target.value })}
                      className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Mot de passe (8 caractères min.)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={reg.password}
                      onChange={(e) => setReg({ ...reg, password: e.target.value })}
                      className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Date de naissance (18+ requis)
                    </label>
                    <input
                      type="date"
                      required
                      value={reg.birthDate}
                      onChange={(e) => setReg({ ...reg, birthDate: e.target.value })}
                      className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="w-full rounded-full bg-[#111111] text-white py-3.5 text-sm font-semibold cursor-pointer"
                  >
                    Continuer →
                  </button>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Prénom</label>
                      <input
                        type="text"
                        required
                        value={reg.displayName}
                        onChange={(e) => setReg({ ...reg, displayName: e.target.value })}
                        className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Ville</label>
                      <input
                        type="text"
                        required
                        value={reg.city}
                        onChange={(e) => setReg({ ...reg, city: e.target.value })}
                        className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Genre</label>
                      <select
                        value={reg.gender}
                        onChange={(e) => setReg({ ...reg, gender: e.target.value })}
                        className="w-full rounded-2xl border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm"
                      >
                        <option value="Femme">Femme</option>
                        <option value="Homme">Homme</option>
                        <option value="Autre">Autre</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">
                        Souhaites-tu avoir des enfants ?
                      </label>
                      <select
                        value={reg.wantsChildren}
                        onChange={(e) => setReg({ ...reg, wantsChildren: e.target.value })}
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

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Objectifs relationnels (1 ou 2 maximum)
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {RELATIONSHIP_GOALS.map((g) => {
                        const isPrimary = reg.primaryGoal === g.id;
                        const isSecondary = reg.secondaryGoal === g.id;
                        const active = isPrimary || isSecondary;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => toggleGoal(g.id)}
                            className={`text-left rounded-2xl px-4 py-2.5 border transition-colors cursor-pointer ${
                              active
                                ? "bg-[#111111] text-white border-[#111111]"
                                : "bg-[#F5F6F8] text-[#111111] border-[#E3E6EC]"
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>{g.label}</span>
                              {active && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#1B4BFF] text-white">
                                  {isPrimary ? "Objectif 1" : "Objectif 2"}
                                </span>
                              )}
                            </div>
                            <div className={`text-[11px] mt-0.5 ${active ? "text-white/75" : "text-[#666B75]"}`}>
                              {g.description}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">
                        Origine ethnique *
                      </label>
                      <select
                        required
                        value={reg.ethnicOrigin}
                        onChange={(e) => setReg({ ...reg, ethnicOrigin: e.target.value })}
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
                        value={reg.politicalOrientation}
                        onChange={(e) => setReg({ ...reg, politicalOrientation: e.target.value })}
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
                        value={reg.culturalBackground}
                        onChange={(e) => setReg({ ...reg, culturalBackground: e.target.value })}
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
                        value={reg.racialOrigin}
                        onChange={(e) => setReg({ ...reg, racialOrigin: e.target.value })}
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
                    Ces informations déclarées ne sont jamais déduites automatiquement et restent
                    encadrées par le RGPD (Art. 9).
                  </p>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Personnes recherchées
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {["Femme", "Homme", "Autre"].map((g) => {
                        const active = reg.seekingGenders.includes(g);
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => toggleSeeking(g)}
                            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                              active
                                ? "bg-[#1B4BFF] text-white"
                                : "bg-[#F5F6F8] text-[#2E3138]"
                            }`}
                          >
                            {g}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-[#2E3138]">
                    <input
                      type="checkbox"
                      checked={reg.acceptTerms && reg.acceptPrivacy}
                      onChange={(e) =>
                        setReg({
                          ...reg,
                          acceptTerms: e.target.checked,
                          acceptPrivacy: e.target.checked,
                        })
                      }
                      className="mt-0.5 accent-[#1B4BFF]"
                    />
                    <span>
                      Je certifie être majeur(e) et j&apos;accepte la politique de confidentialité
                      RGPD.
                    </span>
                  </label>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-5 py-3 rounded-full bg-[#F5F6F8] text-xs font-bold cursor-pointer"
                    >
                      ← Retour
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 rounded-full bg-[#1B4BFF] text-white py-3.5 text-sm font-semibold hover:bg-[#103BE0] cursor-pointer"
                    >
                      {loading ? "Création..." : "Créer mon profil"}
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
