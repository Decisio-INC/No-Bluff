"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { MatchingDimensionWeights } from "@/lib/types";
import { AlertTriangle, Check, Shield } from "lucide-react";

export default function AdminPage() {
  const [data, setData] = useState<{
    kpis: Record<string, number>;
    users: Array<Record<string, unknown>>;
    reports: Array<Record<string, unknown>>;
    auditLogs: Array<Record<string, unknown>>;
    matchingWeights: MatchingDimensionWeights;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [weights, setWeights] = useState<MatchingDimensionWeights | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function loadAdmin() {
    const res = await fetch("/api/admin");
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setError(err.error || "Accès administrateur requis.");
      return;
    }
    const json = await res.json();
    setData(json);
    setWeights(json.matchingWeights);
  }

  useEffect(() => {
    loadAdmin();
  }, []);

  async function moderateReport(reportId: string, status: "RESOLVED" | "DISMISSED") {
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RESOLVE_REPORT", reportId, status }),
    });
    if (res.ok) {
      setMsg(`Signalement ${status}.`);
      await loadAdmin();
    }
  }

  async function setUserStatus(userId: string, status: "ACTIVE" | "SUSPENDED" | "BANNED") {
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SET_USER_STATUS", userId, status }),
    });
    if (res.ok) {
      setMsg(`Statut utilisateur mis à jour : ${status}.`);
      await loadAdmin();
    }
  }

  async function saveWeights() {
    if (!weights) return;
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_WEIGHTS", weights }),
    });
    if (res.ok) {
      setMsg("Pondérations du moteur de compatibilité mises à jour et journalisées.");
      await loadAdmin();
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Shield className="w-6 h-6 text-[#F16C4B]" />
          <div>
            <h1 className="font-display text-2xl font-bold">Back-office Administrateur NO BLUFF</h1>
            <p className="text-xs text-[#777777]">
              Modération priorisée, configuration du matching et journal d&apos;audit (sans accès libre aux données intimes).
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-[#FCECEB] text-[#C93B2B] p-4 text-sm font-medium">
            {error} Connecte-toi avec <code>admin@nobluff.fr</code> pour ouvrir le back-office.
          </div>
        )}

        {msg && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#E8F4EE] text-[#1F7A53] px-4 py-2 text-xs font-semibold">
            <Check className="w-4 h-4" />
            <span>{msg}</span>
          </div>
        )}

        {data && (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Utilisateurs", val: data.kpis.totalUsers },
                { label: "Activation (≥70%)", val: `${data.kpis.activationRate} %` },
                { label: "Matchs actifs", val: data.kpis.totalMatches },
                { label: "Messages", val: data.kpis.totalMessages },
                { label: "Abonnés payants", val: data.kpis.paidSubs },
                {
                  label: "Revenus suivis",
                  val: `${(data.kpis.revenueCents / 100).toFixed(2)} €`,
                },
                { label: "Signalements ouverts", val: data.kpis.openReports },
                { label: "Likes envoyés", val: data.kpis.totalLikes },
              ].map((k) => (
                <div
                  key={k.label}
                  className="rounded-2xl bg-white border border-[#E9E7E2] p-4"
                >
                  <div className="text-xs text-[#777777]">{k.label}</div>
                  <div className="font-display text-2xl font-extrabold tabular-nums mt-1">
                    {k.val}
                  </div>
                </div>
              ))}
            </div>

            {/* Matching Weights */}
            {weights && (
              <section className="rounded-3xl bg-white border border-[#E9E7E2] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold">
                    Pondération du moteur de matching
                  </h2>
                  <button
                    type="button"
                    onClick={saveWeights}
                    className="px-4 py-2 rounded-full bg-[#151515] text-white text-xs font-semibold cursor-pointer"
                  >
                    Enregistrer les poids
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(Object.keys(weights) as Array<keyof MatchingDimensionWeights>).map((key) => (
                    <div key={key} className="rounded-xl bg-[#F8F7F4] p-3">
                      <label className="block text-[11px] font-medium text-[#777777]">{key}</label>
                      <input
                        type="number"
                        value={weights[key]}
                        onChange={(e) =>
                          setWeights({ ...weights, [key]: Number(e.target.value) })
                        }
                        className="w-full mt-1 rounded-lg border border-[#E9E7E2] bg-white px-2.5 py-1.5 text-sm font-semibold tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Reports Queue */}
            <section className="rounded-3xl bg-white border border-[#E9E7E2] p-6 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F16C4B]" />
                <h2 className="font-display text-lg font-bold">File de modération</h2>
              </div>
              {data.reports.map((r) => (
                <div
                  key={String(r.id)}
                  className="rounded-2xl bg-[#F8F7F4] border border-[#E9E7E2] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 text-xs">
                    <div className="font-semibold">
                      [{String(r.priority)}] {String(r.reason)} · Cible : {String(r.reported_name)}
                    </div>
                    <div className="text-[#777777]">
                      Par {String(r.reporter_name)} · Statut : <strong>{String(r.status)}</strong>
                    </div>
                  </div>
                  {r.status === "OPEN" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => moderateReport(String(r.id), "DISMISSED")}
                        className="px-3 py-1.5 rounded-full border border-[#E9E7E2] bg-white text-xs cursor-pointer"
                      >
                        Classer
                      </button>
                      <button
                        type="button"
                        onClick={() => moderateReport(String(r.id), "RESOLVED")}
                        className="px-3 py-1.5 rounded-full bg-[#151515] text-white text-xs cursor-pointer"
                      >
                        Résoudre
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </section>

            {/* Users Management */}
            <section className="rounded-3xl bg-white border border-[#E9E7E2] p-6 space-y-3">
              <h2 className="font-display text-lg font-bold">Gestion des utilisateurs</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E9E7E2] text-[#777777]">
                      <th className="py-2 pr-3">Membre</th>
                      <th className="py-2 pr-3">Ville</th>
                      <th className="py-2 pr-3">Complétude</th>
                      <th className="py-2 pr-3">Formule</th>
                      <th className="py-2 pr-3">Statut</th>
                      <th className="py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.users.map((u) => (
                      <tr key={String(u.id)} className="border-b border-[#E9E7E2]/60">
                        <td className="py-2.5 pr-3 font-medium">
                          {String(u.display_name)} ({String(u.email)})
                        </td>
                        <td className="py-2.5 pr-3">{String(u.city)}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{String(u.completeness_score)} %</td>
                        <td className="py-2.5 pr-3">{String(u.plan)}</td>
                        <td className="py-2.5 pr-3 font-semibold">{String(u.status)}</td>
                        <td className="py-2.5 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setUserStatus(String(u.id), "ACTIVE")}
                            className="px-2.5 py-1 rounded bg-[#E8F4EE] text-[#1F7A53] cursor-pointer"
                          >
                            Activer
                          </button>
                          <button
                            type="button"
                            onClick={() => setUserStatus(String(u.id), "SUSPENDED")}
                            className="px-2.5 py-1 rounded bg-[#FDF4E7] text-[#C87D20] cursor-pointer"
                          >
                            Suspendre
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
