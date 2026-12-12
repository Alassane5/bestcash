import { NextResponse } from "next/server";
import { getDb, newId, type DbAccount, type DbTransaction } from "@/lib/db";
import { getSession, formatFrenchDateTime } from "@/lib/auth";
import { sendTransferDecisionEmail } from "@/lib/mailer";

export async function PATCH(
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
      status?: "approved" | "rejected";
      reason?: string;
    };

    if (body.status !== "approved" && body.status !== "rejected") {
      return NextResponse.json({ error: "Statut de décision invalide." }, { status: 400 });
    }

    const db = getDb();
    const target = db.prepare("SELECT * FROM transactions WHERE id = ?").get(id) as
      | DbTransaction
      | undefined;

    if (!target) {
      return NextResponse.json({ error: "Transaction introuvable." }, { status: 404 });
    }
    if (target.status !== "pending") {
      return NextResponse.json({ error: "Cette transaction a déjà été traitée." }, { status: 409 });
    }

    const nowLabel = formatFrenchDateTime();
    const nowIso = new Date().toISOString();
    const finalReason =
      body.status === "rejected"
        ? body.reason?.trim() || "Refusé par le service conformité"
        : null;

    db.exec("BEGIN");
    try {
      db.prepare("UPDATE transactions SET status = ?, rejectionReason = ? WHERE id = ?").run(
        body.status,
        finalReason,
        id
      );

      if (body.status === "approved") {
        const account = db
          .prepare("SELECT * FROM accounts WHERE id = ?")
          .get(target.accountId) as DbAccount | undefined;
        if (account) {
          db.prepare("UPDATE accounts SET balance = ? WHERE id = ?").run(
            Math.max(0, account.balance + target.amount),
            account.id
          );
        }

        db.prepare(`
          INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
          VALUES (?, ?, 'Transaction validée', ?, 'À l''instant', 0, 'success', ?)
        `).run(
          newId("notif"),
          target.accountId,
          `${target.counterparty} (${target.reference}) a été approuvée.`,
          nowIso
        );

        db.prepare(`
          INSERT INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
          VALUES (?, ?, 'Admin Principal', 'Validation transaction', ?, 'success', ?)
        `).run(newId("aud"), nowLabel, `${target.counterparty} (${target.reference}) approuvée.`, nowIso);
      } else {
        db.prepare(`
          INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
          VALUES (?, ?, 'Transaction rejetée', ?, 'À l''instant', 0, 'alert', ?)
        `).run(
          newId("notif"),
          target.accountId,
          `${target.counterparty} (${target.reference}) — Motif : ${finalReason}`,
          nowIso
        );

        db.prepare(`
          INSERT INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
          VALUES (?, ?, 'Admin Principal', 'Rejet transaction', ?, 'warning', ?)
        `).run(
          newId("aud"),
          nowLabel,
          `${target.counterparty} (${target.reference}) — Motif : ${finalReason}`,
          nowIso
        );
      }

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    // Fire decision email to client (non-blocking)
    const owner = db.prepare("SELECT * FROM accounts WHERE id = ?").get(target.accountId) as
      | DbAccount
      | undefined;
    if (owner) {
      sendTransferDecisionEmail({
        to: owner.email,
        fullName: owner.fullName,
        counterparty: target.counterparty,
        amount: target.amount,
        reference: target.reference,
        decision: body.status,
        reason: finalReason,
      }).catch((err) => console.error("Decision email error:", err));
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/transactions/[id] error:", error);
    return NextResponse.json({ error: "Erreur lors de la mise à jour." }, { status: 500 });
  }
}
