import { NextResponse } from "next/server";
import {
  getDb,
  type DbAccount,
  type DbTransaction,
  type DbBeneficiary,
  type DbNotification,
  type DbAuditLog,
  type DbSupportMessage,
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
      });
    }

    const db = getDb();
    const isAdmin = session.role === "ADMIN";

    const rawAccounts = (
      isAdmin
        ? db.prepare("SELECT * FROM accounts WHERE role = 'CLIENT' ORDER BY createdAt DESC").all()
        : db.prepare("SELECT * FROM accounts WHERE id = ?").all(session.accountId)
    ) as unknown as DbAccount[];

    const recipientAccounts = db
      .prepare(
        "SELECT id, fullName, accountNumber, iban FROM accounts WHERE role = 'CLIENT' AND status = 'active' AND id != ? ORDER BY fullName ASC"
      )
      .all(session.accountId) as unknown as {
      id: string;
      fullName: string;
      accountNumber: string;
      iban: string;
    }[];

    const rawTransactions = (
      isAdmin
        ? db.prepare("SELECT * FROM transactions ORDER BY createdAt DESC").all()
        : db
            .prepare("SELECT * FROM transactions WHERE accountId = ? ORDER BY createdAt DESC")
            .all(session.accountId)
    ) as unknown as DbTransaction[];

    const beneficiaries = (
      isAdmin
        ? db.prepare("SELECT * FROM beneficiaries ORDER BY createdAt DESC").all()
        : db
            .prepare("SELECT * FROM beneficiaries WHERE accountId = ? ORDER BY createdAt DESC")
            .all(session.accountId)
    ) as unknown as DbBeneficiary[];

    const rawNotifications = (
      isAdmin
        ? db.prepare("SELECT * FROM notifications ORDER BY createdAt DESC LIMIT 30").all()
        : db
            .prepare(
              "SELECT * FROM notifications WHERE accountId = ? ORDER BY createdAt DESC LIMIT 30"
            )
            .all(session.accountId)
    ) as unknown as DbNotification[];

    const auditLogs = (
      isAdmin
        ? db.prepare("SELECT * FROM audit_logs ORDER BY createdAt DESC LIMIT 50").all()
        : []
    ) as unknown as DbAuditLog[];

    const supportMessages = (
      isAdmin
        ? db.prepare("SELECT * FROM support_messages ORDER BY createdAt DESC LIMIT 50").all()
        : db
            .prepare(
              "SELECT * FROM support_messages WHERE accountId = ? ORDER BY createdAt DESC LIMIT 30"
            )
            .all(session.accountId)
    ) as unknown as DbSupportMessage[];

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
        balance: a.balance,
        status: a.status as "active" | "suspended",
        cardFrozen: Boolean(a.cardFrozen),
        contactless: Boolean(a.contactless),
        international: Boolean(a.international),
        createdAt: a.createdAt.slice(0, 10),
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
        amount: tx.amount,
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
    });
  } catch (error) {
    console.error("GET /api/bootstrap error:", error);
    return NextResponse.json(
      { error: "Erreur lors du chargement des données BestCash." },
      { status: 500 }
    );
  }
}
