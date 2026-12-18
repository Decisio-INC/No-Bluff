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
    <div className="min-h-screen bg-[#F8F7F4] text-[#151515] pb-24 md:pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F8F7F4]/95 backdrop-blur border-b border-[#E9E7E2]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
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
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#151515] text-[#F8F7F4]"
                        : "text-[#292929] hover:bg-[#E9E7E2]/60"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                    {item.badge ? (
                      <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-[#F16C4B] text-white tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
              <Link
                href="/app/settings"
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                  pathname === "/app/settings"
                    ? "bg-[#151515] text-[#F8F7F4]"
                    : "text-[#292929] hover:bg-[#E9E7E2]/60"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Sécurité & Offres</span>
              </Link>
              {me && me.adminRole !== "NONE" && (
                <Link
                  href="/app/admin"
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                    pathname === "/app/admin"
                      ? "bg-[#F16C4B] text-white"
                      : "text-[#F16C4B] hover:bg-[#F16C4B]/10"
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
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-white border border-[#E9E7E2] text-[#292929]">
                <span className="w-2 h-2 rounded-full bg-[#F16C4B]" />
                {me.displayName} · {me.subscription.plan}
              </span>
            )}

            <button
              type="button"
              onClick={toggleNotifs}
              aria-label="Notifications"
              className="relative p-2 rounded-full border border-[#E9E7E2] bg-white hover:bg-[#E9E7E2]/50 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4 text-[#151515]" />
              {me && me.unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-[#F16C4B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {me.unreadNotifs}
                </span>
              )}
            </button>

            <Link
              href="/app/settings"
              className="md:hidden p-2 rounded-full border border-[#E9E7E2] bg-white"
              aria-label="Paramètres et sécurité"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#151515]" />
            </Link>

            <button
              type="button"
              onClick={logout}
              aria-label="Se déconnecter"
              className="p-2 rounded-full border border-[#E9E7E2] bg-white hover:bg-[#FCECEB] hover:text-[#C93B2B] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl bg-white border border-[#E9E7E2] shadow-lg p-3 space-y-2 z-50">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#777777] px-1">
                  Notifications récentes
                </div>
                {notifs.length === 0 ? (
                  <p className="text-xs text-[#777777] px-1 py-2">Aucune notification pour le moment.</p>
                ) : (
                  <div className="max-h-72 overflow-y-auto space-y-1.5">
                    {notifs.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link_url || "/app"}
                        onClick={() => setShowNotifs(false)}
                        className="block rounded-xl p-2.5 bg-[#F8F7F4] hover:bg-[#E9E7E2]/60 transition-colors"
                      >
                        <div className="text-xs font-semibold text-[#151515]">{n.title}</div>
                        <div className="text-xs text-[#777777] mt-0.5">{n.body}</div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-[#E9E7E2] px-2 py-2 flex items-center justify-around">
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
                active ? "text-[#F16C4B]" : "text-[#777777]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
              {item.badge ? (
                <span className="absolute top-0 right-1 h-4 min-w-4 px-1 rounded-full bg-[#F16C4B] text-white text-[10px] flex items-center justify-center">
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
