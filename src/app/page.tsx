"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  Send,
  SlidersHorizontal,
  TrendingUp,
  Calendar,
  Search,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BalanceChart } from "@/components/BalanceChart";
import { VirtualVisaCard } from "@/components/VirtualVisaCard";
import { TransactionDetailDrawer } from "@/components/TransactionDetailDrawer";
import { useBestCash, type PeriodKey, type Transaction } from "@/lib/store";
import { t, formatCurrency } from "@/lib/i18n";

export default function ClientDashboardPage() {
  const { locale, hideBalances, activeAccount, transactions, getBalanceSeries } = useBestCash();
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "in" | "out" | "card">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const accountTxs = useMemo(
    () => transactions.filter((tx) => tx.accountId === activeAccount.id),
    [transactions, activeAccount.id]
  );

  const filteredTxs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accountTxs.filter((tx) => {
      if (q) {
        const hay = `${tx.counterparty} ${tx.label} ${tx.reference} ${tx.category ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (typeFilter === "in" && tx.amount <= 0) return false;
      if (typeFilter === "out" && (tx.amount >= 0 || tx.type === "card_payment")) return false;
      if (typeFilter === "card" && tx.type !== "card_payment") return false;
      if (statusFilter !== "all" && tx.status !== statusFilter) return false;
      return true;
    });
  }, [accountTxs, searchQuery, typeFilter, statusFilter]);

  const pendingCount = accountTxs.filter((tx) => tx.status === "pending").length;
  const totalIn = accountTxs
    .filter((tx) => tx.amount > 0 && tx.status !== "rejected")
    .reduce((sum, tx) => sum + tx.amount, 0);
  const totalOut = accountTxs
    .filter((tx) => tx.amount < 0 && tx.status !== "rejected")
    .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

  const chartData = getBalanceSeries(activeAccount.id, period);
  const cur = activeAccount.currency || "EUR";
  const maskMoney = (value: number, signed = false) => {
    if (hideBalances) return "••• •••,••";
    return `${signed && value > 0 ? "+" : ""}${formatCurrency(value, locale, cur)}`;
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" || typeFilter !== "all" || statusFilter !== "all";

  return (
    <AppShell mode="client">
      <div className="space-y-6">
        {/* Account Suspended Alert if deactivated */}
        {activeAccount.status === "suspended" && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 border border-red-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-red-900"
          >
            <div className="flex items-center gap-3">
              <XCircle className="w-5 h-5 text-red-600 shrink-0" />
              <p className="text-sm font-semibold">
                Ce compte est actuellement désactivé. Les virements sortants sont suspendus.
              </p>
            </div>
            <Link
              href="/account"
              className="text-xs font-extrabold uppercase tracking-wider text-red-700 underline"
            >
              Réactiver dans Gérer le compte
            </Link>
          </div>
        )}

        {/* Top Hero Grid: Card first on mobile, Balance left + Card right on desktop */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
          {/* Solde Actuel Hero */}
          <section className="order-2 xl:order-1 xl:col-span-2 card-fintech rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#475569]">
                  {t(locale, "currentBalance")}
                </p>
                <p className="mt-2 text-4xl sm:text-5xl font-bold tracking-tight text-[#0F172A] font-display">
                  {maskMoney(activeAccount.balance)}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-700">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5">
                    <TrendingUp className="w-3.5 h-3.5" />
                    +2,8 % sur 30 jours
                  </span>
                  <span className="text-[#475569]">
                    · Compte {activeAccount.status === "active" ? "Actif" : "Désactivé"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/transfer"
                  className="bg-orange-cta text-white text-xs sm:text-sm font-extrabold px-4 py-2.5 rounded-xl shadow-md shadow-[#1D4ED8]/25 inline-flex items-center gap-2 transition-all"
                >
                  <Send className="w-4 h-4" />
                  {t(locale, "navTransfer")}
                </Link>
                <Link
                  href="/account"
                  className="bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#93C5FD]" />
                  {t(locale, "navManageAccount")}
                </Link>
              </div>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100 relative z-10">
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                  Entrées récentes
                </p>
                <p className="mt-1 text-lg font-extrabold text-emerald-700 font-mono">
                  {hideBalances ? "••• •••,••" : `+${formatCurrency(totalIn, locale, cur)}`}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                  Sorties récentes
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#0F172A] font-mono">
                  {hideBalances ? "••• •••,••" : `-${formatCurrency(totalOut, locale, cur)}`}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                  En attente de validation
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#1D4ED8] font-mono">
                  {pendingCount} opération{pendingCount > 1 ? "s" : ""}
                </p>
              </div>
            </div>
          </section>

          {/* Interactive 3D Virtual VISA Card + RIB */}
          <section aria-label="Carte prépayée VISA BestCash" className="order-1 xl:order-2 flex flex-col justify-center">
            <VirtualVisaCard />
          </section>
        </div>

        {/* Balance History Chart + Period Selector */}
        <section className="card-fintech rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-extrabold text-[#0F172A]">
                {t(locale, "balanceHistory")}
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                {t(locale, "selectPeriod")}
              </p>
            </div>

            <div className="inline-flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              <label htmlFor="period-select" className="sr-only">
                Période
              </label>
              <select
                id="period-select"
                value={period}
                onChange={(e) => setPeriod(e.target.value as PeriodKey)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#0F172A] cursor-pointer hover:border-[#2563EB] transition-colors"
              >
                <option value="7d">{t(locale, "period7d")}</option>
                <option value="30d">{t(locale, "period30d")}</option>
                <option value="90d">{t(locale, "period90d")}</option>
                <option value="1y">{t(locale, "period1y")}</option>
              </select>
            </div>
          </div>

          <div className={hideBalances ? "blur-sm select-none pointer-events-none transition-all" : "transition-all"}>
            <BalanceChart data={chartData} locale={locale} currency={cur} height={240} />
          </div>
        </section>

        {/* Recent Transactions with Search, Filters & Detail Drawer */}
        <section className="card-fintech rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#0F172A]">
                  {t(locale, "recentTransactions")}
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Cliquez sur une opération pour consulter son détail complet ({filteredTxs.length} résultat{filteredTxs.length > 1 ? "s" : ""})
                </p>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setTypeFilter("all");
                    setStatusFilter("all");
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Réinitialiser les filtres
                </button>
              )}
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un bénéficiaire, une référence, une catégorie..."
                  aria-label="Rechercher une transaction"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white pl-10 pr-4 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1 text-xs font-bold">
                  {[
                    { id: "all", label: "Tous" },
                    { id: "in", label: "Entrées" },
                    { id: "out", label: "Virements" },
                    { id: "card", label: "Carte" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTypeFilter(tab.id as typeof typeFilter)}
                      className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                        typeFilter === tab.id
                          ? "bg-[#0F172A] text-white shadow-2xs"
                          : "text-[#475569] hover:text-[#0F172A]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Filtrer par statut"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#0F172A] cursor-pointer"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="pending">En attente</option>
                  <option value="approved">Validée</option>
                  <option value="rejected">Rejetée</option>
                </select>
              </div>
            </div>
          </div>

          {filteredTxs.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2">
              <p className="text-sm font-bold text-[#0F172A]">
                Aucune opération ne correspond à vos filtres.
              </p>
              <p className="text-xs text-[#475569]">
                Essayez de modifier votre recherche ou de réinitialiser les filtres.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTxs.map((tx) => {
                const isPositive = tx.amount > 0;
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setSelectedTx(tx)}
                    className="w-full text-left px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          tx.type === "card_payment"
                            ? "bg-indigo-50 text-indigo-700"
                            : isPositive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-orange-50 text-[#1D4ED8]"
                        }`}
                      >
                        {tx.type === "card_payment" ? (
                          <CreditCard className="w-5 h-5" />
                        ) : isPositive ? (
                          <ArrowDownLeft className="w-5 h-5" />
                        ) : (
                          <ArrowUpRight className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#0F172A] truncate group-hover:text-[#1D4ED8] transition-colors">
                          {tx.counterparty}
                        </p>
                        <p className="text-xs text-[#475569] mt-0.5">
                          {tx.label} · {tx.date} ·{" "}
                          <span className="font-mono text-[11px]">{tx.reference}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          tx.status === "approved"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : tx.status === "pending"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                      >
                        {tx.status === "approved" ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : tx.status === "pending" ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {tx.status === "approved"
                          ? t(locale, "statusApproved")
                          : tx.status === "pending"
                          ? t(locale, "statusPending")
                          : t(locale, "statusRejected")}
                      </span>

                      <span
                        className={`font-mono text-sm sm:text-base font-extrabold min-w-[125px] text-right ${
                          isPositive ? "text-emerald-700" : "text-red-600"
                        }`}
                      >
                        {maskMoney(tx.amount, true)}
                      </span>

                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#0F172A] hidden sm:block shrink-0" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Transaction Detail Slide-Over Drawer */}
      <TransactionDetailDrawer
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </AppShell>
  );
}
