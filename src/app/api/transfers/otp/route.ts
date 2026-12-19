import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb, newId, type DbAccount } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Session requise." }, { status: 401 });
    }

    const body = (await req.json()) as {
      accountId?: string;
      beneficiary?: string;
      amount?: number;
    };

    const targetAccountId = session.role === "CLIENT" ? session.accountId : body.accountId;
    if (!targetAccountId) {
      return NextResponse.json({ error: "Compte requis." }, { status: 400 });
    }

    const db = await getDb();
    const accountRes = await db.execute({
      sql: "SELECT * FROM accounts WHERE id = ?",
      args: [targetAccountId],
    });
    const account = accountRes.rows[0] as unknown as DbAccount | undefined;

    if (!account) {
      return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes
    const nowIso = new Date().toISOString();
    const beneficiary = body.beneficiary?.trim().toUpperCase() || "BÉNÉFICIAIRE";
    const amount = Number(body.amount || 0);

    await db.batch(
      [
        {
          sql: "UPDATE otp_codes SET used = 1 WHERE accountId = ? AND used = 0",
          args: [account.id],
        },
        {
          sql: `
            INSERT INTO otp_codes (id, accountId, email, code, beneficiary, amount, expiresAt, used, createdAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
          `,
          args: [newId("otp"), account.id, account.email, code, beneficiary, amount, expiresAt, nowIso],
        },
        {
          sql: `
            INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
            VALUES (?, NULL, 'Demande de code OTP virement', ?, 'À l''instant', 0, 'gold', ?)
          `,
          args: [
            newId("notif"),
            `${account.fullName} demande un code pour ${beneficiary} (${amount.toLocaleString("fr-FR")} €).`,
            nowIso,
          ],
        },
      ],
      "write"
    );

    return NextResponse.json({
      ok: true,
      expiresInSeconds: 900,
    });
  } catch (error) {
    console.error("POST /api/transfers/otp error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la génération du code de validation." },
      { status: 500 }
    );
  }
}
