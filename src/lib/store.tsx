"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import type { Locale } from "./i18n";

export type TransactionType =
  | "outgoing_transfer"
  | "incoming_transfer"
  | "card_payment"
  | "admin_credit"
  | "admin_debit";
export type TransactionStatus = "pending" | "approved" | "rejected";
export type PeriodKey = "7d" | "30d" | "90d" | "1y";

export interface Transaction {
  id: string;
  accountId: string;
  type: TransactionType;
  label: string;
  counterparty: string;
  counterpartyIban?: string;
  category?: string;
  rejectionReason?: string;
  date: string;
  amount: number;
  status: TransactionStatus;
  reference: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  severity: "info" | "success" | "warning";
}

export interface Beneficiary {
  id: string;
  accountId?: string;
  name: string;
  iban: string;
  bank: string;
}

export interface BankAccount {
  id: string;
  role?: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  nationality: string;
  birthDate: string;
  accountNumber: string;
  iban: string;
  bic: string;
  cardLast4: string;
  cardExpiry: string;
  cardCvv: string;
  balance: number;
  currency: string;
  status: "active" | "suspended";
  cardFrozen?: boolean;
  contactless?: boolean;
  international?: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  tone: "gold" | "success" | "alert";
}

export interface RecipientAccount {
  id: string;
  fullName: string;
  accountNumber: string;
  iban: string;
}

export interface SupportMessageItem {
  id: string;
  accountId: string;
  subject: string;
  message: string;
  reply?: string;
  status: "open" | "replied";
  repliedAt?: string;
  createdAt: string;
}

export interface OtpCodeItem {
  id: string;
  accountId: string;
  fullName: string;
  accountNumber: string;
  code: string;
  beneficiary?: string;
  amount?: number;
  expiresAt: number;
  used: boolean;
  createdAt: string;
}

export interface SessionInfo {
  accountId: string;
  role: "CLIENT" | "ADMIN";
  username: string;
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  text: string;
}

interface BestCashContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  hideBalances: boolean;
  toggleHideBalances: () => void;
  isLoading: boolean;
  session: SessionInfo | null;
  accounts: BankAccount[];
  recipientAccounts: RecipientAccount[];
  activeAccount: BankAccount;
  setActiveAccountId: (id: string) => void;
  transactions: Transaction[];
  auditLogs: AuditLogEntry[];
  beneficiaries: Beneficiary[];
  supportMessages: SupportMessageItem[];
  otpCodes: OtpCodeItem[];
  notifications: AppNotification[];
  unreadNotifications: number;
  markAllNotificationsRead: () => Promise<void>;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, type?: ToastMessage["type"]) => void;
  refresh: () => Promise<void>;
  login: (
    identifier: string,
    password: string,
    portal?: "CLIENT" | "ADMIN"
  ) => Promise<{ ok: boolean; role?: string; error?: string }>;
  logout: () => Promise<void>;
  createAccount: (data: {
    fullName: string;
    username: string;
    email: string;
    password?: string;
    phone?: string;
    nationality?: string;
    birthDate?: string;
    currency?: string;
  }) => Promise<BankAccount | null>;
  adjustBalance: (accountId: string, amount: number, kind: "credit" | "debit", note?: string) => Promise<void>;
  updateTransactionStatus: (txId: string, status: "approved" | "rejected", reason?: string) => Promise<void>;
  createTransfer: (data: {
    beneficiary: string;
    iban: string;
    amount: number;
    reference: string;
    saveBeneficiary?: boolean;
    otpCode: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  toggleAccountStatus: (accountId: string) => Promise<void>;
  updateAccountSettings: (
    accountId: string,
    payload: {
      fullName?: string;
      email?: string;
      phone?: string;
      nationality?: string;
      currency?: string;
      cardFrozen?: boolean;
      contactless?: boolean;
      international?: boolean;
      currentPassword?: string;
      newPassword?: string;
      resetPassword?: string;
      oldPin?: string;
      newPin?: string;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  sendSupportMessage: (subject: string, message: string) => Promise<boolean>;
  replySupportMessage: (id: string, reply: string) => Promise<boolean>;
  getBalanceSeries: (accountId: string, period: PeriodKey) => { date: string; balance: number }[];
  announcement: string;
}

const FALLBACK_ACCOUNT: BankAccount = {
  id: "acc-1",
  fullName: "MIKELL JAMES ANDERSON",
  username: "mikell.anderson",
  email: "mikell.anderson@bestcash.com",
  phone: "+33 6 12 34 56 78",
  nationality: "France",
  birthDate: "1986-04-14",
  accountNumber: "4577 9300 3339 4829",
  iban: "FR76 3000 4008 9300 3339 4829 142",
  bic: "BSCHFRPPXXX",
  cardLast4: "4829",
  cardExpiry: "09/29",
  cardCvv: "742",
  balance: 209000.0,
  currency: "EUR",
  status: "active",
  cardFrozen: false,
  contactless: true,
  international: true,
  createdAt: "2023-02-10",
};

const BestCashContext = createContext<BestCashContextValue | null>(null);

export function BestCashProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("fr");
  const [hideBalances, setHideBalances] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [accounts, setAccounts] = useState<BankAccount[]>([FALLBACK_ACCOUNT]);
  const [recipientAccounts, setRecipientAccounts] = useState<RecipientAccount[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string>("acc-1");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [supportMessages, setSupportMessages] = useState<SupportMessageItem[]>([]);
  const [otpCodes, setOtpCodes] = useState<OtpCodeItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [announcement, setAnnouncement] = useState<string>("");

  const notify = useCallback((text: string, type: ToastMessage["type"] = "success") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setAnnouncement(text);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toggleHideBalances = useCallback(() => {
    setHideBalances((prev) => !prev);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setSession(data.session ?? null);
      if (Array.isArray(data.accounts) && data.accounts.length > 0) {
        setAccounts(data.accounts);
        setActiveAccountId((prev) => {
          if (data.session?.role === "CLIENT") {
            const exists = data.accounts.some((a: BankAccount) => a.id === data.session.accountId);
            if (exists) return data.session.accountId;
          }
          if (data.accounts.some((a: BankAccount) => a.id === prev)) return prev;
          return data.accounts[0].id;
        });
      }
      if (Array.isArray(data.recipientAccounts)) setRecipientAccounts(data.recipientAccounts);
      if (Array.isArray(data.transactions)) setTransactions(data.transactions);
      if (Array.isArray(data.beneficiaries)) setBeneficiaries(data.beneficiaries);
      if (Array.isArray(data.notifications)) setNotifications(data.notifications);
      if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      if (Array.isArray(data.supportMessages)) setSupportMessages(data.supportMessages);
      if (Array.isArray(data.otpCodes)) setOtpCodes(data.otpCodes);
    } catch (err) {
      console.error("Failed to bootstrap BestCash data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const activeAccount = accounts.find((a) => a.id === activeAccountId) ?? accounts[0] ?? FALLBACK_ACCOUNT;
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  const login = useCallback(
    async (identifier: string, password: string, portal?: "CLIENT" | "ADMIN") => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier, password, portal }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data.error || "Identifiants invalides.", "error");
          return { ok: false, error: data.error };
        }
        if (data.account?.role === "CLIENT") {
          setActiveAccountId(data.account.id);
        }
        await refresh();
        notify(`Connexion réussie. Bienvenue ${data.account.fullName}.`, "success");
        return { ok: true, role: data.account.role };
      } catch {
        notify("Impossible de joindre le serveur.", "error");
        return { ok: false, error: "Erreur réseau" };
      }
    },
    [notify, refresh]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
    notify("Vous êtes déconnecté.", "info");
  }, [notify]);

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await fetch("/api/notifications/read-all", { method: "POST" });
  }, []);

  const createAccount = useCallback(
    async (data: {
      fullName: string;
      username: string;
      email: string;
      password?: string;
      phone?: string;
      nationality?: string;
      birthDate?: string;
      currency?: string;
    }) => {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Erreur lors de la création du compte.", "error");
        return null;
      }
      await refresh();
      setActiveAccountId(json.account.id);
      notify(`Compte créé pour ${json.account.fullName} (${json.account.accountNumber})`, "success");
      return json.account as BankAccount;
    },
    [notify, refresh]
  );

  const adjustBalance = useCallback(
    async (accountId: string, amount: number, kind: "credit" | "debit", note?: string) => {
      const res = await fetch(`/api/accounts/${accountId}/balance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, kind, note }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Impossible de mettre à jour le solde.", "error");
        return;
      }
      await refresh();
      notify(
        kind === "credit"
          ? `Solde crédité de +${Math.abs(amount).toLocaleString("fr-FR")} €`
          : `Solde débité de -${Math.abs(amount).toLocaleString("fr-FR")} €`,
        "success"
      );
    },
    [notify, refresh]
  );

  const updateTransactionStatus = useCallback(
    async (txId: string, status: "approved" | "rejected", reason?: string) => {
      const res = await fetch(`/api/transactions/${txId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reason }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Erreur lors du traitement de la transaction.", "error");
        return;
      }
      await refresh();
      notify(
        status === "approved"
          ? "Transaction validée et appliquée au solde."
          : "Transaction rejetée.",
        status === "approved" ? "success" : "info"
      );
    },
    [notify, refresh]
  );

  const createTransfer = useCallback(
    async (data: {
      beneficiary: string;
      iban: string;
      amount: number;
      reference: string;
      saveBeneficiary?: boolean;
      otpCode: string;
    }) => {
      const res = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, accountId: activeAccount.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Erreur lors du virement.", "error");
        return { ok: false, error: json.error as string };
      }
      await refresh();
      notify(
        `Virement de ${data.amount.toLocaleString("fr-FR")} € vers ${data.beneficiary} soumis pour validation.`,
        "success"
      );
      return { ok: true };
    },
    [activeAccount.id, notify, refresh]
  );

  const toggleAccountStatus = useCallback(
    async (accountId: string) => {
      const target = accounts.find((a) => a.id === accountId);
      if (!target) return;
      const nextStatus = target.status === "active" ? "suspended" : "active";
      const res = await fetch(`/api/accounts/${accountId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        notify("Impossible de modifier le statut du compte.", "error");
        return;
      }
      await refresh();
      notify(
        nextStatus === "suspended"
          ? "Le compte a été temporairement désactivé."
          : "Le compte a été réactivé avec succès.",
        nextStatus === "suspended" ? "info" : "success"
      );
    },
    [accounts, notify, refresh]
  );

  const updateAccountSettings = useCallback(
    async (
      accountId: string,
      payload: {
        fullName?: string;
        email?: string;
        phone?: string;
        nationality?: string;
        cardFrozen?: boolean;
        contactless?: boolean;
        international?: boolean;
        currentPassword?: string;
        newPassword?: string;
        resetPassword?: string;
        oldPin?: string;
        newPin?: string;
      }
    ) => {
      const res = await fetch(`/api/accounts/${accountId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Erreur lors de la mise à jour.", "error");
        return { ok: false, error: json.error };
      }
      await refresh();
      return { ok: true };
    },
    [notify, refresh]
  );

  const sendSupportMessage = useCallback(
    async (subject: string, message: string) => {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: activeAccount.id, subject, message }),
      });
      if (!res.ok) {
        notify("Erreur lors de l'envoi du message.", "error");
        return false;
      }
      await refresh();
      notify("Votre message sécurisé a été transmis à votre conseiller BestCash.", "success");
      return true;
    },
    [activeAccount.id, notify, refresh]
  );

  const replySupportMessage = useCallback(
    async (id: string, reply: string) => {
      const res = await fetch(`/api/support/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply }),
      });
      if (!res.ok) {
        notify("Impossible d'envoyer la réponse.", "error");
        return false;
      }
      await refresh();
      notify("Réponse envoyée au client avec notification.", "success");
      return true;
    },
    [notify, refresh]
  );

  const getBalanceSeries = useCallback(
    (accountId: string, period: PeriodKey) => {
      const acc = accounts.find((a) => a.id === accountId) ?? activeAccount;
      const base = acc.balance;
      const map: Record<PeriodKey, { date: string; delta: number }[]> = {
        "7d": [
          { date: "14/05", delta: -6200 },
          { date: "15/05", delta: -4100 },
          { date: "16/05", delta: -4800 },
          { date: "17/05", delta: -2300 },
          { date: "18/05", delta: -1500 },
          { date: "19/05", delta: -700 },
          { date: "20/05", delta: 0 },
        ],
        "30d": [
          { date: "23/04", delta: -3400 },
          { date: "28/04", delta: -3900 },
          { date: "03/05", delta: -4700 },
          { date: "08/05", delta: -5800 },
          { date: "13/05", delta: -4200 },
          { date: "18/05", delta: -1900 },
          { date: "20/05", delta: 0 },
        ],
        "90d": [
          { date: "Fév", delta: -24000 },
          { date: "Mar", delta: -16500 },
          { date: "Avr", delta: -9200 },
          { date: "Mai", delta: 0 },
        ],
        "1y": [
          { date: "Jun", delta: -68000 },
          { date: "Aoû", delta: -54000 },
          { date: "Oct", delta: -41000 },
          { date: "Déc", delta: -28000 },
          { date: "Fév", delta: -17500 },
          { date: "Avr", delta: -6400 },
          { date: "Mai", delta: 0 },
        ],
      };
      return map[period].map((pt) => ({
        date: pt.date,
        balance: Math.max(0, Math.round(base + pt.delta)),
      }));
    },
    [accounts, activeAccount]
  );

  return (
    <BestCashContext.Provider
      value={{
        locale,
        setLocale,
        hideBalances,
        toggleHideBalances,
        isLoading,
        session,
        accounts,
        recipientAccounts,
        activeAccount,
        setActiveAccountId,
        transactions,
        auditLogs,
        beneficiaries,
        supportMessages,
        otpCodes,
        notifications,
        unreadNotifications,
        markAllNotificationsRead,
        toasts,
        dismissToast,
        notify,
        refresh,
        login,
        logout,
        createAccount,
        adjustBalance,
        updateTransactionStatus,
        createTransfer,
        toggleAccountStatus,
        updateAccountSettings,
        sendSupportMessage,
        replySupportMessage,
        getBalanceSeries,
        announcement,
      }}
    >
      {children}
      <div aria-live="polite" aria-atomic="true" className="visually-hidden">
        {announcement}
      </div>
      <div
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
        aria-label="Notifications"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg border backdrop-blur-md transition-all ${
              toast.type === "success"
                ? "bg-[#111827] text-white border-[#F58220]/50"
                : toast.type === "error"
                ? "bg-red-700 text-white border-red-400/50"
                : "bg-white text-[#111827] border-[#111827]/15"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  toast.type === "success"
                    ? "bg-[#F59E0B]"
                    : toast.type === "error"
                    ? "bg-red-200"
                    : "bg-[#F58220]"
                }`}
              />
              {toast.text}
            </span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Fermer la notification"
              className="opacity-70 hover:opacity-100 text-xs font-bold px-1"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </BestCashContext.Provider>
  );
}

export function useBestCash() {
  const ctx = useContext(BestCashContext);
  if (!ctx) throw new Error("useBestCash must be used within BestCashProvider");
  return ctx;
}
