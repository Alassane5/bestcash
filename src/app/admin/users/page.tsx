"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  UserPlus,
  Search,
  Power,
  Copy,
  ArrowRight,
  Mail,
  Phone,
  CheckCircle2,
  XCircle,
  Wallet,
  Pencil,
  X,
  KeyRound,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useBestCash, type BankAccount } from "@/lib/store";
import { formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/i18n";

export default function AdminUsersPage() {
  const router = useRouter();
  const {
    locale,
    hideBalances,
    accounts,
    activeAccount,
    setActiveAccountId,
    toggleAccountStatus,
    updateAccountSettings,
    transactions,
    notify,
  } = useBestCash();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [editing, setEditing] = useState<BankAccount | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    nationality: "",
    currency: "EUR",
    resetPassword: "",
  });

  const openEditModal = (acc: BankAccount) => {
    setEditing(acc);
    setEditForm({
      fullName: acc.fullName,
      email: acc.email,
      phone: acc.phone,
      nationality: acc.nationality,
      currency: acc.currency || "EUR",
      resetPassword: "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editForm.resetPassword && editForm.resetPassword.length < 8) {
      notify("Le nouveau mot de passe doit contenir au moins 8 caractères.", "error");
      return;
    }
    const res = await updateAccountSettings(editing.id, {
      fullName: editForm.fullName,
      email: editForm.email,
      phone: editForm.phone,
      nationality: editForm.nationality,
      currency: editForm.currency,
      ...(editForm.resetPassword ? { resetPassword: editForm.resetPassword } : {}),
    });
    if (res.ok) {
      notify(
        editForm.resetPassword
          ? `Fiche et mot de passe de ${editForm.fullName} mis à jour.`
          : `Fiche de ${editForm.fullName} mise à jour.`,
        "success"
      );
      setEditing(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (statusFilter !== "all" && acc.status !== statusFilter) return false;
      if (!q) return true;
      return `${acc.fullName} ${acc.username} ${acc.email} ${acc.phone} ${acc.accountNumber} ${acc.iban} ${acc.nationality}`
        .toLowerCase()
        .includes(q);
    });
  }, [accounts, query, statusFilter]);

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
  const activeCount = accounts.filter((a) => a.status === "active").length;
  const suspendedCount = accounts.length - activeCount;

  const maskMoney = (v: number, currency = "EUR") =>
    hideBalances ? "••• •••,••" : formatCurrency(v, locale, currency);

  const copyIban = async (iban: string, name: string) => {
    try {
      await navigator.clipboard.writeText(iban);
    } catch {
      // ignore
    }
    notify(`IBAN de ${name} copié.`, "success");
  };

  return (
    <AppShell mode="admin">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Liste des utilisateurs
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              Consultez, recherchez et administrez l&apos;ensemble des comptes clients BestCash.
            </p>
          </div>
          <Link
            href="/admin/create-account"
            className="bg-orange-cta text-white text-xs sm:text-sm font-extrabold px-5 py-2.5 rounded-xl shadow-md shadow-[#1D4ED8]/25 inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <UserPlus className="w-4 h-4" />
            Créer un utilisateur
          </Link>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card-fintech rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                Total utilisateurs
              </p>
              <p className="mt-1 text-2xl font-extrabold font-mono text-[#0F172A]">
                {accounts.length}
              </p>
              <p className="text-xs text-emerald-700 font-semibold mt-0.5">
                {activeCount} actif{activeCount > 1 ? "s" : ""} · {suspendedCount} suspendu{suspendedCount > 1 ? "s" : ""}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#0F172A] text-[#93C5FD] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="card-fintech rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                Encours cumulé
              </p>
              <p className="mt-1 text-2xl font-extrabold font-mono text-[#0F172A]">
                {maskMoney(totalBalance)}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">Tous comptes confondus</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#B58628] flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>

          <div className="card-fintech rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                Compte sélectionné
              </p>
              <p className="mt-1 text-sm font-extrabold text-[#0F172A] truncate max-w-[200px]">
                {activeAccount.fullName}
              </p>
              <p className="text-xs font-mono text-[#475569] mt-0.5">
                {activeAccount.accountNumber}
              </p>
            </div>
            <Link
              href="/admin"
              className="rounded-xl bg-[#F8FAFC] hover:bg-slate-200 px-3 py-2 text-xs font-bold text-[#0F172A] inline-flex items-center gap-1"
            >
              Pilotage
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Search & Status Filter Bar */}
        <section className="card-fintech rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher par nom, identifiant, email, IBAN..."
                aria-label="Rechercher un utilisateur"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white pl-10 pr-4 py-2 text-sm text-[#0F172A]"
              />
            </div>

            <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1 text-xs font-bold self-start">
              {[
                { id: "all", label: `Tous (${accounts.length})` },
                { id: "active", label: `Actifs (${activeCount})` },
                { id: "suspended", label: `Suspendus (${suspendedCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? "bg-[#0F172A] text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200/80 text-[11px] font-extrabold uppercase tracking-wider text-[#475569]">
                  <th className="py-3.5 px-6">Utilisateur</th>
                  <th className="py-3.5 px-4">Coordonnées</th>
                  <th className="py-3.5 px-4">Compte &amp; IBAN</th>
                  <th className="py-3.5 px-4 text-right">Solde</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((acc) => {
                  const txCount = transactions.filter((t) => t.accountId === acc.id).length;
                  const isCurrent = acc.id === activeAccount.id;
                  return (
                    <tr
                      key={acc.id}
                      className={`transition-colors ${
                        isCurrent ? "bg-[#FFF9F2]" : "hover:bg-slate-50/80"
                      }`}
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#0F172A] text-[#93C5FD] font-extrabold text-sm flex items-center justify-center shrink-0">
                            {acc.fullName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-extrabold text-[#0F172A] flex items-center gap-2">
                              {acc.fullName}
                              {isCurrent && (
                                <span className="rounded-full bg-[#1D4ED8]/15 text-[#1D4ED8] px-2 py-0.5 text-[10px] font-extrabold">
                                  Actif
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#475569] font-mono">
                              @{acc.username} · Créé le {acc.createdAt}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs text-[#475569] space-y-1">
                        <p className="flex items-center gap-1.5 text-[#0F172A] font-medium">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {acc.email}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {acc.phone} · {acc.nationality}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-mono text-xs font-bold text-[#0F172A]">
                          {acc.accountNumber}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyIban(acc.iban, acc.fullName)}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-mono text-[#475569] hover:text-[#1D4ED8] cursor-pointer"
                          title="Copier l'IBAN"
                        >
                          {acc.iban.slice(0, 19)}…
                          <Copy className="w-3 h-3" />
                        </button>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <p className="font-mono font-extrabold text-[#0F172A]">
                          {maskMoney(acc.balance, acc.currency || "EUR")}
                        </p>
                        <p className="text-[11px] text-[#475569]">
                          {txCount} opération{txCount > 1 ? "s" : ""}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            acc.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-red-50 text-red-700 border border-red-200"
                          }`}
                        >
                          {acc.status === "active" ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          {acc.status === "active" ? "Actif" : "Suspendu"}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveAccountId(acc.id);
                              router.push("/admin");
                            }}
                            className="rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            Gérer
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            title="Éditer / Réinitialiser mot de passe"
                            aria-label={`Éditer ${acc.fullName}`}
                            className="rounded-lg border border-slate-200 hover:border-[#2563EB] p-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleAccountStatus(acc.id)}
                            title={acc.status === "active" ? "Suspendre" : "Réactiver"}
                            className={`rounded-lg border p-1.5 transition-colors cursor-pointer ${
                              acc.status === "active"
                                ? "border-slate-200 text-[#475569] hover:border-red-300 hover:text-red-600"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden divide-y divide-slate-100">
            {filtered.map((acc) => (
              <div key={acc.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#0F172A] truncate">{acc.fullName}</p>
                    <p className="text-xs font-mono text-[#475569]">
                      @{acc.username} · {acc.accountNumber}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0 ${
                      acc.status === "active"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {acc.status === "active" ? "Actif" : "Suspendu"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#475569]">
                  <span>{acc.email}</span>
                  <span className="font-mono text-sm font-extrabold text-[#0F172A]">
                    {maskMoney(acc.balance, acc.currency || "EUR")}
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveAccountId(acc.id);
                      router.push("/admin");
                    }}
                    className="flex-1 rounded-xl bg-[#0F172A] text-white py-2 text-xs font-bold cursor-pointer"
                  >
                    Gérer ce compte
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(acc)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0F172A] cursor-pointer"
                  >
                    Éditer
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAccountStatus(acc.id)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0F172A] cursor-pointer"
                  >
                    {acc.status === "active" ? "Suspendre" : "Réactiver"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-[#475569]">
              Aucun utilisateur ne correspond à votre recherche.
            </div>
          )}
        </section>
      </div>

      {/* Edit Client & Password Reset Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-client-title"
        >
          <div
            className="fixed inset-0 bg-[#0F172A]/70 backdrop-blur-xs"
            onClick={() => setEditing(null)}
          />
          <form
            onSubmit={handleSaveEdit}
            className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl border border-[#E2E8F0] overflow-hidden"
          >
            <div className="bg-navy-sidebar text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#93C5FD]">
                  Fiche client · @{editing.username}
                </p>
                <h2 id="edit-client-title" className="text-sm font-extrabold mt-0.5">
                  Éditer &amp; réinitialiser l&apos;accès
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Fermer"
                className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">Nom complet</label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">Adresse e-mail</label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">Téléphone</label>
                  <input
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">Nationalité</label>
                  <input
                    type="text"
                    value={editForm.nationality}
                    onChange={(e) => setEditForm({ ...editForm, nationality: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">Devise du compte</label>
                <select
                  value={editForm.currency}
                  onChange={(e) => setEditForm({ ...editForm, currency: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0F172A] cursor-pointer"
                >
                  {SUPPORTED_CURRENCIES.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] mb-1">
                  <KeyRound className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Nouveau mot de passe (optionnel, min. 8 car.)
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={editForm.resetPassword}
                  onChange={(e) => setEditForm({ ...editForm, resetPassword: e.target.value })}
                  placeholder="Laisser vide pour conserver l'actuel"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-[#0F172A] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="bg-orange-cta text-white font-extrabold text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
