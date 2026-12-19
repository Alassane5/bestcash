import { NextResponse } from "next/server";
import { getDb, newId, type DbSupportMessage } from "@/lib/db";
import { getSession, formatFrenchDateTime } from "@/lib/auth";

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
    const body = (await req.json()) as { reply?: string };
    const reply = body.reply?.trim();

    if (!reply) {
      return NextResponse.json({ error: "La réponse ne peut pas être vide." }, { status: 400 });
    }

    const db = await getDb();
    const existingRes = await db.execute({
      sql: "SELECT * FROM support_messages WHERE id = ?",
      args: [id],
    });
    const existing = existingRes.rows[0] as unknown as DbSupportMessage | undefined;

    if (!existing) {
      return NextResponse.json({ error: "Message introuvable." }, { status: 404 });
    }

    const nowLabel = formatFrenchDateTime();
    const nowIso = new Date().toISOString();

    await db.batch(
      [
        {
          sql: "UPDATE support_messages SET reply = ?, status = 'replied', repliedAt = ? WHERE id = ?",
          args: [reply, nowLabel, id],
        },
        {
          sql: `
            INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
            VALUES (?, ?, 'Réponse de votre conseiller', ?, 'À l''instant', 0, 'gold', ?)
          `,
          args: [
            newId("notif"),
            existing.accountId,
            `${existing.subject} : ${reply.slice(0, 90)}`,
            nowIso,
          ],
        },
        {
          sql: `
            INSERT INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
            VALUES (?, ?, 'Admin Principal', 'Réponse support', ?, 'info', ?)
          `,
          args: [newId("aud"), nowLabel, `Réponse envoyée sur « ${existing.subject} »`, nowIso],
        },
      ],
      "write"
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/support/[id] error:", error);
    return NextResponse.json({ error: "Erreur lors de l'envoi de la réponse." }, { status: 500 });
  }
}
