"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  Search,
  Download,
  Clock,
  CheckCircle2,
  XCircle,
  Send,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { TransactionDetailDrawer } from "@/components/TransactionDetailDrawer";
import { useBestCash, type Transaction } from "@/lib/store";
import { formatCurrency, t } from "@/lib/i18n";

export default function ClientTransfersHistoryPage() {
  const { locale, hideBalances, activeAccount, transactions, notify } = useBestCash();

  const [query, setQuery] = useState("");
  const [directionFilter, setDirectionFilter] = useState<"all" | "out" | "in" | "other">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const clientTxs = useMemo(
    () => transactions.filter((tx) => tx.accountId === activeAccount.id),
    [transactions, activeAccount.id]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clientTxs.filter((tx) => {
      if (statusFilter !== "all" && tx.status !== statusFilter) return false;
      if (directionFilter === "out" && tx.type !== "outgoing_transfer") return false;
      if (directionFilter === "in" && tx.type !== "incoming_transfer") return false;
      if (
        directionFilter === "other" &&
        (tx.type === "outgoing_transfer" || tx.type === "incoming_transfer")
      ) {
        return false;
      }
      if (!q) return true;
      return `${tx.counterparty} ${tx.label} ${tx.reference} ${tx.counterpartyIban ?? ""} ${tx.category ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [clientTxs, query, directionFilter, statusFilter]);

  const totalOut = clientTxs
    .filter((tx) => tx.amount < 0 && tx.status !== "rejected")
    .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

  const totalIn = clientTxs
    .filter((tx) => tx.amount > 0 && tx.status !== "rejected")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const pendingList = clientTxs.filter((tx) => tx.status === "pending");
  const approvedCount = clientTxs.filter((tx) => tx.status === "approved").length;

  const maskMoney = (v: number, signed = false) => {
    if (hideBalances) return "••• •••,•• €";
    return `${signed && v > 0 ? "+" : ""}${formatCurrency(v, locale)}`;
  };

  const exportCsv = () => {
    const header = ["Date", "Référence", "Type", "Contrepartie", "IBAN", "Montant (EUR)", "Statut"];
    const rows = filtered.map((tx) =>
      [
        tx.date,
        tx.reference,
        tx.label,
        tx.counterparty,
        tx.counterpartyIban ?? "",
        tx.amount.toFixed(2),
        tx.status,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bestcash-virements-${activeAccount.cardLast4}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Relevé CSV téléchargé (${filtered.length} opérations).`, "success");
  };

  const hasFilters =
    query.trim() !== "" || directionFilter !== "all" || statusFilter !== "all";

  return (
    <AppShell mode="client">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#141619] tracking-tight">
              Historique des virements
            </h1>
            <p className="text-sm text-[#575C63] mt-1">
              Suivez l&apos;état de vos virements envoyés, reçus et opérations sur le compte{" "}
              <span className="font-mono font-semibold text-[#141619]">
                {activeAccount.accountNumber}
              </span>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-xl border border-slate-200 bg-white hover:border-[#B8923A] text-[#141619] text-xs font-bold px-3.5 py-2.5 shadow-2xs inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#B8923A]" />
              Exporter CSV
            </button>
            <Link
              href="/transfer"
              className="bg-orange-cta text-white text-xs sm:text-sm font-extrabold px-4 py-2.5 rounded-xl shadow-md shadow-[#B4340F]/25 inline-flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Nouveau virement
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-fintech rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#575C63]">
              Total reçus
            </p>
            <p className="mt-1 text-xl font-extrabold font-mono text-emerald-700">
              {hideBalances ? "••• •••,•• €" : `+${formatCurrency(totalIn, locale)}`}
            </p>
          </div>
          <div className="card-fintech rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#575C63]">
              Total envoyés
            </p>
            <p className="mt-1 text-xl font-extrabold font-mono text-[#141619]">
              {hideBalances ? "••• •••,•• €" : `-${formatCurrency(totalOut, locale)}`}
            </p>
          </div>
          <div className="card-fintech rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#575C63]">
              En attente
            </p>
            <p className="mt-1 text-xl font-extrabold font-mono text-[#B4340F]">
              {pendingList.length} opération{pendingList.length > 1 ? "s" : ""}
            </p>
          </div>
          <div className="card-fintech rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#575C63]">
              Validées
            </p>
            <p className="mt-1 text-xl font-extrabold font-mono text-emerald-700">
              {approvedCount}
            </p>
          </div>
        </div>

        {/* Filters + List */}
        <section className="card-fintech rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 space-y-3">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un bénéficiaire, IBAN, référence..."
                  aria-label="Rechercher dans mon historique de virements"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8F8F6] focus:bg-white pl-10 pr-4 py-2 text-sm text-[#141619]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-[#ECECE8] p-1 text-xs font-bold">
                  {[
                    { id: "all", label: "Tous" },
                    { id: "out", label: "Sortants" },
                    { id: "in", label: "Entrants" },
                    { id: "other", label: "Carte & Autres" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDirectionFilter(tab.id as typeof directionFilter)}
                      className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                        directionFilter === tab.id
                          ? "bg-[#141619] text-white"
                          : "text-[#575C63] hover:text-[#141619]"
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
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#141619] cursor-pointer"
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
                      setDirectionFilter("all");
                      setStatusFilter("all");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#B4340F] hover:text-[#932809] px-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#141619]">
                Aucune opération trouvée.
              </p>
              <p className="text-xs text-[#575C63]">
                Modifiez vos filtres ou initiez un nouveau virement.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((tx) => {
                const isPositive = tx.amount > 0;
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setSelectedTx(tx)}
                    className="w-full text-left px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8F8F6] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          tx.type === "card_payment"
                            ? "bg-indigo-50 text-indigo-700"
                            : isPositive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-orange-50 text-[#B4340F]"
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
                        <p className="text-sm font-extrabold text-[#141619] truncate group-hover:text-[#B4340F] transition-colors">
                          {tx.counterparty}
                        </p>
                        <p className="text-xs text-[#575C63] mt-0.5">
                          {tx.label} · {tx.date} ·{" "}
                          <span className="font-mono text-[11px]">{tx.reference}</span>
                        </p>
                        {tx.counterpartyIban && (
                          <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                            {tx.counterpartyIban}
                          </p>
                        )}
                        {tx.rejectionReason && (
                          <p className="text-[11px] font-semibold text-red-600 mt-1">
                            Motif du rejet : {tx.rejectionReason}
                          </p>
                        )}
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

                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#141619] hidden sm:block shrink-0" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <TransactionDetailDrawer transaction={selectedTx} onClose={() => setSelectedTx(null)} />
    </AppShell>
  );
}
