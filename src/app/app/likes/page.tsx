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
          <h1 className="font-display text-2xl font-extrabold">
            Quelqu&apos;un a remarqué ton profil.
          </h1>
          <p className="text-xs text-[#666B75]">
            Une personne s&apos;intéresse à toi. À toi de voir si l&apos;intérêt est réciproque.
          </p>
        </div>

        {banner && (
          <div className="rounded-2xl bg-[#111111] text-white p-4 flex items-center justify-between gap-3 text-xs font-semibold">
            <span>{banner}</span>
            <Link href="/app/messages" className="text-[#60A5FA] underline">
              Ouvrir Messages →
            </Link>
          </div>
        )}

        {loading ? (
          <div className="text-sm text-[#666B75]">Chargement...</div>
        ) : received.length === 0 ? (
          <div className="rounded-[28px] bg-[#F5F6F8] p-10 text-center text-sm text-[#666B75]">
            Aucun intérêt en attente pour le moment.
          </div>
        ) : (
          <div className="space-y-4">
            {received.map((item) => (
              <div
                key={item.likeId}
                className="rounded-[28px] bg-white border border-[#E3E6EC] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-xl font-extrabold">
                        {item.sender.displayName}, {item.sender.age}
                      </h2>
                      {item.isSuperLike && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1B4BFF] text-white text-[11px] font-bold">
                          <Star className="w-3 h-3" /> Coup de cœur
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#666B75] mt-0.5">
                      {item.sender.approximateArea} · Cible : {item.targetType}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => blockUser(item.sender.userId)}
                      className="p-2.5 rounded-full bg-[#F5F6F8] text-[#666B75] hover:text-[#DC2626] cursor-pointer"
                      title="Bloquer"
                    >
                      <Ban className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => respond(item.likeId, "DECLINE")}
                      className="inline-flex items-center gap-1 px-4 py-2.5 rounded-full bg-[#F5F6F8] text-xs font-bold cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Passer
                    </button>
                    <button
                      type="button"
                      onClick={() => respond(item.likeId, "ACCEPT")}
                      className="inline-flex items-center gap-1 px-5 py-2.5 rounded-full bg-[#1B4BFF] text-white text-xs font-bold cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Répondre
                    </button>
                  </div>
                </div>

                {item.comment && (
                  <div className="rounded-2xl bg-[#EEF2FF] p-4 text-sm text-[#111111]">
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
                  className="rounded-2xl bg-[#F5F6F8] p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-sm">
                      {s.receiver?.displayName || "Profil"}
                    </div>
                    <div className="text-xs text-[#666B75]">
                      {s.status === "ACCEPTED" ? "Match accepté" : "En attente"}
                    </div>
                  </div>
                  {s.isSuperLike && (
                    <span className="text-[11px] font-bold text-[#1B4BFF]">Coup de cœur</span>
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
