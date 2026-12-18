"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NoBluffLogo } from "@/components/NoBluffLogo";
import {
  Bell,
  Compass,
  Heart,
  LogOut,
  MessageSquare,
  Shield,
  SlidersHorizontal,
  User,
} from "lucide-react";

interface MeData {
  userId: string;
  displayName: string;
  completenessScore: number;
  adminRole: string;
  subscription: {
    plan: string;
    super_likes_balance: number;
  };
  unreadNotifs: number;
  pendingLikes: number;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<MeData | null>(null);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState<
    Array<{ id: string; title: string; body: string; is_read: number; link_url: string | null }>
  >([]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => {
        if (r.status === 401) {
          router.push("/auth");
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (data?.authenticated) setMe(data);
      })
      .catch(() => {});
  }, [pathname, router]);

  async function toggleNotifs() {
    const next = !showNotifs;
    setShowNotifs(next);
    if (next) {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifs(data.notifications || []);
        await fetch("/api/notifications", { method: "PATCH", body: JSON.stringify({}) });
        setMe((prev) => (prev ? { ...prev, unreadNotifs: 0 } : prev));
      }
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth");
  }

  const navItems = [
    { href: "/app", label: "Découvrir", icon: Compass },
    { href: "/app/likes", label: "Likes", icon: Heart, badge: me?.pendingLikes || 0 },
    { href: "/app/messages", label: "Messages", icon: MessageSquare },
    { href: "/app/profile", label: "Profil", icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] pb-24 md:pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/92 backdrop-blur-xl border-b border-[#E3E6EC]/80">
        <div className="max-w-6xl mx-auto px-4 h-14 md:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <Link href="/app">
              <NoBluffLogo size="sm" />
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[#111111] text-white"
                        : "text-[#2E3138] hover:bg-[#F5F6F8]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                    {item.badge ? (
                      <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-[#1B4BFF] text-white tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
              <Link
                href="/app/settings"
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                  pathname === "/app/settings"
                    ? "bg-[#111111] text-white"
                    : "text-[#2E3138] hover:bg-[#F5F6F8]"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Sécurité & Offres</span>
              </Link>
              {me && me.adminRole !== "NONE" && (
                <Link
                  href="/app/admin"
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                    pathname === "/app/admin"
                      ? "bg-[#1B4BFF] text-white"
                      : "text-[#1B4BFF] hover:bg-[#EEF2FF]"
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  <span>Admin</span>
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2 relative">
            {me && (
              <span className="hidden sm:inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-1.5 rounded-full bg-[#F5F6F8] text-[#111111]">
                <span className="w-2 h-2 rounded-full bg-[#1B4BFF]" />
                {me.displayName} · {me.subscription.plan}
              </span>
            )}

            <button
              type="button"
              onClick={toggleNotifs}
              aria-label="Notifications"
              className="relative p-2.5 rounded-full bg-[#F5F6F8] hover:bg-[#ECEEF2] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4 text-[#111111]" />
              {me && me.unreadNotifs > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-[#1B4BFF] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {me.unreadNotifs}
                </span>
              )}
            </button>

            <Link
              href="/app/settings"
              className="md:hidden p-2.5 rounded-full bg-[#F5F6F8]"
              aria-label="Paramètres et sécurité"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#111111]" />
            </Link>

            <button
              type="button"
              onClick={logout}
              aria-label="Se déconnecter"
              className="p-2.5 rounded-full bg-[#F5F6F8] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-12 w-80 rounded-3xl bg-white border border-[#E3E6EC] shadow-xl p-3 space-y-2 z-50">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#666B75] px-2 pt-1">
                  Notifications récentes
                </div>
                {notifs.length === 0 ? (
                  <p className="text-xs text-[#666B75] px-2 py-2">
                    Aucune notification pour le moment.
                  </p>
                ) : (
                  <div className="max-h-72 overflow-y-auto space-y-1.5">
                    {notifs.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link_url || "/app"}
                        onClick={() => setShowNotifs(false)}
                        className="block rounded-2xl p-3 bg-[#F5F6F8] hover:bg-[#ECEEF2] transition-colors"
                      >
                        <div className="text-xs font-semibold text-[#111111]">{n.title}</div>
                        <div className="text-xs text-[#666B75] mt-0.5">{n.body}</div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 pt-3 pb-6 md:py-6">{children}</main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xl border-t border-[#E3E6EC] shadow-[0_-8px_32px_rgba(17,17,17,0.06)] px-2 py-2 flex items-center justify-around">
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
                active ? "text-[#1B4BFF]" : "text-[#666B75]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
              {item.badge ? (
                <span className="absolute top-0 right-1 h-4 min-w-4 px-1 rounded-full bg-[#1B4BFF] text-white text-[10px] flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
