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
          <h1 className="font-display text-2xl font-extrabold">Ton profil. Tes règles.</h1>
          <p className="text-xs text-[#666B75]">
            Transparence ne veut pas dire tout dévoiler. Tu décides de ce qui est visible, vérifié
            ou strictement privé.
          </p>
        </div>

        {msg && (
          <div className="rounded-2xl bg-[#ECFDF5] text-[#0E9F6E] px-4 py-3 text-xs font-bold">
            {msg}
          </div>
        )}

        <section className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-extrabold">Mon abonnement</h2>
              <p className="text-xs text-[#666B75]">
                Formule active : <strong className="text-[#111111]">{String(sub?.plan || "FREE")}</strong> ·{" "}
                {String(sub?.daily_likes_limit || 10)} likes/jour ·{" "}
                {String(sub?.super_likes_balance || 0)} Coup(s) de cœur ·{" "}
                {String(sub?.boosts_balance || 0)} Boost(s)
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => buyPack("COUP_DE_COEUR_5")}
                className="px-4 py-2 rounded-full bg-[#F5F6F8] hover:bg-[#EEF2FF] hover:text-[#1B4BFF] text-xs font-bold cursor-pointer"
              >
                +5 Coups de cœur (9,90 €)
              </button>
              <button
                type="button"
                onClick={() => buyPack("BOOST_3")}
                className="px-4 py-2 rounded-full bg-[#F5F6F8] hover:bg-[#EEF2FF] hover:text-[#1B4BFF] text-xs font-bold cursor-pointer"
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
                  className={`rounded-2xl p-5 border ${
                    active ? "border-[#1B4BFF] bg-[#EEF2FF]/50" : "border-[#E3E6EC]"
                  }`}
                >
                  <div className="font-bold text-sm">{p.title}</div>
                  <div className="font-display text-xl font-extrabold tabular-nums mt-0.5">
                    {p.price}
                  </div>
                  <button
                    type="button"
                    disabled={active}
                    onClick={() => changePlan(p.id)}
                    className={`mt-4 w-full py-2.5 rounded-full text-xs font-bold cursor-pointer ${
                      active
                        ? "bg-[#111111] text-white opacity-55 cursor-default"
                        : "bg-[#1B4BFF] text-white hover:bg-[#103BE0]"
                    }`}
                  >
                    {active ? "Formule actuelle" : `Choisir ${p.title}`}
                  </button>
                </div>
              );
            })}
          </div>

          {payments.length > 0 && (
            <div className="pt-3 border-t border-[#E3E6EC]">
              <div className="text-xs font-bold text-[#666B75] mb-2">Historique des factures</div>
              <div className="space-y-1.5">
                {payments.map((pay) => (
                  <div
                    key={String(pay.id)}
                    className="flex items-center justify-between text-xs bg-[#F5F6F8] px-3.5 py-2.5 rounded-xl"
                  >
                    <span>
                      Facture {String(pay.invoice_number)} · {String(pay.kind)}
                    </span>
                    <span className="font-bold tabular-nums">
                      {(Number(pay.amount_cents) / 100).toFixed(2)} €
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-4">
          <h2 className="font-display text-lg font-extrabold">Vérification & Confiance</h2>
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
                  className="rounded-2xl bg-[#F5F6F8] p-4 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold">{v.label}</div>
                    <div className="text-[11px] text-[#666B75]">
                      {ok ? "Vérifié" : "Non vérifié (déclaratif)"}
                    </div>
                  </div>
                  {ok ? (
                    <CheckCircle2 className="w-5 h-5 text-[#0E9F6E]" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => verifyBadge(v.type)}
                      className="px-3.5 py-1.5 rounded-full bg-[#111111] text-white text-[11px] font-bold cursor-pointer"
                    >
                      Vérifier
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#1B4BFF]" />
            <h2 className="font-display text-lg font-extrabold">Confidentialité & Contrôles RGPD</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-medium">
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
                className="flex items-center justify-between gap-2 rounded-2xl bg-[#F5F6F8] p-3.5 cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(privacy[item.key])}
                  onChange={(e) => {
                    const next = { ...privacy, [item.key]: e.target.checked ? 1 : 0 };
                    savePrivacy(next);
                  }}
                  className="accent-[#1B4BFF]"
                />
              </label>
            ))}

            <label className="flex items-center justify-between gap-2 rounded-2xl bg-[#F5F6F8] p-3.5 cursor-pointer">
              <span>Suspendre temporairement mon profil (mode pause)</span>
              <input
                type="checkbox"
                checked={Boolean(userAccount.is_paused)}
                onChange={(e) =>
                  savePrivacy(privacy, { ...userAccount, is_paused: e.target.checked ? 1 : 0 })
                }
                className="accent-[#1B4BFF]"
              />
            </label>
            <label className="flex items-center justify-between gap-2 rounded-2xl bg-[#F5F6F8] p-3.5 cursor-pointer">
              <span>Mode invisible (visibilité limitée)</span>
              <input
                type="checkbox"
                checked={Boolean(userAccount.invisible_mode)}
                onChange={(e) =>
                  savePrivacy(privacy, { ...userAccount, invisible_mode: e.target.checked ? 1 : 0 })
                }
                className="accent-[#1B4BFF]"
              />
            </label>
          </div>

          {blocked.length > 0 && (
            <div className="pt-2 border-t border-[#E3E6EC] text-xs">
              <div className="font-bold mb-1.5">Utilisateurs bloqués ({blocked.length})</div>
              <div className="flex flex-wrap gap-2">
                {blocked.map((b) => (
                  <span key={b.id} className="px-3 py-1 rounded-full bg-[#F5F6F8] font-medium">
                    {b.display_name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E3E6EC]">
            <button
              type="button"
              onClick={downloadGdprExport}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5F6F8] hover:bg-[#ECEEF2] text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger mes données (JSON RGPD)</span>
            </button>
            <button
              type="button"
              onClick={deleteAccount}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FEF2F2] text-[#DC2626] text-xs font-bold cursor-pointer"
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
