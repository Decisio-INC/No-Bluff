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
        <div className="flex items-center gap-2.5">
          <Shield className="w-6 h-6 text-[#1B4BFF]" />
          <div>
            <h1 className="font-display text-2xl font-extrabold">Back-office Administrateur</h1>
            <p className="text-xs text-[#666B75]">
              Modération priorisée, réglage du matching et journal d&apos;audit (sans accès libre aux données intimes).
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-[#FEF2F2] text-[#DC2626] p-4 text-sm font-medium">
            {error} Connecte-toi avec <code>admin@nobluff.fr</code> pour ouvrir le back-office.
          </div>
        )}

        {msg && (
          <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] text-[#0E9F6E] px-4 py-2 text-xs font-bold">
            <Check className="w-4 h-4" />
            <span>{msg}</span>
          </div>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Utilisateurs", val: data.kpis.totalUsers },
                { label: "Activation (≥70%)", val: `${data.kpis.activationRate}%` },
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
                <div key={k.label} className="rounded-2xl bg-[#F5F6F8] p-4">
                  <div className="text-xs text-[#666B75] font-medium">{k.label}</div>
                  <div className="font-display text-2xl font-extrabold tabular-nums mt-1">
                    {k.val}
                  </div>
                </div>
              ))}
            </div>

            {weights && (
              <section className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-extrabold">
                    Pondération du moteur de matching
                  </h2>
                  <button
                    type="button"
                    onClick={saveWeights}
                    className="px-5 py-2.5 rounded-full bg-[#1B4BFF] text-white text-xs font-bold cursor-pointer"
                  >
                    Enregistrer les poids
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(Object.keys(weights) as Array<keyof MatchingDimensionWeights>).map((key) => (
                    <div key={key} className="rounded-2xl bg-[#F5F6F8] p-3.5">
                      <label className="block text-[11px] font-semibold text-[#666B75]">
                        {key}
                      </label>
                      <input
                        type="number"
                        value={weights[key]}
                        onChange={(e) =>
                          setWeights({ ...weights, [key]: Number(e.target.value) })
                        }
                        className="w-full mt-1 rounded-xl border border-[#E3E6EC] bg-white px-3 py-1.5 text-sm font-bold tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#1B4BFF]" />
                <h2 className="font-display text-lg font-extrabold">File de modération</h2>
              </div>
              {data.reports.map((r) => (
                <div
                  key={String(r.id)}
                  className="rounded-2xl bg-[#F5F6F8] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 text-xs">
                    <div className="font-bold">
                      [{String(r.priority)}] {String(r.reason)} · Cible : {String(r.reported_name)}
                    </div>
                    <div className="text-[#666B75]">
                      Par {String(r.reporter_name)} · Statut : <strong>{String(r.status)}</strong>
                    </div>
                  </div>
                  {r.status === "OPEN" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => moderateReport(String(r.id), "DISMISSED")}
                        className="px-3.5 py-1.5 rounded-full bg-white border border-[#E3E6EC] text-xs font-semibold cursor-pointer"
                      >
                        Classer
                      </button>
                      <button
                        type="button"
                        onClick={() => moderateReport(String(r.id), "RESOLVED")}
                        className="px-3.5 py-1.5 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer"
                      >
                        Résoudre
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </section>

            <section className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-3">
              <h2 className="font-display text-lg font-extrabold">Gestion des utilisateurs</h2>

              {/* Cartes mobiles sans défilement horizontal */}
              <div className="md:hidden space-y-2.5">
                {data.users.map((u) => (
                  <div
                    key={String(u.id)}
                    className="rounded-2xl bg-[#F5F6F8] p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-[#111111] truncate">
                          {String(u.display_name)}
                        </div>
                        <div className="text-[11px] text-[#666B75] truncate">{String(u.email)}</div>
                      </div>
                      <span className="shrink-0 font-bold text-[#111111]">{String(u.status)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#666B75]">
                      <span>
                        {String(u.city)} · {String(u.plan)}
                      </span>
                      <span className="font-semibold text-[#111111] tabular-nums">
                        Complétude {String(u.completeness_score)}%
                      </span>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setUserStatus(String(u.id), "ACTIVE")}
                        className="flex-1 py-2 rounded-full bg-[#ECFDF5] text-[#0E9F6E] font-semibold cursor-pointer"
                      >
                        Activer
                      </button>
                      <button
                        type="button"
                        onClick={() => setUserStatus(String(u.id), "SUSPENDED")}
                        className="flex-1 py-2 rounded-full bg-[#FFFBEB] text-[#B45309] font-semibold cursor-pointer"
                      >
                        Suspendre
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E3E6EC] text-[#666B75]">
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
                      <tr key={String(u.id)} className="border-b border-[#E3E6EC]/60">
                        <td className="py-2.5 pr-3 font-semibold">
                          {String(u.display_name)} ({String(u.email)})
                        </td>
                        <td className="py-2.5 pr-3">{String(u.city)}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{String(u.completeness_score)}%</td>
                        <td className="py-2.5 pr-3">{String(u.plan)}</td>
                        <td className="py-2.5 pr-3 font-bold">{String(u.status)}</td>
                        <td className="py-2.5 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setUserStatus(String(u.id), "ACTIVE")}
                            className="px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#0E9F6E] font-semibold cursor-pointer"
                          >
                            Activer
                          </button>
                          <button
                            type="button"
                            onClick={() => setUserStatus(String(u.id), "SUSPENDED")}
                            className="px-2.5 py-1 rounded-full bg-[#FFFBEB] text-[#B45309] font-semibold cursor-pointer"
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
