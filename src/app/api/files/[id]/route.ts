import fs from "node:fs";
import path from "node:path";
import { getBookById, filesDir } from "@/lib/importBook";

export const dynamic = "force-dynamic";

/** تنزيل ملف الكتاب الأصلي أو الغلاف المخزّن في data/files. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kind = new URL(request.url).searchParams.get("kind") === "cover" ? "cover" : "source";
  const book = await getBookById(Number(id));
  if (!book) return new Response("غير موجود", { status: 404 });

  const stored = kind === "cover" ? book.coverFile : book.sourceFile;
  if (!stored) return new Response("لا يوجد ملف", { status: 404 });

  // basename يمنع أي خروج عن مجلد التخزين
  const filePath = path.join(filesDir(), path.basename(stored));
  if (!fs.existsSync(filePath)) return new Response("الملف غير موجود على القرص", { status: 404 });

  const data = fs.readFileSync(filePath);
  const downloadName = kind === "cover" ? `cover-${book.id}.pdf` : `${book.title.replace(/[\\/:*?"<>|]+/g, "_")}.pdf`;
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(data.byteLength),
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(downloadName)}`,
      "Cache-Control": "private, max-age=60",
    },
  });
}
