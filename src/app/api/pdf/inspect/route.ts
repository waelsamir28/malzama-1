import { PDFDocument } from "pdf-lib";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return Response.json({ ok: false, error: "لم يتم إرسال ملف صالح" }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return Response.json({ ok: false, error: "الملف يجب أن يكون PDF" }, { status: 400 });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const document = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    return Response.json({
      ok: true,
      fileName: file.name,
      pageCount: document.getPageCount(),
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ملف PDF تالف أو محمي بكلمة مرور";
    return Response.json({ ok: false, error: `تعذر قراءة الملف: ${message}` }, { status: 422 });
  }
}
