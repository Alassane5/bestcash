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

    const db = getDb();
    const account = db.prepare("SELECT * FROM accounts WHERE id = ?").get(accountId) as
      | DbAccount
      | undefined;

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
    const otpRow = db
      .prepare(
        "SELECT id, code, expiresAt FROM otp_codes WHERE accountId = ? AND used = 0 ORDER BY createdAt DESC LIMIT 1"
      )
      .get(accountId) as { id: string; code: string; expiresAt: number } | undefined;

    if (!otpRow || otpRow.code !== otpCode || otpRow.expiresAt < Date.now()) {
      return NextResponse.json(
        { error: "Code de sécurité e-mail invalide ou expiré." },
        { status: 400 }
      );
    }
    db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(otpRow.id);
    const pendingRow = db
      .prepare(
        "SELECT COALESCE(SUM(ABS(amount)), 0) as total FROM transactions WHERE accountId = ? AND status = 'pending' AND amount < 0"
      )
      .get(accountId) as { total: number } | undefined;

    const pendingOutgoing = Number(pendingRow?.total ?? 0);
    const availableBalance = Math.max(0, account.balance - pendingOutgoing);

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

    db.exec("BEGIN");
    try {
      db.prepare(`
        INSERT INTO transactions (
          id, accountId, type, label, counterparty, counterpartyIban, category, rejectionReason,
          dateLabel, amount, status, reference, createdAt
        ) VALUES (?, ?, 'outgoing_transfer', 'Virement sortant', ?, ?, 'Virement SEPA / International', NULL, ?, ?, 'pending', ?, ?)
      `).run(txId, accountId, beneficiary.toUpperCase(), iban, nowLabel, -Math.abs(amount), ref, nowIso);

      if (body.saveBeneficiary) {
        const existingBen = db
          .prepare("SELECT id FROM beneficiaries WHERE accountId = ? AND iban = ?")
          .get(accountId, iban);
        if (!existingBen) {
          db.prepare(`
            INSERT INTO beneficiaries (id, accountId, name, iban, bank, createdAt)
            VALUES (?, ?, ?, ?, 'Banque SEPA', ?)
          `).run(newId("ben"), accountId, beneficiary.toUpperCase(), iban, nowIso);
        }
      }

      db.prepare(`
        INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
        VALUES (?, ?, 'Virement en attente de validation', ?, 'À l''instant', 0, 'gold', ?)
      `).run(
        newId("notif"),
        accountId,
        `${beneficiary.toUpperCase()} (-${amount.toLocaleString("fr-FR")} €)`,
        nowIso
      );

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return NextResponse.json({ ok: true, transactionId: txId }, { status: 201 });
  } catch (error) {
    console.error("POST /api/transfers error:", error);
    return NextResponse.json({ error: "Erreur lors de la soumission du virement." }, { status: 500 });
  }
}
