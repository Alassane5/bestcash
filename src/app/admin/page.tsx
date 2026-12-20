"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  PlusCircle,
  MinusCircle,
  Check,
  X,
  UserPlus,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  Wallet,
  ShieldCheck,
  Activity,
  Search,
  Power,
  FileText,
  History,
  Calendar,
  ArrowRight,
  KeyRound,
  Copy,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BalanceChart } from "@/components/BalanceChart";
import { useBestCash, type PeriodKey, type Transaction } from "@/lib/store";
import { t, formatCurrency } from "@/lib/i18n";

const REJECTION_PRESETS = [
  "Plafond de virement dépassé",
  "IBAN bénéficiaire non vérifié",
  "Vérification conformité KYC requise",
  "Demande d'annulation du client",
];

export default function AdminDashboardPage() {
  const {
    locale,
    hideBalances,
    accounts,
    activeAccount,
    setActiveAccountId,
    transactions,
    auditLogs,
    otpCodes,
    adjustBalance,
    updateTransactionStatus,
    toggleAccountStatus,
    getBalanceSeries,
    refresh,
    notify,
  } = useBestCash();

  // Balance Management
  const [adjustAmount, setAdjustAmount] = useState("2500");
  const [adjustNote, setAdjustNote] = useState("");
  const [period, setPeriod] = useState<PeriodKey>("30d");

  // Validation filter + Rejection modal
  const [txFilter, setTxFilter] = useState<"pending" | "all">("pending");
  const [rejectingTx, setRejectingTx] = useState<Transaction | null>(null);
  const [rejectionReason, setRejectionReason] = useState(REJECTION_PRESETS[0]);

  // Directory search
  const [clientQuery, setClientQuery] = useState("");
  const [copiedOtpId, setCopiedOtpId] = useState<string | null>(null);
  const [refreshingOtps, setRefreshingOtps] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const activeOtpCount = otpCodes.filter(
    (o) => !o.used && (nowMs === 0 || o.expiresAt > nowMs)
  ).length;

  const handleCopyOtp = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedOtpId(id);
      notify(`Code OTP ${code} copié dans le presse-papiers.`, "success");
      setTimeout(() => setCopiedOtpId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      notify("Impossible de copier le code.", "error");
    }
  };

  const handleRefreshOtps = async () => {
    setRefreshingOtps(true);
    await refresh();
    setRefreshingOtps(false);
  };

  // Executive KPIs
  const totalAum = accounts.reduce((sum, acc) => sum + acc.balance, 0);
  const activeAccountsCount = accounts.filter((a) => a.status === "active").length;
  const globalPendingCount = transactions.filter((tx) => tx.status === "pending").length;
  const approvedVolume = transactions
    .filter((tx) => tx.status === "approved")
    .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

  const maskMoney = (amount: number, signed = false, currency = "EUR") => {
    if (hideBalances) return "••• •••,••";
    return `${signed && amount > 0 ? "+" : ""}${formatCurrency(amount, locale, currency)}`;
  };

  const handleAdjust = (kind: "credit" | "debit") => {
    const val = parseFloat(adjustAmount.replace(",", "."));
    if (!val || val <= 0) {
      notify("Veuillez saisir un montant valide supérieur à 0 €.", "error");
      return;
    }
    adjustBalance(activeAccount.id, val, kind, adjustNote);
    setAdjustNote("");
  };

  const confirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingTx) return;
    updateTransactionStatus(rejectingTx.id, "rejected", rejectionReason);
    setRejectingTx(null);
  };

  const accountTxs = transactions.filter((tx) => tx.accountId === activeAccount.id);
  const displayedTxs =
    txFilter === "pending"
      ? accountTxs.filter((tx) => tx.status === "pending")
      : accountTxs;

  const pendingCount = accountTxs.filter((tx) => tx.status === "pending").length;
  const chartData = getBalanceSeries(activeAccount.id, period);

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((acc) =>
      `${acc.fullName} ${acc.username} ${acc.email} ${acc.accountNumber}`.toLowerCase().includes(q)
    );
  }, [accounts, clientQuery]);

  return (
    <AppShell mode="admin">
      <div className="space-y-6">
        {/* Header + Quick Shortcuts */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
              Tableau de bord
            </h1>
            <p className="hidden sm:block text-sm text-[#6B7280] mt-0.5">
              Supervision des encours, validations de virements et gestion des comptes clients.
            </p>
          </div>

          <div className="hidden lg:flex flex-wrap items-center gap-2">
            <Link
              href="/admin/users"
              className="rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F9FAFB] text-[#111827] text-xs font-semibold px-3.5 py-2 inline-flex items-center gap-2 transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-[#6B7280]" />
              Utilisateurs ({accounts.length})
            </Link>
            <Link
              href="/admin/transfers"
              className="rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F9FAFB] text-[#111827] text-xs font-semibold px-3.5 py-2 inline-flex items-center gap-2 transition-colors"
            >
              <History className="w-3.5 h-3.5 text-[#6B7280]" />
              Historique virements
            </Link>
            <Link
              href="/admin/create-account"
              className="bg-orange-cta text-white text-xs font-semibold px-4 py-2 rounded-md inline-flex items-center gap-2 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Nouveau client
            </Link>
          </div>
        </div>

        {/* Unified Institutional Metrics Strip (Mercury / Swiss Bank style — zero pastel icon cards) */}
        <div className="bg-white border border-[#E5E7EB] rounded-lg grid grid-cols-2 xl:grid-cols-4 divide-y xl:divide-y-0 divide-x divide-[#E5E7EB]">
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#6B7280]">Encours total géré</p>
            <p className="mt-1.5 text-lg sm:text-2xl font-bold font-mono text-[#111827] truncate">
              {maskMoney(totalAum)}
            </p>
            <p className="text-[11px] text-[#6B7280] mt-1">
              {accounts.length} compte{accounts.length > 1 ? "s" : ""} client{accounts.length > 1 ? "s" : ""}
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#6B7280]">Comptes actifs</p>
            <p className="mt-1.5 text-lg sm:text-2xl font-bold font-mono text-[#111827]">
              {activeAccountsCount}
              <span className="text-sm font-normal text-[#6B7280]"> / {accounts.length}</span>
            </p>
            <p className="text-[11px] text-[#6B7280] mt-1">
              {accounts.length - activeAccountsCount} suspendu{accounts.length - activeAccountsCount > 1 ? "s" : ""}
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#6B7280]">Validations en attente</p>
            <p className="mt-1.5 text-lg sm:text-2xl font-bold font-mono text-[#F58220]">
              {globalPendingCount}
            </p>
            <p className="text-[11px] text-[#6B7280] mt-1">Virements &amp; cartes</p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[#6B7280]">Volume validé</p>
            <p className="mt-1.5 text-lg sm:text-2xl font-bold font-mono text-[#111827] truncate">
              {maskMoney(approvedVolume)}
            </p>
            <p className="text-[11px] text-[#6B7280] mt-1">Opérations exécutées</p>
          </div>
        </div>

        {/* Admin OTP Transfer Codes Panel */}
        <section className="card-fintech rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3 bg-[#F9FAFB]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#111827] text-[#F59E0B] flex items-center justify-center shrink-0">
                <KeyRound className="w-4.5 h-4.5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-[#111827]">
                    Codes de validation virement (OTP)
                  </h2>
                  {activeOtpCount > 0 && (
                    <span className="inline-flex items-center rounded-full bg-[#F58220] text-white text-[11px] font-bold px-2 py-0.5">
                      {activeOtpCount} actif{activeOtpCount > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280]">
                  Codes générés par les clients à transmettre manuellement pour confirmer leurs virements.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRefreshOtps}
              disabled={refreshingOtps}
              className="rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F9FAFB] text-[#111827] text-xs font-semibold px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingOtps ? "animate-spin" : ""}`} />
              Actualiser
            </button>
          </div>

          <div className="p-4 sm:p-5">
            {otpCodes.length === 0 ? (
              <p className="text-xs text-[#6B7280] text-center py-4">
                Aucun code de validation demandé pour le moment. Lorsqu&apos;un client initie un virement, son code apparaîtra ici.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {otpCodes.slice(0, 6).map((otp) => {
                  const isExpired = !otp.used && nowMs > 0 && otp.expiresAt <= nowMs;
                  const isActive = !otp.used && !isExpired;
                  const minsLeft =
                    nowMs > 0 ? Math.max(1, Math.ceil((otp.expiresAt - nowMs) / 60000)) : 15;
                  return (
                    <div
                      key={otp.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                        isActive
                          ? "border-[#F58220]/50 bg-orange-50/50"
                          : "border-[#E5E7EB] bg-white opacity-75"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#111827] truncate">
                            {otp.fullName}
                          </p>
                          <p className="text-[11px] font-mono text-[#6B7280] truncate">
                            {otp.accountNumber}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : otp.used
                              ? "bg-slate-100 text-slate-600"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {isActive
                            ? `Actif · ${minsLeft} min`
                            : otp.used
                            ? "Utilisé"
                            : "Expiré"}
                        </span>
                      </div>

                      {(otp.beneficiary || otp.amount != null) && (
                        <div className="text-[11px] text-[#6B7280] bg-white/80 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-[#111827]">
                            {otp.beneficiary || "Virement"}
                          </span>
                          {otp.amount != null && (
                            <span className="font-mono font-bold text-[#F58220] shrink-0">
                              {formatCurrency(
                                otp.amount,
                                locale,
                                accounts.find((a) => a.id === otp.accountId)?.currency || "EUR"
                              )}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="font-mono text-xl font-extrabold tracking-[0.25em] text-[#111827]">
                          {otp.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyOtp(otp.id, otp.code)}
                          className="rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedOtpId === otp.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#F59E0B]" />
                              Copié
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copier
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Main 12-Col Spacious Cockpit: Balance Management (7) + Validation Queue (5) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Balance Management & Chart */}
          <section id="balance-mgmt" className="xl:col-span-7 card-fintech rounded-2xl overflow-hidden">
            {/* Institutional Navy Balance Header */}
            <div className="bg-navy-sidebar text-white p-6 border-b border-[#F58220]/30">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F59E0B]">
                    {t(locale, "navBalanceMgmt")} · Compte piloté
                  </p>
                  <p className="mt-1 text-3xl sm:text-4xl font-bold font-display tracking-tight text-white">
                    {maskMoney(activeAccount.balance, false, activeAccount.currency || "EUR")}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300 font-medium">
                    {activeAccount.fullName} ·{" "}
                    <span className="font-mono text-[#FCD34D]">{activeAccount.accountNumber}</span>
                  </p>
                </div>

                <span
                  className={`self-start sm:self-center inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    activeAccount.status === "active"
                      ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"
                      : "bg-red-500/20 text-red-200 border border-red-400/30"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      activeAccount.status === "active" ? "bg-emerald-400" : "bg-red-400"
                    }`}
                  />
                  {activeAccount.status === "active" ? "Compte actif" : "Compte suspendu"}
                </span>
              </div>
            </div>

            {/* Credit / Debit Action Bar */}
            <div className="p-6 space-y-6">
              <div className="rounded-2xl bg-[#F9FAFB] border border-slate-200/80 p-4 space-y-3.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                  Opération directe sur le solde
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="adm-amount" className="block text-[11px] font-bold text-[#6B7280] mb-1">
                      Montant ({activeAccount.currency || "EUR"})
                    </label>
                    <input
                      id="adm-amount"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="50"
                      value={adjustAmount}
                      onChange={(e) => setAdjustAmount(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono font-bold text-[#111827]"
                    />
                  </div>
                  <div>
                    <label htmlFor="adm-note" className="block text-[11px] font-bold text-[#6B7280] mb-1">
                      Motif / Libellé (optionnel)
                    </label>
                    <input
                      id="adm-note"
                      type="text"
                      value={adjustNote}
                      onChange={(e) => setAdjustNote(e.target.value)}
                      placeholder="Ex : Dépôt agence, régularisation..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#111827]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleAdjust("credit")}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm py-2.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    {t(locale, "credit")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjust("debit")}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm py-2.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <MinusCircle className="w-4 h-4" />
                    {t(locale, "debit")}
                  </button>
                </div>
              </div>

              {/* Balance Evolution Chart */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base font-extrabold text-[#111827]">
                      {t(locale, "balanceHistory")}
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Évolution du solde du compte sélectionné
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#F58220]" aria-hidden="true" />
                    <label htmlFor="adm-period" className="sr-only">
                      Période
                    </label>
                    <select
                      id="adm-period"
                      value={period}
                      onChange={(e) => setPeriod(e.target.value as PeriodKey)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#111827] cursor-pointer"
                    >
                      <option value="7d">{t(locale, "period7d")}</option>
                      <option value="30d">{t(locale, "period30d")}</option>
                      <option value="90d">{t(locale, "period90d")}</option>
                      <option value="1y">{t(locale, "period1y")}</option>
                    </select>
                  </div>
                </div>

                <div className={hideBalances ? "blur-sm select-none pointer-events-none" : ""}>
                  <BalanceChart
                    data={chartData}
                    locale={locale}
                    currency={activeAccount.currency || "EUR"}
                    height={240}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Right 5 cols: Transaction Validation Queue */}
          <section id="validation" className="xl:col-span-5 card-fintech rounded-2xl p-6 space-y-4">
            <div className="pb-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {t(locale, "navValidation")}
                </h2>
              </div>

              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTxFilter("pending")}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                    txFilter === "pending"
                      ? "bg-[#111827] text-white"
                      : "text-[#6B7280] hover:text-[#111827]"
                  }`}
                >
                  En attente ({pendingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setTxFilter("all")}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                    txFilter === "all"
                      ? "bg-[#111827] text-white"
                      : "text-[#6B7280] hover:text-[#111827]"
                  }`}
                >
                  Toutes
                </button>
              </div>
            </div>

            {displayedTxs.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <CheckCircle2 className="w-11 h-11 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-[#111827]">
                  Aucune transaction en attente
                </p>
                <p className="text-xs text-[#6B7280]">
                  Toutes les opérations de ce compte ont été traitées.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-1">
                {displayedTxs.map((tx) => {
                  const isPositive = tx.amount > 0;
                  return (
                    <article
                      key={tx.id}
                      className="rounded-xl border border-slate-200/80 bg-[#FAFAFA] p-4 space-y-3 hover:border-[#F58220]/60 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            tx.type === "card_payment"
                              ? "bg-indigo-600 text-white"
                              : isPositive
                              ? "bg-[#111827] text-[#F59E0B]"
                              : "bg-[#F58220] text-white"
                          }`}
                        >
                          {tx.type === "card_payment" ? (
                            <CreditCard className="w-4.5 h-4.5" />
                          ) : isPositive ? (
                            <ArrowDownLeft className="w-4.5 h-4.5" />
                          ) : (
                            <ArrowUpRight className="w-4.5 h-4.5" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-extrabold text-[#111827] leading-snug">
                              {tx.label}
                            </p>
                            <span
                              className={`font-mono text-sm font-extrabold shrink-0 ${
                                isPositive ? "text-emerald-700" : "text-red-600"
                              }`}
                            >
                              {maskMoney(tx.amount, true, activeAccount.currency || "EUR")}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#6B7280] truncate mt-0.5">
                            {isPositive ? "De :" : "Vers :"} {tx.counterparty}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {tx.date} · <span className="font-mono">{tx.reference}</span>
                          </p>
                          {tx.rejectionReason && (
                            <p className="text-[11px] font-semibold text-red-600 mt-1">
                              Motif : {tx.rejectionReason}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                            tx.status === "pending"
                              ? "text-[#F58220]"
                              : tx.status === "approved"
                              ? "text-emerald-700"
                              : "text-red-600"
                          }`}
                        >
                          {tx.status === "pending" ? (
                            <Clock className="w-3.5 h-3.5" />
                          ) : tx.status === "approved" ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          {tx.status === "pending"
                            ? t(locale, "statusPending")
                            : tx.status === "approved"
                            ? t(locale, "statusApproved")
                            : t(locale, "statusRejected")}
                        </span>

                        {tx.status === "pending" && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateTransactionStatus(tx.id, "approved")}
                              className="inline-flex items-center gap-1 rounded-lg bg-orange-cta text-white px-3 py-1.5 text-xs font-extrabold shadow-xs cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {t(locale, "validate")}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingTx(tx);
                                setRejectionReason(REJECTION_PRESETS[0]);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-[#111827] px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              {t(locale, "reject")}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <Link
                href="/admin/transfers"
                className="text-xs font-extrabold text-[#F58220] hover:text-[#E06D0B] inline-flex items-center gap-1"
              >
                Voir tout l&apos;historique des virements
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </div>

        {/* Bottom 12-Col Section: Client Directory (7) + Audit Log (5) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Client Directory */}
          <section className="xl:col-span-7 card-fintech rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#111827]">
                  Comptes clients ({filteredClients.length})
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Sélectionnez un titulaire pour piloter son solde et ses validations
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-52">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={clientQuery}
                    onChange={(e) => setClientQuery(e.target.value)}
                    placeholder="Filtrer un client..."
                    aria-label="Filtrer les comptes clients"
                    className="w-full rounded-xl border border-slate-200 bg-[#F9FAFB] pl-9 pr-3 py-1.5 text-xs text-[#111827]"
                  />
                </div>
                <Link
                  href="/admin/users"
                  className="shrink-0 text-xs font-extrabold text-[#F58220] hover:text-[#E06D0B]"
                >
                  Tout voir →
                </Link>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredClients.map((acc) => {
                const isSelected = acc.id === activeAccount.id;
                return (
                  <div
                    key={acc.id}
                    className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      isSelected ? "bg-[#FFF9F2]" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#111827] text-[#F59E0B] font-extrabold text-xs flex items-center justify-center shrink-0">
                        {acc.fullName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#111827] truncate flex items-center gap-2">
                          {acc.fullName}
                          {isSelected && (
                            <span className="rounded-full bg-[#F58220]/15 text-[#F58220] px-2 py-0.5 text-[10px] font-extrabold">
                              Sélectionné
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#6B7280] font-mono truncate">
                          {acc.accountNumber} · @{acc.username}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
                      <span className="font-mono text-sm font-extrabold text-[#111827]">
                        {maskMoney(acc.balance, false, acc.currency || "EUR")}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          acc.status === "active"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                      >
                        {acc.status === "active" ? "Actif" : "Suspendu"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {!isSelected && (
                          <button
                            type="button"
                            onClick={() => setActiveAccountId(acc.id)}
                            className="rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                          >
                            Piloter
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleAccountStatus(acc.id)}
                          title={acc.status === "active" ? "Suspendre le compte" : "Réactiver le compte"}
                          aria-label={acc.status === "active" ? `Suspendre ${acc.fullName}` : `Réactiver ${acc.fullName}`}
                          className="rounded-lg border border-slate-200 hover:border-red-300 p-1.5 text-[#6B7280] hover:text-red-600 cursor-pointer"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Audit Log */}
          <section className="xl:col-span-5 card-fintech rounded-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-[#F58220]" />
                <h2 className="text-base font-extrabold text-[#111827]">Journal d&apos;audit</h2>
              </div>
              <span className="text-[11px] font-bold text-[#6B7280]">
                {auditLogs.length} entrée{auditLogs.length > 1 ? "s" : ""}
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#111827] flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          log.severity === "success"
                            ? "bg-emerald-500"
                            : log.severity === "warning"
                            ? "bg-[#F58220]"
                            : "bg-[#F58220]"
                        }`}
                      />
                      {log.action}
                    </span>
                    <span className="text-[10.5px] font-mono text-slate-400">{log.timestamp}</span>
                  </div>
                  <p className="text-[#6B7280] leading-relaxed">{log.details}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Rejection Reason Modal */}
      {rejectingTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-modal-title"
        >
          <div
            className="fixed inset-0 bg-[#111827]/70 backdrop-blur-xs"
            onClick={() => setRejectingTx(null)}
          />
          <form
            onSubmit={confirmReject}
            className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="bg-navy-sidebar text-white px-6 py-4 flex items-center justify-between">
              <h3 id="reject-modal-title" className="text-sm font-extrabold">
                Rejeter l&apos;opération ({rejectingTx.reference})
              </h3>
              <button
                type="button"
                onClick={() => setRejectingTx(null)}
                aria-label="Fermer"
                className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs text-[#6B7280]">
                Indiquez le motif du rejet pour{" "}
                <strong className="text-[#111827]">{rejectingTx.counterparty}</strong> (transmis au client et enregistré dans le journal d&apos;audit) :
              </p>

              <div className="flex flex-wrap gap-1.5">
                {REJECTION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRejectionReason(preset)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold border transition-colors cursor-pointer ${
                      rejectionReason === preset
                        ? "bg-[#111827] text-white border-[#111827]"
                        : "bg-slate-50 text-[#6B7280] border-slate-200 hover:border-[#F58220]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <textarea
                rows={2}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#111827]"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectingTx(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-[#111827] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-red-600 hover:bg-red-700 text-white px-5 py-2 text-xs font-extrabold cursor-pointer"
                >
                  Confirmer le rejet
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
