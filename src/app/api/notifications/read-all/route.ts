import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Session requise." }, { status: 401 });
    }
    const db = getDb();
    if (session.role === "ADMIN") {
      db.prepare("UPDATE notifications SET read = 1 WHERE read = 0").run();
    } else {
      db.prepare("UPDATE notifications SET read = 1 WHERE accountId = ? AND read = 0").run(
        session.accountId
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/notifications/read-all error:", error);
    return NextResponse.json({ error: "Erreur notifications." }, { status: 500 });
  }
}
