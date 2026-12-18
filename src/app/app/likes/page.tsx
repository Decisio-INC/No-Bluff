"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CompatibilityCard } from "@/components/CompatibilityCard";
import { PublicProfileCard } from "@/lib/types";
import { Ban, Check, Star, X } from "lucide-react";

interface ReceivedLike {
  likeId: string;
  targetType: string;
  isSuperLike: boolean;
  comment: string | null;
  createdAt: string;
  sender: PublicProfileCard;
}

export default function LikesPage() {
  const [received, setReceived] = useState<ReceivedLike[]>([]);
  const [sent, setSent] = useState<
    Array<{ likeId: string; status: string; isSuperLike: boolean; receiver: PublicProfileCard | null }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);

  async function loadLikes() {
    setLoading(true);
    const res = await fetch("/api/likes");
    if (res.ok) {
      const data = await res.json();
      setReceived(data.received || []);
      setSent(data.sent || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadLikes();
  }, []);

  async function respond(likeId: string, decision: "ACCEPT" | "DECLINE") {
    const res = await fetch("/api/likes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ likeId, decision }),
    });
    const data = await res.json();
    if (res.ok) {
      setBanner(
        data.matched
          ? "C'est réciproque. À vous de jouer — rendez-vous dans Messages !"
          : "Décision enregistrée."
      );
      await loadLikes();
    }
  }

  async function blockUser(userId: string) {
    await fetch("/api/safety", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "BLOCK", targetUserId: userId }),
    });
    setBanner("Utilisateur bloqué.");
    await loadLikes();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Likes reçus & envoyés</h1>
          <p className="text-xs text-[#777777]">
            Chaque intérêt affiche le point précis liké, le message et votre compatibilité mutuelle.
          </p>
        </div>

        {banner && (
          <div className="rounded-2xl bg-[#151515] text-white p-4 flex items-center justify-between gap-3 text-xs font-medium">
            <span>{banner}</span>
            <Link href="/app/messages" className="text-[#F16C4B] underline font-semibold">
              Ouvrir Messages →
            </Link>
          </div>
        )}

        {loading ? (
          <div className="text-sm text-[#777777]">Chargement...</div>
        ) : received.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E9E7E2] p-8 text-center text-sm text-[#777777]">
            Aucun intérêt en attente pour le moment.
          </div>
        ) : (
          <div className="space-y-4">
            {received.map((item) => (
              <div
                key={item.likeId}
                className="rounded-3xl bg-white border border-[#E9E7E2] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-xl font-bold">
                        {item.sender.displayName}, {item.sender.age}
                      </h2>
                      {item.isSuperLike && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F16C4B] text-white text-[11px] font-semibold">
                          <Star className="w-3 h-3" /> Coup de cœur
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#777777]">
                      {item.sender.approximateArea} · Cible : {item.targetType}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => blockUser(item.sender.userId)}
                      className="p-2.5 rounded-full border border-[#E9E7E2] text-[#777777] hover:text-[#C93B2B] cursor-pointer"
                      title="Bloquer"
                    >
                      <Ban className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => respond(item.likeId, "DECLINE")}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-[#E9E7E2] text-xs font-semibold cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Refuser
                    </button>
                    <button
                      type="button"
                      onClick={() => respond(item.likeId, "ACCEPT")}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#151515] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-4 h-4 text-[#F16C4B]" /> Accepter
                    </button>
                  </div>
                </div>

                {item.comment && (
                  <div className="rounded-2xl bg-[#F8F7F4] border border-[#D9C6AC] p-3.5 text-sm text-[#151515]">
                    « {item.comment} »
                  </div>
                )}

                {item.sender.compatibility && (
                  <CompatibilityCard compatibility={item.sender.compatibility} compact />
                )}
              </div>
            ))}
          </div>
        )}

        {sent.length > 0 && (
          <section className="space-y-3 pt-4">
            <h2 className="font-display text-lg font-bold">Intérêts envoyés</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sent.map((s) => (
                <div
                  key={s.likeId}
                  className="rounded-2xl bg-white border border-[#E9E7E2] p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-sm">
                      {s.receiver?.displayName || "Profil"}
                    </div>
                    <div className="text-xs text-[#777777]">
                      Statut : {s.status === "ACCEPTED" ? "Match accepté" : "En attente"}
                    </div>
                  </div>
                  {s.isSuperLike && (
                    <span className="text-[11px] font-semibold text-[#F16C4B]">Coup de cœur</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
