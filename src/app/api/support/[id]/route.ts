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

    const db = getDb();
    const existing = db.prepare("SELECT * FROM support_messages WHERE id = ?").get(id) as
      | DbSupportMessage
      | undefined;

    if (!existing) {
      return NextResponse.json({ error: "Message introuvable." }, { status: 404 });
    }

    const nowLabel = formatFrenchDateTime();
    const nowIso = new Date().toISOString();

    db.exec("BEGIN");
    try {
      db.prepare(
        "UPDATE support_messages SET reply = ?, status = 'replied', repliedAt = ? WHERE id = ?"
      ).run(reply, nowLabel, id);

      db.prepare(`
        INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
        VALUES (?, ?, 'Réponse de votre conseiller', ?, 'À l''instant', 0, 'gold', ?)
      `).run(newId("notif"), existing.accountId, `${existing.subject} : ${reply.slice(0, 90)}`, nowIso);

      db.prepare(`
        INSERT INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
        VALUES (?, ?, 'Admin Principal', 'Réponse support', ?, 'info', ?)
      `).run(newId("aud"), nowLabel, `Réponse envoyée sur « ${existing.subject} »`, nowIso);

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/support/[id] error:", error);
    return NextResponse.json({ error: "Erreur lors de l'envoi de la réponse." }, { status: 500 });
  }
}
