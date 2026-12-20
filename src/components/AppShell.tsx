"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  ArrowLeftRight,
  UserCog,
  ShieldCheck,
  Headphones,
  LogOut,
  Menu,
  X,
  UserPlus,
  Wallet,
  CheckCircle2,
  Accessibility,
  CreditCard,
  LayoutDashboard,
  Eye,
  EyeOff,
  Bell,
  CheckCheck,
  Users,
  History,
} from "lucide-react";
import { BestCashLogo } from "./Logo";
import { LanguageSelector } from "./LanguageSelector";
import { useBestCash } from "@/lib/store";
import { t } from "@/lib/i18n";

interface AppShellProps {
  children: React.ReactNode;
  mode?: "client" | "admin";
}

export function AppShell({ children, mode = "client" }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    locale,
    isLoading,
    session,
    logout,
    activeAccount,
    accounts,
    setActiveAccountId,
    transactions,
    supportMessages,
    hideBalances,
    toggleHideBalances,
    notifications,
    unreadNotifications,
    markAllNotificationsRead,
  } = useBestCash();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const isClientSession = session?.role === "CLIENT";
  const showAdminSwitcher = !isClientSession;
  const pendingCount = transactions.filter((tx) => tx.status === "pending").length;
  const openSupportCount = supportMessages.filter((m) => m.status === "open").length;

  const handleLogout = async () => {
    await logout();
    window.location.assign(mode === "admin" ? "/admin/login" : "/login");
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setNotifOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  interface NavItem {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }

  const clientLinks: NavItem[] = [
    { href: "/", label: t(locale, "navHome"), icon: Home },
    { href: "/transfer", label: t(locale, "navTransfer"), icon: ArrowLeftRight },
    { href: "/transfers", label: "Historique des virements", icon: History },
    { href: "/account", label: t(locale, "navManageAccount"), icon: UserCog },
    { href: "/support", label: t(locale, "navSupport"), icon: Headphones },
  ];

  const adminLinks: NavItem[] = [
    { href: "/admin", label: t(locale, "navDashboard"), icon: LayoutDashboard },
    { href: "/admin/users", label: "Liste des utilisateurs", icon: Users },
    {
      href: "/admin/transfers",
      label: "Historique des virements",
      icon: History,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { href: "/admin/create-account", label: t(locale, "navCreateAccount"), icon: UserPlus },
    { href: "/admin#balance-mgmt", label: t(locale, "navBalanceMgmt"), icon: Wallet },
    {
      href: "/admin/support",
      label: "Messages clients",
      icon: Headphones,
      badge: openSupportCount > 0 ? openSupportCount : undefined,
    },
  ];

  const navItems = mode === "admin" ? adminLinks : clientLinks;

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAFB]">
      {/* WCAG 2.1 AA Skip Link */}
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-[#111827] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:ring-2 focus:ring-[#F58220]"
      >
        {t(locale, "skipToContent")}
      </a>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 text-[#111827] hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href={mode === "admin" ? "/admin" : "/"} className="focus:outline-none shrink-0">
              <BestCashLogo variant="dark" size="sm" />
            </Link>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Mode Discret (Masquer les montants) */}
            <button
              type="button"
              onClick={toggleHideBalances}
              aria-pressed={hideBalances}
              aria-label={hideBalances ? "Afficher les montants" : "Masquer les montants (mode discret)"}
              title={hideBalances ? "Afficher les montants" : "Mode discret (masquer les soldes)"}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-all cursor-pointer ${
                hideBalances
                  ? "bg-[#111827] text-[#F59E0B] border-[#111827]"
                  : "bg-white text-[#6B7280] border-slate-200 hover:border-[#F58220] hover:text-[#111827]"
              }`}
            >
              {hideBalances ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>

            {/* Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-expanded={notifOpen}
                aria-label={`Notifications (${unreadNotifications} non lues)`}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 bg-white text-[#6B7280] hover:border-[#F58220] hover:text-[#111827] transition-all cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-4.5 h-4.5 px-1 rounded-full bg-[#F58220] text-white text-[10px] font-extrabold ring-2 ring-white">
                    {unreadNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Centre de notifications"
                  className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden z-50"
                >
                  <div className="px-4 py-3 bg-[#111827] text-white flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#FCD34D]">
                      Notifications ({unreadNotifications})
                    </span>
                    {unreadNotifications > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Tout lire
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 text-xs transition-colors ${
                          n.read ? "bg-white" : "bg-[#FFF9F2]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-[#111827] flex items-center gap-1.5">
                            {!n.read && (
                              <span className="w-2 h-2 rounded-full bg-[#F58220] shrink-0" />
                            )}
                            {n.title}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">{n.time}</span>
                        </div>
                        <p className="text-[#6B7280] mt-1 leading-relaxed">{n.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:block">
              <LanguageSelector codes={["fr", "en", "de", "es"]} variant="flags" />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white px-3.5 py-2 text-xs sm:text-sm font-bold tracking-wide transition-all shadow-sm cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t(locale, "logout")}</span>
            </button>
          </div>
        </div>

        {/* Account Identity Banner — clean white */}
        <div className="bg-white border-t border-[#E5E7EB] border-b border-[#E5E7EB]">
          <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-2 text-[#111827]">
            {/* Left: Desktop full details, Mobile compact */}
            <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#111827] text-[#F59E0B] text-[11px] font-bold shrink-0">
                {activeAccount.fullName.charAt(0)}
              </span>

              {/* On mobile in Admin mode with multiple accounts, show selector directly without duplicating the name */}
              {showAdminSwitcher && accounts.length > 1 ? (
                <div className="flex items-center gap-2 min-w-0">
                  <select
                    value={activeAccount.id}
                    onChange={(e) => setActiveAccountId(e.target.value)}
                    aria-label="Titulaire actif"
                    className="sm:hidden max-w-[185px] truncate rounded-lg bg-[#111827]/12 border border-[#111827]/20 px-2 py-0.5 text-xs font-extrabold text-[#111827] cursor-pointer"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.fullName}
                      </option>
                    ))}
                  </select>
                  <span className="hidden sm:inline font-extrabold tracking-wide truncate">
                    {activeAccount.fullName}
                  </span>
                </div>
              ) : (
                <span className="font-extrabold tracking-wide truncate">
                  {activeAccount.fullName}
                </span>
              )}

              <span className="hidden md:inline text-[#111827]/40">|</span>
              <span className="hidden md:inline font-semibold whitespace-nowrap">
                {t(locale, "accountNumber")} :{" "}
                <span className="font-mono font-bold tracking-wider">
                  {activeAccount.accountNumber}
                </span>
              </span>
            </div>

            {/* Right: Desktop switcher + Card pill */}
            <div className="flex items-center gap-2 shrink-0">
              {showAdminSwitcher && accounts.length > 1 && (
                <label className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold">
                  <span className="sr-only">Changer de titulaire</span>
                  <select
                    value={activeAccount.id}
                    onChange={(e) => setActiveAccountId(e.target.value)}
                    aria-label="Titulaire actif"
                    className="rounded-lg bg-[#111827]/12 hover:bg-[#111827]/18 border border-[#111827]/20 px-2.5 py-1 text-xs font-bold text-[#111827] cursor-pointer"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.fullName}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                  activeAccount.status === "active"
                    ? "bg-[#111827] text-[#FCD34D]"
                    : "bg-red-700 text-white"
                }`}
              >
                <CreditCard className="w-3 h-3" />
                •••• {activeAccount.cardLast4}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body: Navy Sidebar + Content */}
      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Navigation principale"
          className="hidden lg:flex lg:flex-col w-68 shrink-0 bg-navy-sidebar text-white justify-between border-r border-[#F58220]/20"
        >
          <div className="p-4">
            <p className="px-3 pt-2 pb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F59E0B]/80 border-b border-white/10">
              {t(locale, "accountServices")}
            </p>
            <nav className="mt-3 flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || (item.href === "/admin" && pathname === "/admin");
                return (
                  <Link
                    key={item.href + item.label}
                    href={item.href}
                    className={`group flex items-center justify-between rounded-md px-3.5 py-2.5 text-sm font-semibold transition-colors border-l-[3px] ${
                      isActive
                        ? "bg-[#1F2937] border-[#F58220] text-white"
                        : "border-transparent text-slate-200/90 hover:bg-white/6 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`w-4.5 h-4.5 ${
                          isActive ? "text-white" : "text-[#F59E0B]/85 group-hover:text-[#FCD34D]"
                        }`}
                      />
                      {item.label}
                    </span>
                    {item.badge ? (
                      <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-white text-[#111827] text-xs font-extrabold">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* WCAG 2.1 AA Card at bottom of sidebar (from Mockup 3) */}
          <div className="p-4 space-y-3">
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#FCD34D] mb-1.5">
                <Accessibility className="w-4 h-4 shrink-0" />
                {t(locale, "wcagTitle")}
              </div>
              <p className="text-slate-300/90 leading-relaxed text-[11.5px]">
                {t(locale, "wcagBody")}
              </p>
            </div>
            <div className="flex items-center gap-2 px-2 text-[11px] text-slate-400">
              <ShieldCheck className="w-4 h-4 text-[#F58220] shrink-0" />
              <span>SSL/TLS 256-bit sécurisé</span>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu mobile">
            <div
              className="fixed inset-0 bg-[#111827]/70 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-navy-sidebar text-white shadow-2xl flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <BestCashLogo variant="light" size="sm" />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Fermer le menu"
                    className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="mt-4 flex flex-col gap-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href + item.label}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                          isActive
                            ? "bg-[#F58220] text-white"
                            : "text-slate-200 hover:bg-white/10"
                        }`}
                      >
                        <Icon className="w-4.5 h-4.5 text-[#F59E0B]" />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
                <LanguageSelector codes={["fr", "en", "de", "es", "nl", "pt"]} variant="flags" />
                <p className="text-[11px] text-slate-400">WCAG 2.1 AA · SSL/TLS 256-bit</p>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main id="main-content" className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          {isLoading ? (
            <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Chargement en cours">
              <div className="h-8 w-56 rounded-lg bg-[#E4DDD0]" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 h-48 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB]" />
                <div className="h-48 rounded-2xl bg-[#111827]/15 border border-[#E5E7EB]" />
              </div>
              <div className="h-64 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB]" />
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Native-Style Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigation rapide mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(8,27,51,0.06)]"
      >
        <div className="grid grid-cols-4 h-16 max-w-md mx-auto px-2">
          {(mode === "client"
            ? [
                { href: "/", label: "Accueil", icon: Home },
                { href: "/transfer", label: "Virement", icon: ArrowLeftRight },
                { href: "/transfers", label: "Historique", icon: History },
                { href: "/account", label: "Compte", icon: UserCog },
              ]
            : [
                { href: "/admin", label: "Admin", icon: LayoutDashboard },
                { href: "/admin/users", label: "Clients", icon: Users },
                { href: "/admin/transfers", label: "Virements", icon: History },
                { href: "/admin/create-account", label: "Nouveau", icon: UserPlus },
              ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center gap-1 text-[10.5px] font-bold transition-colors ${
                  active ? "text-[#F58220]" : "text-[#6B7280]"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? "text-[#F58220]" : "text-[#111827]/70"}`} />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
