"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NoBluffLogo } from "@/components/NoBluffLogo";
import { ArrowLeft, ShieldAlert, Sparkles } from "lucide-react";

const DEMO_ACCOUNTS = [
  { email: "camille@demo.nobluff.fr", label: "Camille (31 · Relation sérieuse · Premium)" },
  { email: "lucas@demo.nobluff.fr", label: "Lucas (33 · Relation sérieuse · Gold)" },
  { email: "ines@demo.nobluff.fr", label: "Inès (29 · Non-exclusif assumé · Gratuit)" },
  { email: "admin@nobluff.fr", label: "Admin NO BLUFF (Back-office & Modération)" },
];

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState("camille@demo.nobluff.fr");
  const [loginPassword, setLoginPassword] = useState("NoBluffDemo2026!");

  // Register progressive state
  const [step, setStep] = useState<1 | 2>(1);
  const [reg, setReg] = useState({
    email: "",
    password: "",
    birthDate: "1994-05-15",
    displayName: "",
    gender: "Femme",
    seekingGenders: ["Homme"],
    city: "Paris",
    primaryGoal: "SERIOUS",
    exclusivity: "EXCLUSIVE",
    wantsChildren: "OUI",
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

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#151515] px-4 py-8">
      <div className="max-w-xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#777777] hover:text-[#151515]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à l&apos;accueil NO BLUFF</span>
        </Link>

        <div className="rounded-3xl bg-white border border-[#E9E7E2] p-6 md:p-8 space-y-6">
          <div className="space-y-3">
            <NoBluffLogo size="md" showTagline />
            <h1 className="font-display text-2xl font-bold">
              {mode === "login" ? "Connexion" : "Créer ton compte (18+)"}
            </h1>
            <p className="text-xs text-[#777777]">
              Ce que tu es. Ce que tu veux. Sans détour.
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-full p-1 bg-[#F8F7F4] border border-[#E9E7E2]">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                mode === "login" ? "bg-[#151515] text-white" : "text-[#777777]"
              }`}
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                mode === "register" ? "bg-[#151515] text-white" : "text-[#777777]"
              }`}
            >
              Créer un compte
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-[#FCECEB] border border-[#C93B2B]/20 p-3 text-xs text-[#C93B2B]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === "login" ? (
            <>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Adresse e-mail</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Mot de passe</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#151515] text-white py-3 text-sm font-semibold hover:bg-[#292929] cursor-pointer"
                >
                  {loading ? "Connexion..." : "Accéder à NO BLUFF"}
                </button>
              </form>

              <div className="pt-4 border-t border-[#E9E7E2] space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#292929]">
                  <Sparkles className="w-3.5 h-3.5 text-[#F16C4B]" />
                  <span>Comptes de démonstration fictifs (accès direct 1 clic)</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() => quickLogin(acc.email)}
                      className="text-left px-3.5 py-2.5 rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] hover:border-[#151515] text-xs font-medium transition-colors cursor-pointer"
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="text-xs font-semibold text-[#777777]">
                Étape {step} / 2 · {step === 1 ? "Identité & Majorité" : "Profil de base & Intentions"}
              </div>

              {step === 1 ? (
                <>
                  <div>
                    <label className="block text-xs font-medium mb-1">Adresse e-mail</label>
                    <input
                      type="email"
                      required
                      value={reg.email}
                      onChange={(e) => setReg({ ...reg, email: e.target.value })}
                      className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Mot de passe (8 caractères min.)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={reg.password}
                      onChange={(e) => setReg({ ...reg, password: e.target.value })}
                      className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Date de naissance (strictement 18+ requis)
                    </label>
                    <input
                      type="date"
                      required
                      value={reg.birthDate}
                      onChange={(e) => setReg({ ...reg, birthDate: e.target.value })}
                      className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="w-full rounded-full bg-[#151515] text-white py-3 text-sm font-semibold cursor-pointer"
                  >
                    Continuer →
                  </button>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Prénom ou pseudo</label>
                      <input
                        type="text"
                        required
                        value={reg.displayName}
                        onChange={(e) => setReg({ ...reg, displayName: e.target.value })}
                        className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Ville</label>
                      <input
                        type="text"
                        required
                        value={reg.city}
                        onChange={(e) => setReg({ ...reg, city: e.target.value })}
                        className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Genre</label>
                      <select
                        value={reg.gender}
                        onChange={(e) => setReg({ ...reg, gender: e.target.value })}
                        className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3 py-2.5 text-sm"
                      >
                        <option value="Femme">Femme</option>
                        <option value="Homme">Homme</option>
                        <option value="Autre">Autre</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Intention principale</label>
                      <select
                        value={reg.primaryGoal}
                        onChange={(e) => setReg({ ...reg, primaryGoal: e.target.value })}
                        className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-3 py-2.5 text-sm"
                      >
                        <option value="SERIOUS">Relation sérieuse</option>
                        <option value="MARRIAGE">Mariage</option>
                        <option value="LONG_TERM_NO_MARRIAGE">Durable sans mariage</option>
                        <option value="NON_EXCLUSIVE">Relation non exclusive</option>
                        <option value="DISCOVERY">Découverte sans engagement</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">Personnes recherchées</label>
                    <div className="flex flex-wrap gap-2">
                      {["Femme", "Homme", "Autre"].map((g) => {
                        const active = reg.seekingGenders.includes(g);
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => toggleSeeking(g)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                              active
                                ? "bg-[#151515] text-white border-[#151515]"
                                : "bg-[#F8F7F4] text-[#292929] border-[#E9E7E2]"
                            }`}
                          >
                            {g}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex items-start gap-2 text-xs text-[#292929]">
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
                      className="mt-0.5 accent-[#F16C4B]"
                    />
                    <span>
                      Je certifie être majeur(e) et j&apos;accepte la politique de confidentialité
                      RGPD (aucun champ intime ou financier n&apos;est obligatoire).
                    </span>
                  </label>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-3 rounded-full border border-[#E9E7E2] text-xs font-semibold cursor-pointer"
                    >
                      ← Retour
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 rounded-full bg-[#F16C4B] text-white py-3 text-sm font-semibold hover:bg-[#DC5838] cursor-pointer"
                    >
                      {loading ? "Création..." : "Créer mon profil NO BLUFF"}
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
