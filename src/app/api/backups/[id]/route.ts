import { db } from "@/db";
import { backups } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await db.select().from(backups).where(eq(backups.id, Number(id))).limit(1);
  if (!rows.length) return Response.json({ ok: false, error: "النسخة غير موجودة" }, { status: 404 });
  const backup = rows[0];
  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="malzama-backup-${backup.id}.json"`,
    },
  });
}
