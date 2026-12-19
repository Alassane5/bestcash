import { NextResponse } from "next/server";
import { getDb, newId, type DbAccount } from "@/lib/db";
import { getSession, formatFrenchDateTime } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Session requise." }, { status: 401 });
    }

    const body = (await req.json()) as {
      accountId?: string;
      beneficiary?: string;
      iban?: string;
      amount?: number;
      reference?: string;
      saveBeneficiary?: boolean;
      otpCode?: string;
    };

    const accountId = session.role === "CLIENT" ? session.accountId : body.accountId;
    const beneficiary = body.beneficiary?.trim();
    const iban = body.iban?.trim().toUpperCase();
    const amount = Number(body.amount);
    const otpCode = body.otpCode?.trim();

    if (!accountId || !beneficiary || !iban || !amount || amount <= 0) {
      return NextResponse.json({ error: "Paramètres de virement invalides." }, { status: 400 });
    }

    const db = await getDb();
    const accountRes = await db.execute({
      sql: "SELECT * FROM accounts WHERE id = ?",
      args: [accountId],
    });
    const account = accountRes.rows[0] as unknown as DbAccount | undefined;

    if (!account) {
      return NextResponse.json({ error: "Compte émetteur introuvable." }, { status: 404 });
    }
    if (account.status !== "active") {
      return NextResponse.json(
        { error: "Ce compte est désactivé. Virements impossibles." },
        { status: 403 }
      );
    }

    // Verify Email OTP code
    if (!otpCode) {
      return NextResponse.json(
        { error: "Code de sécurité e-mail requis." },
        { status: 400 }
      );
    }
    const otpRes = await db.execute({
      sql: "SELECT id, code, expiresAt FROM otp_codes WHERE accountId = ? AND used = 0 ORDER BY createdAt DESC LIMIT 1",
      args: [accountId],
    });
    const otpRow = otpRes.rows[0] as unknown as
      | { id: string; code: string; expiresAt: number }
      | undefined;

    if (!otpRow || otpRow.code !== otpCode || Number(otpRow.expiresAt) < Date.now()) {
      return NextResponse.json(
        { error: "Code de sécurité e-mail invalide ou expiré." },
        { status: 400 }
      );
    }

    const pendingRes = await db.execute({
      sql: "SELECT COALESCE(SUM(ABS(amount)), 0) as total FROM transactions WHERE accountId = ? AND status = 'pending' AND amount < 0",
      args: [accountId],
    });
    const pendingOutgoing = Number(pendingRes.rows[0]?.total ?? 0);
    const availableBalance = Math.max(0, Number(account.balance) - pendingOutgoing);

    if (amount > availableBalance) {
      return NextResponse.json(
        { error: "Solde disponible insuffisant (virements en attente déduits)." },
        { status: 400 }
      );
    }

    const nowLabel = formatFrenchDateTime();
    const nowIso = new Date().toISOString();
    const ref = body.reference?.trim() || `VIR-${Math.floor(10000 + Math.random() * 89999)}`;
    const txId = newId("tx");

    const tx = await db.transaction("write");
    try {
      await tx.execute({
        sql: "UPDATE otp_codes SET used = 1 WHERE id = ?",
        args: [otpRow.id],
      });

      await tx.execute({
        sql: `
          INSERT INTO transactions (
            id, accountId, type, label, counterparty, counterpartyIban, category, rejectionReason,
            dateLabel, amount, status, reference, createdAt
          ) VALUES (?, ?, 'outgoing_transfer', 'Virement sortant', ?, ?, 'Virement SEPA / International', NULL, ?, ?, 'pending', ?, ?)
        `,
        args: [
          txId,
          accountId,
          beneficiary.toUpperCase(),
          iban,
          nowLabel,
          -Math.abs(amount),
          ref,
          nowIso,
        ],
      });

      if (body.saveBeneficiary) {
        const existingBen = await tx.execute({
          sql: "SELECT id FROM beneficiaries WHERE accountId = ? AND iban = ?",
          args: [accountId, iban],
        });
        if (existingBen.rows.length === 0) {
          await tx.execute({
            sql: `
              INSERT INTO beneficiaries (id, accountId, name, iban, bank, createdAt)
              VALUES (?, ?, ?, ?, 'Banque SEPA', ?)
            `,
            args: [newId("ben"), accountId, beneficiary.toUpperCase(), iban, nowIso],
          });
        }
      }

      await tx.execute({
        sql: `
          INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
          VALUES (?, ?, 'Virement en attente de validation', ?, 'À l''instant', 0, 'gold', ?)
        `,
        args: [
          newId("notif"),
          accountId,
          `${beneficiary.toUpperCase()} (-${amount.toLocaleString("fr-FR")} €)`,
          nowIso,
        ],
      });

      await tx.commit();
    } finally {
      tx.close();
    }

    return NextResponse.json({ ok: true, transactionId: txId }, { status: 201 });
  } catch (error) {
    console.error("POST /api/transfers error:", error);
    return NextResponse.json({ error: "Erreur lors de la soumission du virement." }, { status: 500 });
  }
}
