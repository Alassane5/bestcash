import { NextResponse } from "next/server";
import { getDb, newId, type DbAccount } from "@/lib/db";
import { getSession, formatFrenchDateTime } from "@/lib/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès réservé à l'administrateur." }, { status: 403 });
    }
    const { id } = await context.params;
    const body = (await req.json()) as {
      amount?: number;
      kind?: "credit" | "debit";
      note?: string;
    };

    const amount = Number(body.amount);
    const kind = body.kind;
    if (!amount || amount <= 0 || (kind !== "credit" && kind !== "debit")) {
      return NextResponse.json({ error: "Montant ou type d'opération invalide." }, { status: 400 });
    }

    const db = await getDb();
    const accountRes = await db.execute({
      sql: "SELECT * FROM accounts WHERE id = ?",
      args: [id],
    });
    const account = accountRes.rows[0] as unknown as DbAccount | undefined;

    if (!account) {
      return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
    }

    const signed = kind === "credit" ? Math.abs(amount) : -Math.abs(amount);
    const nextBalance = Math.max(0, Number(account.balance) + signed);
    const nowLabel = formatFrenchDateTime();
    const nowIso = new Date().toISOString();
    const counterparty = body.note?.trim() || "BESTCASH BACK-OFFICE";
    const txId = newId("tx");

    await db.batch(
      [
        {
          sql: "UPDATE accounts SET balance = ? WHERE id = ?",
          args: [nextBalance, id],
        },
        {
          sql: `
            INSERT INTO transactions (
              id, accountId, type, label, counterparty, counterpartyIban, category, rejectionReason,
              dateLabel, amount, status, reference, createdAt
            ) VALUES (?, ?, ?, ?, ?, NULL, 'Opération back-office', NULL, ?, ?, 'approved', ?, ?)
          `,
          args: [
            txId,
            id,
            kind === "credit" ? "admin_credit" : "admin_debit",
            kind === "credit" ? "Crédit administrateur" : "Débit administrateur",
            counterparty,
            nowLabel,
            signed,
            `ADM-${Math.floor(1000 + Math.random() * 9000)}`,
            nowIso,
          ],
        },
        {
          sql: `
            INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
            VALUES (?, ?, ?, ?, 'À l''instant', 0, ?, ?)
          `,
          args: [
            newId("notif"),
            id,
            kind === "credit" ? "Crédit reçu sur votre compte" : "Débit effectué",
            `${kind === "credit" ? "+" : "-"}${Math.abs(amount).toLocaleString("fr-FR")} € · ${counterparty}`,
            kind === "credit" ? "success" : "alert",
            nowIso,
          ],
        },
        {
          sql: `
            INSERT INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
            VALUES (?, ?, 'Admin Principal', ?, ?, ?, ?)
          `,
          args: [
            newId("aud"),
            nowLabel,
            kind === "credit" ? "Crédit manuel" : "Débit manuel",
            `${kind === "credit" ? "+" : "-"}${Math.abs(amount).toLocaleString("fr-FR")} € sur ${account.fullName} (${counterparty})`,
            kind === "credit" ? "success" : "warning",
            nowIso,
          ],
        },
      ],
      "write"
    );

    return NextResponse.json({ ok: true, balance: nextBalance, transactionId: txId });
  } catch (error) {
    console.error("POST /api/accounts/[id]/balance error:", error);
    return NextResponse.json({ error: "Erreur lors de l'ajustement du solde." }, { status: 500 });
  }
}
