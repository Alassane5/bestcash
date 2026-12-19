import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Session requise." }, { status: 401 });
    }

    const body = (await req.json()) as {
      accountId?: string;
      subject?: string;
      message?: string;
    };

    const accountId = session.role === "CLIENT" ? session.accountId : body.accountId;

    if (!accountId || !body.subject?.trim() || !body.message?.trim()) {
      return NextResponse.json({ error: "Message et objet requis." }, { status: 400 });
    }

    const db = await getDb();
    await db.execute({
      sql: `
        INSERT INTO support_messages (id, accountId, subject, message, status, createdAt)
        VALUES (?, ?, ?, ?, 'open', ?)
      `,
      args: [newId("sup"), accountId, body.subject.trim(), body.message.trim(), new Date().toISOString()],
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/support error:", error);
    return NextResponse.json({ error: "Erreur lors de l'envoi du message." }, { status: 500 });
  }
}
