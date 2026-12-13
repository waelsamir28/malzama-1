import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Range {
  label: string;
  fromPage: number;
  toPage: number;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawRanges = formData.get("ranges");
    if (!(file instanceof File) || typeof rawRanges !== "string") {
      return Response.json({ ok: false, error: "بيانات غير مكتملة" }, { status: 400 });
    }

    let ranges: Range[] = [];
    try {
      const parsed = JSON.parse(rawRanges);
      if (Array.isArray(parsed)) ranges = parsed;
    } catch {
      return Response.json({ ok: false, error: "صيغة النطاقات غير صحيحة" }, { status: 400 });
    }

    ranges = ranges
      .map((range, index) => ({
        label: String(range?.label ?? `الجزء ${index + 1}`).slice(0, 60),
        fromPage: Math.floor(Number(range?.fromPage) || 1),
        toPage: Math.floor(Number(range?.toPage) || 1),
      }))
      .filter((range) => range.fromPage >= 1 && range.toPage >= range.fromPage);

    if (!ranges.length) {
      return Response.json({ ok: false, error: "لا توجد نطاقات صالحة للتقسيم" }, { status: 400 });
    }

    const source = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()), { ignoreEncryption: true, updateMetadata: false });
    const totalPages = source.getPageCount();

    for (const range of ranges) {
      if (range.toPage > totalPages) {
        return Response.json({ ok: false, error: `الجزء «${range.label}» يتجاوز عدد الصفحات (${totalPages})` }, { status: 400 });
      }
    }

    const zip = new JSZip();
    const baseName = file.name.replace(/\.pdf$/i, "");
    for (let index = 0; index < ranges.length; index += 1) {
      const range = ranges[index];
      const target = await PDFDocument.create();
      const indices: number[] = [];
      for (let page = range.fromPage; page <= range.toPage; page += 1) indices.push(page - 1);
      const copied = await target.copyPages(source, indices);
      copied.forEach((page) => target.addPage(page));
      const bytes = await target.save();
      const safeLabel = range.label.replace(/[\\/:*?"<>|]/g, "-");
      zip.file(`${baseName}-${String(index + 1).padStart(2, "0")}-${safeLabel}.pdf`, bytes);
    }

    const zipBuffer = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
    return new Response(new Uint8Array(zipBuffer), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="malzama-split-${Date.now()}.zip"`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "خطأ غير معروف";
    return Response.json({ ok: false, error: `تعذر تقسيم الملف: ${message}` }, { status: 500 });
  }
}
