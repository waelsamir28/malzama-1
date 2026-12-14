import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  countPdfPages,
  createImportedBook,
  getWatchFolderSetting,
  isInsideWatchFolder,
  listWatchFolder,
  splitEvenly,
} from "@/lib/importBook";
import { ensureSettings } from "@/db/seed";

export const dynamic = "force-dynamic";

/** قائمة ملفات PDF داخل مجلد المراقبة (تظهر جاهزة للاستيراد). */
export async function GET() {
  try {
    const folder = await getWatchFolderSetting();
    const files = await listWatchFolder();
    return Response.json({ ok: true, folder, files });
  } catch (error) {
    console.error("MALZAMA /api/watch-folder GET failed", error);
    return Response.json({ ok: false, error: "تعذر قراءة مجلد المراقبة." }, { status: 500 });
  }
}

/**
 * استيراد ملف من مجلد المراقبة:
 * يتحقق أن المسار داخل المجلد المعتمد ثم ينسخ الملف وينشئ الكتاب بقسم تلقائي.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { path?: string; title?: string; gradeId?: number; subjectId?: number };
    const filePath = String(body.path ?? "").trim();
    if (!filePath) return Response.json({ ok: false, error: "الملف غير محدد." }, { status: 400 });

    const folder = await getWatchFolderSetting();
    if (!folder) return Response.json({ ok: false, error: "لم يتم ضبط مجلد المراقبة بعد." }, { status: 400 });
    if (!isInsideWatchFolder(filePath, folder)) {
      return Response.json({ ok: false, error: "المسار خارج مجلد المراقبة." }, { status: 403 });
    }
    if (!filePath.toLowerCase().endsWith(".pdf")) {
      return Response.json({ ok: false, error: "الملف ليس PDF." }, { status: 400 });
    }

    const settingsRow = await ensureSettings();
    const fallbackTitle = path.basename(filePath).replace(/\.pdf$/i, "");
    let pages: number;
    try {
      pages = await countPdfPages(fs.readFileSync(filePath));
    } catch {
      return Response.json({ ok: false, error: "تعذر قراءة ملف PDF — تأكد أن الملف سليم." }, { status: 400 });
    }
    const result = await createImportedBook({
      title: body.title?.trim() || fallbackTitle,
      parts: splitEvenly(pages, settingsRow.bookPartsCount),
      gradeId: Number(body.gradeId) || null,
      subjectId: Number(body.subjectId) || null,
      sourcePath: filePath,
    });

    if ("error" in result) {
      return Response.json({ ok: false, error: result.error }, { status: 400 });
    }
    return Response.json({ ok: true, bookId: result.bookId });
  } catch (error) {
    console.error("MALZAMA /api/watch-folder POST failed", error);
    return Response.json({ ok: false, error: "تعذر الاستيراد من مجلد المراقبة." }, { status: 500 });
  }
}
