import path from "node:path";
import { NextRequest } from "next/server";
import { createImportedBook, type ImportPart } from "@/lib/importBook";

export const dynamic = "force-dynamic";

/**
 * استيراد كتاب PDF من النافذة المنبثقة:
 * multipart/form-data يحتوي ملف الكتاب الأصلي + غلاف اختياري + بيانات الأجزاء.
 */
export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return Response.json({ ok: false, error: "ملف PDF مطلوب." }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      return Response.json({ ok: false, error: "الملف المختار ليس PDF." }, { status: 400 });
    }

    let parts: ImportPart[] = [];
    try {
      parts = JSON.parse(String(form.get("parts") ?? "[]")) as ImportPart[];
    } catch {
      return Response.json({ ok: false, error: "بيانات الأجزاء غير صالحة." }, { status: 400 });
    }
    if (!Array.isArray(parts) || !parts.length) {
      return Response.json({ ok: false, error: "أضف جزءًا واحدًا على الأقل." }, { status: 400 });
    }

    const cover = form.get("cover");
    const hasCover = cover instanceof File && cover.size > 0;

    const result = await createImportedBook({
      title: String(form.get("title") ?? ""),
      parts: parts.map((part) => ({
        title: String(part.title ?? ""),
        from: Number(part.from),
        to: Number(part.to),
      })),
      gradeId: Number(form.get("gradeId")) || null,
      subjectId: Number(form.get("subjectId")) || null,
      description: String(form.get("description") ?? "") || null,
      price: Number(form.get("price")) || 0,
      sourceBuffer: Buffer.from(await file.arrayBuffer()),
      sourceFileName: path.basename(file.name),
      coverBuffer: hasCover ? Buffer.from(await (cover as File).arrayBuffer()) : undefined,
      coverFileName: hasCover ? path.basename((cover as File).name) : undefined,
    });

    if ("error" in result) {
      return Response.json({ ok: false, error: result.error }, { status: 400 });
    }
    return Response.json({ ok: true, bookId: result.bookId });
  } catch (error) {
    console.error("MALZAMA /api/books/import failed", error);
    return Response.json({ ok: false, error: "حدث خطأ أثناء الاستيراد." }, { status: 500 });
  }
}
