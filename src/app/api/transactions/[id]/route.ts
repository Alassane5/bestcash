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

    const db = await getDb();
    const targetRes = await db.execute({
      sql: "SELECT * FROM transactions WHERE id = ?",
      args: [id],
    });
    const target = targetRes.rows[0] as unknown as DbTransaction | undefined;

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

    const tx = await db.transaction("write");
    try {
      await tx.execute({
        sql: "UPDATE transactions SET status = ?, rejectionReason = ? WHERE id = ?",
        args: [body.status, finalReason, id],
      });

      if (body.status === "approved") {
        const accRes = await tx.execute({
          sql: "SELECT * FROM accounts WHERE id = ?",
          args: [target.accountId],
        });
        const account = accRes.rows[0] as unknown as DbAccount | undefined;
        if (account) {
          await tx.execute({
            sql: "UPDATE accounts SET balance = ? WHERE id = ?",
            args: [Math.max(0, Number(account.balance) + Number(target.amount)), account.id],
          });
        }

        await tx.execute({
          sql: `
            INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
            VALUES (?, ?, 'Transaction validée', ?, 'À l''instant', 0, 'success', ?)
          `,
          args: [
            newId("notif"),
            target.accountId,
            `${target.counterparty} (${target.reference}) a été approuvée.`,
            nowIso,
          ],
        });

        await tx.execute({
          sql: `
            INSERT INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
            VALUES (?, ?, 'Admin Principal', 'Validation transaction', ?, 'success', ?)
          `,
          args: [
            newId("aud"),
            nowLabel,
            `${target.counterparty} (${target.reference}) approuvée.`,
            nowIso,
          ],
        });
      } else {
        await tx.execute({
          sql: `
            INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
            VALUES (?, ?, 'Transaction rejetée', ?, 'À l''instant', 0, 'alert', ?)
          `,
          args: [
            newId("notif"),
            target.accountId,
            `${target.counterparty} (${target.reference}) — Motif : ${finalReason}`,
            nowIso,
          ],
        });

        await tx.execute({
          sql: `
            INSERT INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
            VALUES (?, ?, 'Admin Principal', 'Rejet transaction', ?, 'warning', ?)
          `,
          args: [
            newId("aud"),
            nowLabel,
            `${target.counterparty} (${target.reference}) — Motif : ${finalReason}`,
            nowIso,
          ],
        });
      }

      await tx.commit();
    } finally {
      tx.close();
    }

    // Fire decision email to client (non-blocking)
    const ownerRes = await db.execute({
      sql: "SELECT * FROM accounts WHERE id = ?",
      args: [target.accountId],
    });
    const owner = ownerRes.rows[0] as unknown as DbAccount | undefined;
    if (owner) {
      sendTransferDecisionEmail({
        to: owner.email,
        fullName: owner.fullName,
        counterparty: target.counterparty,
        amount: Number(target.amount),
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
