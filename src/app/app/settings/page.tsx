"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CheckCircle2, Download, ShieldCheck, Trash2 } from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const [sub, setSub] = useState<Record<string, unknown> | null>(null);
  const [payments, setPayments] = useState<Array<Record<string, unknown>>>([]);
  const [blocked, setBlocked] = useState<Array<{ id: string; display_name: string; created_at: string }>>([]);
  const [verifications, setVerifications] = useState<
    Array<{ verification_type: string; status: string }>
  >([]);
  const [privacy, setPrivacy] = useState<Record<string, unknown>>({});
  const [userAccount, setUserAccount] = useState<{ is_paused: number; invisible_mode: number }>({
    is_paused: 0,
    invisible_mode: 0,
  });
  const [msg, setMsg] = useState<string | null>(null);

  async function loadAll() {
    const [bRes, sRes, pRes] = await Promise.all([
      fetch("/api/billing"),
      fetch("/api/safety"),
      fetch("/api/profile"),
    ]);
    if (bRes.ok) {
      const b = await bRes.json();
      setSub(b.subscription);
      setPayments(b.payments || []);
    }
    if (sRes.ok) {
      const s = await sRes.json();
      setBlocked(s.blocked || []);
      setVerifications(s.verifications || []);
    }
    if (pRes.ok) {
      const p = await pRes.json();
      setPrivacy(p.privacy || {});
      setUserAccount({
        is_paused: p.user?.is_paused || 0,
        invisible_mode: p.user?.invisible_mode || 0,
      });
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function changePlan(plan: "FREE" | "PREMIUM" | "GOLD") {
    const res = await fetch("/api/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CHANGE_PLAN", plan }),
    });
    if (res.ok) {
      setMsg(`Formule mise à jour vers ${plan}.`);
      await loadAll();
    }
  }

  async function buyPack(pack: "COUP_DE_COEUR_5" | "BOOST_3") {
    const res = await fetch("/api/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "BUY_PACK", pack }),
    });
    if (res.ok) {
      setMsg("Pack ajouté à votre compte et facture générée.");
      await loadAll();
    }
  }

  async function verifyBadge(type: "SELFIE" | "PHONE" | "PROFESSIONAL") {
    const res = await fetch("/api/safety", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "VERIFY", verificationType: type }),
    });
    if (res.ok) {
      setMsg(`Vérification ${type} validée.`);
      await loadAll();
    }
  }

  async function savePrivacy(nextPrivacy: Record<string, unknown>, nextUser = userAccount) {
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        privacy: {
          show_exact_city: Boolean(nextPrivacy.show_exact_city),
          show_profession: Boolean(nextPrivacy.show_profession),
          show_financial_bracket: Boolean(nextPrivacy.show_financial_bracket),
          show_physical_measurements: Boolean(nextPrivacy.show_physical_measurements),
          read_receipts_enabled: Boolean(nextPrivacy.read_receipts_enabled),
          typing_indicator_enabled: Boolean(nextPrivacy.typing_indicator_enabled),
          reduce_motion: Boolean(nextPrivacy.reduce_motion),
        },
        accountStatus: {
          isPaused: Boolean(nextUser.is_paused),
          invisibleMode: Boolean(nextUser.invisible_mode),
        },
      }),
    });
    if (res.ok) {
      setPrivacy(nextPrivacy);
      setUserAccount(nextUser);
      setMsg("Paramètres de confidentialité enregistrés.");
    }
  }

  async function downloadGdprExport() {
    const res = await fetch("/api/gdpr");
    if (!res.ok) return;
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "no-bluff-donnees-rgpd.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteAccount() {
    if (!confirm("Confirmer la suppression définitive et irréversible de votre compte NO BLUFF ?")) {
      return;
    }
    const res = await fetch("/api/gdpr", { method: "DELETE" });
    if (res.ok) {
      router.push("/");
    }
  }

  const isVerified = (t: string) =>
    verifications.some((v) => v.verification_type === t && v.status === "VERIFIED");

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Sécurité, Confidentialité & Offres</h1>
          <p className="text-xs text-[#777777]">
            Contrôle RGPD complet, vérifications d&apos;identité et gestion de votre formule.
          </p>
        </div>

        {msg && (
          <div className="rounded-xl bg-[#E8F4EE] text-[#1F7A53] px-4 py-2.5 text-xs font-semibold">
            {msg}
          </div>
        )}

        {/* Abonnements */}
        <section className="rounded-3xl bg-white border border-[#E9E7E2] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">Mon abonnement</h2>
              <p className="text-xs text-[#777777]">
                Formule active : <strong>{String(sub?.plan || "FREE")}</strong> ·{" "}
                {String(sub?.daily_likes_limit || 10)} likes/jour ·{" "}
                {String(sub?.super_likes_balance || 0)} Coup(s) de cœur ·{" "}
                {String(sub?.boosts_balance || 0)} Boost(s)
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => buyPack("COUP_DE_COEUR_5")}
                className="px-3.5 py-2 rounded-full border border-[#E9E7E2] text-xs font-semibold hover:border-[#F16C4B] cursor-pointer"
              >
                +5 Coups de cœur (9,90 €)
              </button>
              <button
                type="button"
                onClick={() => buyPack("BOOST_3")}
                className="px-3.5 py-2 rounded-full border border-[#E9E7E2] text-xs font-semibold hover:border-[#F16C4B] cursor-pointer"
              >
                +3 Boosts (12,90 €)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { id: "FREE" as const, title: "Gratuit", price: "0 €" },
              { id: "PREMIUM" as const, title: "Premium", price: "14,90 € / mois" },
              { id: "GOLD" as const, title: "Gold", price: "29,90 € / mois" },
            ].map((p) => {
              const active = sub?.plan === p.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl p-4 border ${
                    active ? "border-[#F16C4B] bg-[#F8F7F4]" : "border-[#E9E7E2]"
                  }`}
                >
                  <div className="font-semibold text-sm">{p.title}</div>
                  <div className="font-display text-xl font-bold tabular-nums mt-0.5">{p.price}</div>
                  <button
                    type="button"
                    disabled={active}
                    onClick={() => changePlan(p.id)}
                    className={`mt-3 w-full py-2 rounded-full text-xs font-semibold cursor-pointer ${
                      active
                        ? "bg-[#151515] text-white opacity-60 cursor-default"
                        : "bg-[#151515] text-white hover:bg-[#292929]"
                    }`}
                  >
                    {active ? "Formule actuelle" : `Choisir ${p.title}`}
                  </button>
                </div>
              );
            })}
          </div>

          {payments.length > 0 && (
            <div className="pt-2 border-t border-[#E9E7E2]">
              <div className="text-xs font-semibold text-[#777777] mb-2">Historique des factures</div>
              <div className="space-y-1">
                {payments.map((pay) => (
                  <div
                    key={String(pay.id)}
                    className="flex items-center justify-between text-xs bg-[#F8F7F4] px-3 py-2 rounded-lg"
                  >
                    <span>
                      Facture {String(pay.invoice_number)} · {String(pay.kind)}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {(Number(pay.amount_cents) / 100).toFixed(2)} €
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Vérifications */}
        <section className="rounded-3xl bg-white border border-[#E9E7E2] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">Vérification & Confiance</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { type: "SELFIE" as const, label: "Selfie & Cohérence" },
              { type: "PHONE" as const, label: "Téléphone" },
              { type: "PROFESSIONAL" as const, label: "Statut Professionnel" },
            ].map((v) => {
              const ok = isVerified(v.type);
              return (
                <div
                  key={v.type}
                  className="rounded-2xl bg-[#F8F7F4] border border-[#E9E7E2] p-4 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-semibold">{v.label}</div>
                    <div className="text-[11px] text-[#777777]">
                      {ok ? "Vérifié" : "Non vérifié (déclaratif)"}
                    </div>
                  </div>
                  {ok ? (
                    <CheckCircle2 className="w-5 h-5 text-[#1F7A53]" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => verifyBadge(v.type)}
                      className="px-3 py-1.5 rounded-full bg-[#151515] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Vérifier
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Confidentialité & RGPD */}
        <section className="rounded-3xl bg-white border border-[#E9E7E2] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#F16C4B]" />
            <h2 className="font-display text-lg font-bold">Confidentialité & Contrôles RGPD</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { key: "show_exact_city", label: "Afficher ma ville sur mon profil" },
              { key: "show_profession", label: "Afficher ma profession" },
              { key: "show_physical_measurements", label: "Afficher mes caractéristiques physiques" },
              { key: "show_financial_bracket", label: "Autoriser ma tranche financière (selon règle)" },
              { key: "read_receipts_enabled", label: "Activer les accusés de lecture" },
              { key: "reduce_motion", label: "Réduire les animations de l'interface" },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F4] p-3 cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(privacy[item.key])}
                  onChange={(e) => {
                    const next = { ...privacy, [item.key]: e.target.checked ? 1 : 0 };
                    savePrivacy(next);
                  }}
                  className="accent-[#F16C4B]"
                />
              </label>
            ))}

            <label className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F4] p-3 cursor-pointer">
              <span>Suspendre temporairement mon profil (mode pause)</span>
              <input
                type="checkbox"
                checked={Boolean(userAccount.is_paused)}
                onChange={(e) =>
                  savePrivacy(privacy, { ...userAccount, is_paused: e.target.checked ? 1 : 0 })
                }
                className="accent-[#F16C4B]"
              />
            </label>
            <label className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F4] p-3 cursor-pointer">
              <span>Mode invisible (visibilité limitée)</span>
              <input
                type="checkbox"
                checked={Boolean(userAccount.invisible_mode)}
                onChange={(e) =>
                  savePrivacy(privacy, { ...userAccount, invisible_mode: e.target.checked ? 1 : 0 })
                }
                className="accent-[#F16C4B]"
              />
            </label>
          </div>

          {blocked.length > 0 && (
            <div className="pt-2 border-t border-[#E9E7E2] text-xs">
              <div className="font-semibold mb-1">Utilisateurs bloqués ({blocked.length})</div>
              <div className="flex flex-wrap gap-2">
                {blocked.map((b) => (
                  <span
                    key={b.id}
                    className="px-2.5 py-1 rounded-full bg-[#F8F7F4] border border-[#E9E7E2]"
                  >
                    {b.display_name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E9E7E2]">
            <button
              type="button"
              onClick={downloadGdprExport}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#151515] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger mes données (JSON RGPD)</span>
            </button>
            <button
              type="button"
              onClick={deleteAccount}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FCECEB] text-[#C93B2B] text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Supprimer définitivement mon compte</span>
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
