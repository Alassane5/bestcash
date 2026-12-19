import { NextResponse } from "next/server";
import {
  getDb,
  type DbAccount,
  type DbTransaction,
  type DbBeneficiary,
  type DbNotification,
  type DbAuditLog,
  type DbSupportMessage,
  type DbOtpCode,
} from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({
        session: null,
        accounts: [],
        recipientAccounts: [],
        transactions: [],
        beneficiaries: [],
        notifications: [],
        auditLogs: [],
        supportMessages: [],
        otpCodes: [],
      });
    }

    const db = await getDb();
    const isAdmin = session.role === "ADMIN";

    const [
      accountsRes,
      recipientsRes,
      transactionsRes,
      beneficiariesRes,
      notificationsRes,
      auditLogsRes,
      supportMessagesRes,
      otpCodesRes,
    ] = await Promise.all([
      isAdmin
        ? db.execute("SELECT * FROM accounts WHERE role = 'CLIENT' ORDER BY createdAt DESC")
        : db.execute({ sql: "SELECT * FROM accounts WHERE id = ?", args: [session.accountId] }),
      db.execute({
        sql: "SELECT id, fullName, accountNumber, iban FROM accounts WHERE role = 'CLIENT' AND status = 'active' AND id != ? ORDER BY fullName ASC",
        args: [session.accountId],
      }),
      isAdmin
        ? db.execute("SELECT * FROM transactions ORDER BY createdAt DESC")
        : db.execute({
            sql: "SELECT * FROM transactions WHERE accountId = ? ORDER BY createdAt DESC",
            args: [session.accountId],
          }),
      isAdmin
        ? db.execute("SELECT * FROM beneficiaries ORDER BY createdAt DESC")
        : db.execute({
            sql: "SELECT * FROM beneficiaries WHERE accountId = ? ORDER BY createdAt DESC",
            args: [session.accountId],
          }),
      isAdmin
        ? db.execute("SELECT * FROM notifications ORDER BY createdAt DESC LIMIT 30")
        : db.execute({
            sql: "SELECT * FROM notifications WHERE accountId = ? ORDER BY createdAt DESC LIMIT 30",
            args: [session.accountId],
          }),
      isAdmin
        ? db.execute("SELECT * FROM audit_logs ORDER BY createdAt DESC LIMIT 50")
        : Promise.resolve({ rows: [] }),
      isAdmin
        ? db.execute("SELECT * FROM support_messages ORDER BY createdAt DESC LIMIT 50")
        : db.execute({
            sql: "SELECT * FROM support_messages WHERE accountId = ? ORDER BY createdAt DESC LIMIT 30",
            args: [session.accountId],
          }),
      isAdmin
        ? db.execute(`
            SELECT o.id, o.accountId, a.fullName, a.accountNumber, o.code, o.beneficiary, o.amount, o.expiresAt, o.used, o.createdAt
            FROM otp_codes o
            LEFT JOIN accounts a ON a.id = o.accountId
            ORDER BY o.createdAt DESC
            LIMIT 20
          `)
        : Promise.resolve({ rows: [] }),
    ]);

    const rawAccounts = accountsRes.rows as unknown as DbAccount[];
    const recipientAccounts = recipientsRes.rows as unknown as {
      id: string;
      fullName: string;
      accountNumber: string;
      iban: string;
    }[];
    const rawTransactions = transactionsRes.rows as unknown as DbTransaction[];
    const beneficiaries = beneficiariesRes.rows as unknown as DbBeneficiary[];
    const rawNotifications = notificationsRes.rows as unknown as DbNotification[];
    const auditLogs = auditLogsRes.rows as unknown as DbAuditLog[];
    const supportMessages = supportMessagesRes.rows as unknown as DbSupportMessage[];
    const otpCodes = otpCodesRes.rows as unknown as DbOtpCode[];

    return NextResponse.json({
      session,
      accounts: rawAccounts.map((a) => ({
        id: a.id,
        role: a.role,
        fullName: a.fullName,
        username: a.username,
        email: a.email,
        phone: a.phone,
        nationality: a.nationality,
        birthDate: a.birthDate,
        accountNumber: a.accountNumber,
        iban: a.iban,
        bic: a.bic,
        cardLast4: a.cardLast4,
        cardExpiry: a.cardExpiry,
        cardCvv: a.cardCvv,
        balance: Number(a.balance),
        currency: a.currency || "EUR",
        status: a.status as "active" | "suspended",
        cardFrozen: Boolean(a.cardFrozen),
        contactless: Boolean(a.contactless),
        international: Boolean(a.international),
        createdAt: String(a.createdAt).slice(0, 10),
      })),
      recipientAccounts,
      transactions: rawTransactions.map((tx) => ({
        id: tx.id,
        accountId: tx.accountId,
        type: tx.type,
        label: tx.label,
        counterparty: tx.counterparty,
        counterpartyIban: tx.counterpartyIban ?? undefined,
        category: tx.category ?? undefined,
        rejectionReason: tx.rejectionReason ?? undefined,
        date: tx.dateLabel,
        amount: Number(tx.amount),
        status: tx.status,
        reference: tx.reference,
      })),
      beneficiaries: beneficiaries.map((b) => ({
        id: b.id,
        accountId: b.accountId,
        name: b.name,
        iban: b.iban,
        bank: b.bank,
      })),
      notifications: rawNotifications.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        time: n.timeLabel,
        read: Boolean(n.read),
        tone: n.tone,
      })),
      auditLogs: auditLogs.map((l) => ({
        id: l.id,
        timestamp: l.timestamp,
        actor: l.actor,
        action: l.action,
        details: l.details,
        severity: l.severity,
      })),
      supportMessages: supportMessages.map((m) => ({
        id: m.id,
        accountId: m.accountId,
        subject: m.subject,
        message: m.message,
        reply: m.reply ?? undefined,
        status: m.status as "open" | "replied",
        repliedAt: m.repliedAt ?? undefined,
        createdAt: m.createdAt,
      })),
      otpCodes: otpCodes.map((o) => ({
        id: o.id,
        accountId: o.accountId,
        fullName: o.fullName ?? "Client",
        accountNumber: o.accountNumber ?? "",
        code: o.code,
        beneficiary: o.beneficiary ?? undefined,
        amount: o.amount != null ? Number(o.amount) : undefined,
        expiresAt: Number(o.expiresAt),
        used: Boolean(o.used),
        createdAt: o.createdAt,
      })),
    });
  } catch (error) {
    console.error("GET /api/bootstrap error:", error);
    return NextResponse.json(
      { error: "Erreur lors du chargement des données BestCash." },
      { status: 500 }
    );
  }
}
