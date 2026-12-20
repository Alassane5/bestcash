"use client";

import React, { useState, useMemo } from "react";
import {
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  Search,
  Download,
  Check,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { TransactionDetailDrawer } from "@/components/TransactionDetailDrawer";
import { useBestCash, type Transaction } from "@/lib/store";
import { formatCurrency, t } from "@/lib/i18n";

export default function AdminTransfersHistoryPage() {
  const {
    locale,
    hideBalances,
    accounts,
    transactions,
    updateTransactionStatus,
    notify,
  } = useBestCash();

  const [query, setQuery] = useState("");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [directionFilter, setDirectionFilter] = useState<"all" | "in" | "out" | "card">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const accountById = useMemo(() => {
    const map = new Map<string, (typeof accounts)[number]>();
    accounts.forEach((a) => map.set(a.id, a));
    return map;
  }, [accounts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (accountFilter !== "all" && tx.accountId !== accountFilter) return false;
      if (statusFilter !== "all" && tx.status !== statusFilter) return false;
      if (directionFilter === "in" && tx.amount <= 0) return false;
      if (directionFilter === "out" && (tx.amount >= 0 || tx.type === "card_payment")) return false;
      if (directionFilter === "card" && tx.type !== "card_payment") return false;
      if (!q) return true;
      const owner = accountById.get(tx.accountId);
      return `${tx.counterparty} ${tx.label} ${tx.reference} ${tx.counterpartyIban ?? ""} ${owner?.fullName ?? ""} ${owner?.accountNumber ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [transactions, accountFilter, statusFilter, directionFilter, query, accountById]);

  const pendingCount = transactions.filter((tx) => tx.status === "pending").length;
  const approvedCount = transactions.filter((tx) => tx.status === "approved").length;
  const rejectedCount = transactions.filter((tx) => tx.status === "rejected").length;
  const totalVolume = filtered.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

  const maskMoney = (v: number, signed = false, currency = "EUR") => {
    if (hideBalances) return "••• •••,••";
    return `${signed && v > 0 ? "+" : ""}${formatCurrency(v, locale, currency)}`;
  };

  const exportCsv = () => {
    const header = ["Date", "Référence", "Titulaire", "Compte", "Type", "Contrepartie", "Montant (EUR)", "Statut"];
    const rows = filtered.map((tx) => {
      const owner = accountById.get(tx.accountId);
      return [
        tx.date,
        tx.reference,
        owner?.fullName ?? "",
        owner?.accountNumber ?? "",
        tx.label,
        tx.counterparty,
        tx.amount.toFixed(2),
        tx.status,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",");
    });
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bestcash-historique-virements-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Export CSV généré (${filtered.length} opérations).`, "success");
  };

  const hasFilters =
    query.trim() !== "" ||
    accountFilter !== "all" ||
    directionFilter !== "all" ||
    statusFilter !== "all";

  return (
    <AppShell mode="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#111827] tracking-tight">
              Historique des virements
            </h1>
            <p className="text-sm text-[#6B7280] mt-1">
              Suivi global de tous les virements et opérations de l&apos;ensemble des comptes BestCash.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="bg-[#111827] hover:bg-[#1F2937] text-white text-xs sm:text-sm font-extrabold px-4 py-2.5 rounded-xl shadow-sm inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#F59E0B]" />
            Exporter CSV ({filtered.length})
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-fintech rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
              Volume filtré
            </p>
            <p className="mt-1 text-xl font-extrabold font-mono text-[#111827]">
              {maskMoney(totalVolume)}
            </p>
          </div>
          <div className="card-fintech rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
              En attente
            </p>
            <p className="mt-1 text-xl font-extrabold font-mono text-[#F58220]">
              {pendingCount}
            </p>
          </div>
          <div className="card-fintech rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
              Validés
            </p>
            <p className="mt-1 text-xl font-extrabold font-mono text-emerald-700">
              {approvedCount}
            </p>
          </div>
          <div className="card-fintech rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
              Rejetés
            </p>
            <p className="mt-1 text-xl font-extrabold font-mono text-red-600">
              {rejectedCount}
            </p>
          </div>
        </div>

        {/* Filters + Table */}
        <section className="card-fintech rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 space-y-3">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un client, bénéficiaire, IBAN, référence..."
                  aria-label="Rechercher dans l'historique des virements"
                  className="w-full rounded-xl border border-slate-200 bg-[#F9FAFB] focus:bg-white pl-10 pr-4 py-2 text-sm text-[#111827]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filtrer par titulaire"
                  value={accountFilter}
                  onChange={(e) => setAccountFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#111827] cursor-pointer"
                >
                  <option value="all">Tous les clients ({accounts.length})</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.fullName}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filtrer par sens"
                  value={directionFilter}
                  onChange={(e) => setDirectionFilter(e.target.value as typeof directionFilter)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#111827] cursor-pointer"
                >
                  <option value="all">Tous les types</option>
                  <option value="out">Virements sortants</option>
                  <option value="in">Virements entrants</option>
                  <option value="card">Paiements carte</option>
                </select>

                <select
                  aria-label="Filtrer par statut"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#111827] cursor-pointer"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="pending">En attente</option>
                  <option value="approved">Validée</option>
                  <option value="rejected">Rejetée</option>
                </select>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setAccountFilter("all");
                      setDirectionFilter("all");
                      setStatusFilter("all");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#F58220] hover:text-[#E06D0B] px-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F9FAFB] border-b border-slate-200/80 text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
                  <th className="py-3.5 px-6">Opération &amp; Contrepartie</th>
                  <th className="py-3.5 px-4">Titulaire</th>
                  <th className="py-3.5 px-4">Date &amp; Réf.</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 px-4 text-right">Montant</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((tx) => {
                  const isPositive = tx.amount > 0;
                  const owner = accountById.get(tx.accountId);
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-[#F9FAFB] transition-colors"
                    >
                      <td className="py-4 px-6">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(tx)}
                          className="flex items-center gap-3 text-left cursor-pointer group"
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              tx.type === "card_payment"
                                ? "bg-indigo-50 text-indigo-700"
                                : isPositive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-orange-50 text-[#F58220]"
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
                          <div>
                            <p className="font-extrabold text-[#111827] group-hover:text-[#F58220] transition-colors">
                              {tx.counterparty}
                            </p>
                            <p className="text-xs text-[#6B7280]">{tx.label}</p>
                          </div>
                        </button>
                      </td>

                      <td className="py-4 px-4">
                        <p className="text-xs font-extrabold text-[#111827]">
                          {owner?.fullName ?? "—"}
                        </p>
                        <p className="text-[11px] font-mono text-[#6B7280]">
                          {owner?.accountNumber ?? ""}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <p className="text-xs font-semibold text-[#111827]">{tx.date}</p>
                        <p className="text-[11px] font-mono text-[#6B7280]">{tx.reference}</p>
                      </td>

                      <td className="py-4 px-4">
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
                      </td>

                      <td className="py-4 px-4 text-right">
                        <span
                          className={`font-mono font-extrabold ${
                            isPositive ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {maskMoney(tx.amount, true, owner?.currency || "EUR")}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-right">
                        {tx.status === "pending" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateTransactionStatus(tx.id, "approved")}
                              className="inline-flex items-center gap-1 rounded-lg bg-orange-cta text-white px-2.5 py-1.5 text-xs font-extrabold cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Valider
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateTransactionStatus(
                                  tx.id,
                                  "rejected",
                                  "Rejeté depuis l'historique admin"
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-[#111827] px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              Rejeter
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedTx(tx)}
                            className="text-xs font-bold text-[#6B7280] hover:text-[#111827] underline cursor-pointer"
                          >
                            Détail
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden divide-y divide-slate-100">
            {filtered.map((tx) => {
              const isPositive = tx.amount > 0;
              const owner = accountById.get(tx.accountId);
              return (
                <div key={tx.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTx(tx)}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <p className="text-sm font-extrabold text-[#111827] truncate">
                        {tx.counterparty}
                      </p>
                      <p className="text-xs text-[#6B7280]">
                        {owner?.fullName} · {tx.date}
                      </p>
                    </button>
                    <span
                      className={`font-mono text-sm font-extrabold shrink-0 ${
                        isPositive ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {maskMoney(tx.amount, true, owner?.currency || "EUR")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-slate-500">{tx.reference}</span>
                    {tx.status === "pending" ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateTransactionStatus(tx.id, "approved")}
                          className="rounded-lg bg-orange-cta text-white px-2.5 py-1 text-xs font-bold cursor-pointer"
                        >
                          Valider
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateTransactionStatus(tx.id, "rejected", "Rejeté depuis l'historique")
                          }
                          className="rounded-lg bg-slate-200 text-[#111827] px-2.5 py-1 text-xs font-bold cursor-pointer"
                        >
                          Rejeter
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] font-bold text-[#6B7280]">
                        {tx.status === "approved" ? "Validée" : "Rejetée"}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-[#6B7280]">
              Aucun virement ne correspond à ces critères.
            </div>
          )}
        </section>
      </div>

      <TransactionDetailDrawer transaction={selectedTx} onClose={() => setSelectedTx(null)} />
    </AppShell>
  );
}
