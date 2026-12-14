"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import type { Taxonomy } from "@/lib/data";
import { validateRanges } from "@/lib/pricing";
import { arNum, egp } from "@/lib/format";
import { getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask, type PDFDocumentProxy } from "pdfjs-dist";

GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

type Part = { title: string; from: number; to: number };

interface Props {
  open: boolean;
  onClose: () => void;
  taxonomy: Taxonomy;
  defaults: { coverColor: string; coverAccent: string; coverStyle: string; partsCount: number };
}

function splitEvenly(pages: number, partsCount: number): Part[] {
  const count = Math.min(20, Math.max(1, Math.ceil(partsCount)));
  const size = Math.ceil(pages / count);
  const parts: Part[] = [];
  for (let i = 0; i < count; i += 1) {
    const from = i * size + 1;
    const to = Math.min(pages, (i + 1) * size);
    if (from > to) break;
    parts.push({ title: `الجزء ${i + 1}`, from, to });
  }
  return parts;
}

/** مصغّر صفحات يُرسم عند ظهوره فقط (شريط تمرير أفقي لعرض الملف كله). */
function PageThumb({ pdf, pageNumber, active, onClick }: { pdf: PDFDocumentProxy | null; pageNumber: number; active: boolean; onClick: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !pdf) return;
    let cancelled = false;
    let renderTask: { cancel: () => void } | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void (async () => {
          try {
            const page = await pdf.getPage(pageNumber);
            const base = page.getViewport({ scale: 1 });
            const scale = 118 / base.width;
            const viewport = page.getViewport({ scale });
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.floor(viewport.width * dpr);
            canvas.height = Math.floor(viewport.height * dpr);
            const ctx = canvas.getContext("2d");
            if (!ctx || cancelled) return;
            renderTask = page.render({
              canvas,
              canvasContext: ctx,
              viewport,
              transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
            }) as unknown as { cancel: () => void };
            await (renderTask as unknown as { promise: Promise<void> }).promise;
          } catch {
            /* إلغاء التمرير أو إعادة الرسم — تجاهل */
          }
        })();
      },
      { rootMargin: "400px" },
    );
    observer.observe(canvas);
    return () => {
      cancelled = true;
      observer.disconnect();
      try {
        renderTask?.cancel();
      } catch {
        /* تجاهل */
      }
    };
  }, [pdf, pageNumber]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-lg border p-1 transition"
      style={{
        borderColor: active ? "#2563EB" : "var(--line)",
        background: active ? "rgba(37,99,235,.08)" : "var(--soft)",
      }}
      title={`صفحة ${pageNumber}`}
    >
      <canvas ref={canvasRef} className="block h-[104px] w-[118px] rounded" />
      <span className="mt-0.5 block text-[9px] font-black" style={{ color: active ? "#2563EB" : "var(--muted)" }}>
        {pageNumber}
      </span>
    </button>
  );
}

export function ImportBookModal({ open, onClose, taxonomy, defaults }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"upload" | "watch">("upload");

  // ملف وبيانات عامة
  const [file, setFile] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [parts, setParts] = useState<Part[]>([]);
  const [partsQuick, setPartsQuick] = useState(defaults.partsCount);

  // معاينة PDF
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const pdfRef = useRef<PDFDocumentProxy | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const taskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const bigCanvasRef = useRef<HTMLCanvasElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  // حالة الإرسال
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // مجلد المراقبة
  const [watchFolder, setWatchFolder] = useState<string | null>(null);
  const [watchFiles, setWatchFiles] = useState<{ name: string; path: string; size: number; mtime: number }[]>([]);
  const [watchLoading, setWatchLoading] = useState(false);

  const gradeOptions = useMemo(
    () => taxonomy.flatMap((stage) => stage.grades.map((grade) => ({ ...grade, stageName: stage.name }))),
    [taxonomy],
  );
  const subjectOptions = useMemo(() => {
    const all = taxonomy.flatMap((stage) => stage.grades.flatMap((grade) => grade.subjects.map((subject) => ({ ...subject, gradeName: grade.name }))));
    return gradeId ? all.filter((s) => String(s.gradeId) === gradeId) : all;
  }, [taxonomy, gradeId]);

  const rangeError = useMemo(() => {
    if (!pageCount) return null;
    const validation = validateRanges(
      parts.map((part) => ({ fromPage: part.from, toPage: part.to })),
      pageCount,
    );
    if (!validation.ok) return validation.errors.join(" · ");
    if (validation.uncovered.length) {
      return `صفحات غير مغطاة: ${validation.uncovered.slice(0, 6).join("، ")}${validation.uncovered.length > 6 ? "..." : ""}`;
    }
    return null;
  }, [parts, pageCount]);

  /* ------------------------- تحميل الملف والمعاينة ------------------------- */

  const destroyPdf = useCallback(() => {
    const task = taskRef.current;
    taskRef.current = null;
    pdfRef.current = null;
    setPdfDoc(null);
    if (task) {
      void task.destroy().catch(() => {
        /* تجاهل */
      });
    }
  }, []);

  const renderBigPage = useCallback(async (pageNumber: number) => {
    const pdf = pdfRef.current;
    const canvas = bigCanvasRef.current;
    if (!pdf || !canvas) return;
    try {
      const page = await pdf.getPage(pageNumber);
      const base = page.getViewport({ scale: 1 });
      const targetWidth = Math.min(560, Math.max(300, (canvas.parentElement?.clientWidth ?? 480) - 8));
      const scale = targetWidth / base.width;
      const viewport = page.getViewport({ scale });
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      await page.render({ canvas, canvasContext: ctx, viewport, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined }).promise;
    } catch {
      /* إلغاء أو تغيير الصفحة — تجاهل */
    }
  }, []);

  const loadPdf = useCallback(
    async (picked: File) => {
      setError(null);
      setPreviewError(null);
      setPageCount(0);
      setCurrentPage(1);
      destroyPdf();
      try {
        const data = new Uint8Array(await picked.arrayBuffer());
        const task = getDocument({ data });
        taskRef.current = task;
        const pdf = await task.promise;
        pdfRef.current = pdf;
        setPdfDoc(pdf);
        setPageCount(pdf.numPages);
        setParts((prev) => (prev.length ? prev : splitEvenly(pdf.numPages, defaults.partsCount)));
        if (!title) setTitle(picked.name.replace(/\.pdf$/i, ""));
        await renderBigPage(1);
      } catch {
        setPreviewError("تعذر فتح الملف — تأكد أنه PDF سليم وغير محمي بكلمة مرور.");
        setPageCount(0);
        setParts([]);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [destroyPdf, renderBigPage, defaults.partsCount],
  );

  useEffect(() => {
    if (open) return;
    const frame = requestAnimationFrame(() => destroyPdf());
    return () => cancelAnimationFrame(frame);
  }, [open, destroyPdf]);

  useEffect(() => {
    if (!(open && tab === "watch")) return;
    const frame = requestAnimationFrame(() => setWatchLoading(true));
    fetch("/api/watch-folder")
      .then((res) => res.json())
      .then((data) => {
        setWatchFolder(data.folder ?? null);
        setWatchFiles(Array.isArray(data.files) ? data.files : []);
      })
      .catch(() => setWatchFiles([]))
      .finally(() => setWatchLoading(false));
    return () => cancelAnimationFrame(frame);
  }, [open, tab]);

  useEffect(() => {
    void renderBigPage(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  /* -------------------------------- الأجزاء -------------------------------- */

  function autoSplit(count: number) {
    if (!pageCount) return;
    setParts(splitEvenly(pageCount, count));
  }

  function updatePart(index: number, patch: Partial<Part>) {
    setParts((prev) => prev.map((part, i) => (i === index ? { ...part, ...patch } : part)));
  }

  function removePart(index: number) {
    setParts((prev) => prev.filter((_, i) => i !== index));
  }

  function addPart() {
    if (!pageCount) return;
    const lastTo = parts.length ? Math.max(...parts.map((p) => p.to)) : 0;
    if (lastTo >= pageCount) return;
    setParts((prev) => [...prev, { title: `الجزء ${prev.length + 1}`, from: lastTo + 1, to: pageCount }]);
  }

  /* --------------------------------- الحفظ --------------------------------- */

  async function submitUpload() {
    if (!file) return setError("اختر ملف PDF أولاً.");
    if (!title.trim()) return setError("اكتب اسم الكتاب.");
    if (!parts.length) return setError("أضف جزءًا واحدًا على الأقل.");
    if (rangeError) return setError(rangeError);
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const fd = new FormData();
      fd.set("file", file);
      if (cover) fd.set("cover", cover);
      fd.set("title", title.trim());
      fd.set("gradeId", gradeId);
      fd.set("subjectId", subjectId);
      fd.set("parts", JSON.stringify(parts));
      fd.set("price", "0");
      const res = await fetch("/api/books/import", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "فشل الاستيراد.");
      setSuccess(`تم استيراد الكتاب «${title.trim()}» بنجاح (${arNum(parts.length)} جزء).`);
      destroyPdf();
      setFile(null);
      setCover(null);
      setParts([]);
      setPageCount(0);
      setTitle("");
      router.refresh();
      setTimeout(() => {
        onClose();
        setSuccess(null);
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء الاستيراد.");
    } finally {
      setBusy(false);
    }
  }

  async function importWatchFile(item: { path: string; name: string }) {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/watch-folder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: item.path, title: title.trim() || undefined, gradeId: gradeId || undefined, subjectId: subjectId || undefined }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "فشل الاستيراد.");
      setSuccess(`تم استيراد «${item.name}» بنجاح.`);
      const listRes = await fetch("/api/watch-folder");
      const listData = await listRes.json();
      setWatchFiles(Array.isArray(listData.files) ? listData.files : []);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء الاستيراد.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  const gradeSelected = gradeOptions.find((g) => String(g.id) === gradeId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
      <div className="absolute inset-0 bg-slate-900/55" onClick={busy ? undefined : onClose} />
      <div
        className="relative flex max-h-[92vh] w-[min(980px,96vw)] flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        role="dialog"
        aria-modal="true"
      >
        {/* الرأس */}
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3" style={{ borderColor: "var(--line)" }}>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-royal/10 text-royal">
              <Icon name="upload" size={17} />
            </span>
            <div>
              <p className="text-sm font-black">استيراد كتاب PDF</p>
              <p className="muted text-[10px]">معاينة كاملة، تقسيم إلى أجزاء مسماة، وغلاف اختياري في البداية</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex rounded-xl border p-0.5" style={{ borderColor: "var(--line)" }}>
              <button
                type="button"
                onClick={() => setTab("upload")}
                className="rounded-lg px-2.5 py-1 text-[11px] font-extrabold"
                style={tab === "upload" ? { background: "#2563EB", color: "#fff" } : { color: "var(--muted)" }}
              >
                رفع ملف
              </button>
              <button
                type="button"
                onClick={() => setTab("watch")}
                className="rounded-lg px-2.5 py-1 text-[11px] font-extrabold"
                style={tab === "watch" ? { background: "#2563EB", color: "#fff" } : { color: "var(--muted)" }}
              >
                مجلد المراقبة
              </button>
            </div>
            <button type="button" onClick={onClose} className="icon-btn" aria-label="إغلاق" disabled={busy}>
              <Icon name="x" size={16} />
            </button>
          </div>
        </div>

        {/* المحتوى */}
        <div className="scroll-thin flex-1 overflow-y-auto p-4">
          {error ? (
            <div className="mb-3 rounded-xl bg-rose-500/10 px-3 py-2 text-[11px] font-bold text-rose-500">{error}</div>
          ) : null}
          {success ? (
            <div className="mb-3 rounded-xl bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-600">{success}</div>
          ) : null}

          {tab === "upload" ? (
            <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr]">
              {/* المعاينة */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="btn btn-primary btn-sm cursor-pointer">
                    <Icon name="file" size={14} /> {file ? "تغيير الملف" : "اختيار ملف PDF"}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const picked = e.target.files?.[0];
                        if (picked) {
                          setFile(picked);
                          void loadPdf(picked);
                        }
                      }}
                    />
                  </label>
                  <label className="btn btn-ghost btn-sm cursor-pointer">
                    <Icon name="upload" size={14} /> {cover ? "تغيير الغلاف" : "غلاف (اختياري)"}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const picked = e.target.files?.[0] ?? null;
                        setCover(picked);
                      }}
                    />
                  </label>
                  {cover ? (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCover(null)}>
                      <Icon name="trash" size={13} /> إزالة الغلاف
                    </button>
                  ) : null}
                  <span className="muted text-[10px]">
                    {file ? `${file.name} · ${arNum(pageCount || 0)} صفحة` : "لم يتم اختيار ملف"}
                  </span>
                </div>
                {cover ? <p className="muted text-[10px]">الغلاف المختار: {cover.name} — سيُضاف كبداية للكتاب.</p> : null}
                {previewError ? (
                  <div className="rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-600">{previewError}</div>
                ) : null}

                <div className="rounded-xl border p-2" style={{ borderColor: "var(--line)", background: "var(--soft)" }}>
                  <div className="flex items-center justify-between gap-2 pb-2">
                    <span className="text-[11px] font-extrabold">معاينة الصفحة {arNum(currentPage)} من {arNum(pageCount || 0)}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="icon-btn h-7! w-7!"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage <= 1}
                        aria-label="السابق"
                      >
                        <Icon name="chevronLeft" size={14} />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={pageCount || 1}
                        value={currentPage}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          if (Number.isFinite(next)) setCurrentPage(Math.min(Math.max(1, next), pageCount || 1));
                        }}
                        className="input h-7 w-16 text-center text-[11px]"
                      />
                      <button
                        type="button"
                        className="icon-btn h-7! w-7!"
                        onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                        disabled={currentPage >= pageCount}
                        aria-label="التالي"
                      >
                        <Icon name="chevronLeft" size={14} className="rotate-180" />
                      </button>
                    </div>
                  </div>
                  <div className="flex min-h-[240px] items-start justify-center overflow-auto rounded-lg bg-white/90 p-2">
                    {pageCount ? (
                      <canvas ref={bigCanvasRef} className="max-w-full shadow-sm" />
                    ) : (
                      <p className="muted self-center p-6 text-center text-[11px]">اختر ملف PDF لعرض صفحاته هنا.</p>
                    )}
                  </div>
                </div>

                {/* شريط تمرير لكل الصفحات */}
                {pageCount > 0 ? (
                  <div ref={stripRef} className="scroll-thin flex gap-2 overflow-x-auto rounded-xl border p-2" style={{ borderColor: "var(--line)" }}>
                    {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                      <PageThumb key={n} pdf={pdfDoc} pageNumber={n} active={n === currentPage} onClick={() => setCurrentPage(n)} />
                    ))}
                  </div>
                ) : null}
              </div>

              {/* النموذج */}
              <div className="space-y-3">
                <label className="block">
                  <span className="label">اسم الكتاب *</span>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="مثال: مذكرة الرياضيات الشاملة" />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="label">الصف</span>
                    <select value={gradeId} onChange={(e) => { setGradeId(e.target.value); setSubjectId(""); }} className="select">
                      <option value="">بدون</option>
                      {gradeOptions.map((grade) => (
                        <option key={grade.id} value={grade.id}>{grade.stageName} — {grade.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="label">المادة</span>
                    <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="select">
                      <option value="">بدون</option>
                      {subjectOptions.map((subject) => (
                        <option key={subject.id} value={subject.id}>{subject.name}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="rounded-xl border p-2.5" style={{ borderColor: "var(--line)" }}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold">أجزاء الكتاب {pageCount ? `(${arNum(pageCount)} صفحة)` : ""}</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={partsQuick}
                        onChange={(e) => setPartsQuick(Number(e.target.value) || 1)}
                        className="input h-7 w-14 text-center text-[11px]"
                      />
                      <button type="button" className="btn btn-ghost btn-xs" onClick={() => autoSplit(partsQuick)} disabled={!pageCount}>
                        <Icon name="split" size={12} /> تقسيم تلقائي
                      </button>
                      <button type="button" className="btn btn-ghost btn-xs" onClick={addPart} disabled={!pageCount}>
                        <Icon name="plus" size={12} /> جزء
                      </button>
                    </div>
                  </div>

                  {parts.length ? (
                    <div className="scroll-thin max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
                      {parts.map((part, index) => (
                        <div key={index} className="grid grid-cols-[1fr_64px_64px_28px] items-center gap-1.5 rounded-lg px-1.5 py-1" style={{ background: "var(--soft)" }}>
                          <input
                            value={part.title}
                            onChange={(e) => updatePart(index, { title: e.target.value })}
                            className="input h-8 text-[11px]"
                            placeholder={`الجزء ${index + 1}`}
                          />
                          <input
                            type="number"
                            min={1}
                            max={pageCount || 1}
                            value={part.from}
                            onChange={(e) => updatePart(index, { from: Number(e.target.value) })}
                            className="input h-8 text-center text-[11px]"
                            title="من صفحة"
                          />
                          <input
                            type="number"
                            min={1}
                            max={pageCount || 1}
                            value={part.to}
                            onChange={(e) => updatePart(index, { to: Number(e.target.value) })}
                            className="input h-8 text-center text-[11px]"
                            title="إلى صفحة"
                          />
                          <button type="button" className="icon-btn h-7! w-7!" onClick={() => removePart(index)} aria-label="حذف الجزء">
                            <Icon name="trash" size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted p-2 text-center text-[10px]">اختر ملفًا ثم قسّمه تلقائيًا أو أضف الأجزاء يدويًا (من / إلى / اسم).</p>
                  )}
                  {pageCount && rangeError ? (
                    <p className="mt-1.5 text-[10px] font-bold text-rose-500">{rangeError}</p>
                  ) : pageCount && !rangeError && parts.length ? (
                    <p className="mt-1.5 text-[10px] font-bold text-emerald-600">التقسيم سليم — يغطي الملف بالكامل.</p>
                  ) : null}
                </div>

                <p className="muted text-[10px] leading-5">
                  الأجزاء تُحفظ كأجزاء قابلة للتعديل لاحقًا من صفحة الكتاب. الغلاف إن وُجد يُخزَّن مع الكتاب ويمكن تنزيله من صفحته.
                </p>

                <button
                  type="button"
                  className="btn btn-primary w-full"
                  onClick={submitUpload}
                  disabled={busy || !file || Boolean(rangeError && parts.length)}
                >
                  {busy ? <Icon name="refresh" size={15} className="animate-spin" /> : <Icon name="check" size={15} />}
                  {busy ? "جارٍ الاستيراد..." : "استيراد الكتاب"}
                </button>
              </div>
            </div>
          ) : (
            /* تبويب مجلد المراقبة */
            <div className="space-y-3">
              {watchFolder ? (
                <div className="rounded-xl bg-royal/5 px-3 py-2 text-[11px]">
                  <p className="font-extrabold">مجلد المراقبة: <span dir="ltr" className="font-mono text-[10px]">{watchFolder}</span></p>
                  <p className="muted mt-0.5 text-[10px]">ضع ملفات PDF داخل هذا المجلد من outside البرنامج — ستظهر هنا جاهزة للاستيراد.</p>
                </div>
              ) : (
                <div className="rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-600">
                  لم يتم ضبط مجلد المراقبة بعد — اختره من شاشة الإعدادات ← الكتب.
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="label">الصف عند الاستيراد</span>
                  <select value={gradeId} onChange={(e) => { setGradeId(e.target.value); setSubjectId(""); }} className="select">
                    <option value="">بدون</option>
                    {gradeOptions.map((grade) => (
                      <option key={grade.id} value={grade.id}>{grade.stageName} — {grade.name}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="label">المادة عند الاستيراد</span>
                  <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="select">
                    <option value="">بدون</option>
                    {subjectOptions.map((subject) => (
                      <option key={subject.id} value={subject.id}>{subject.name}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="rounded-xl border" style={{ borderColor: "var(--line)" }}>
                <div className="flex items-center justify-between border-b px-3 py-2" style={{ borderColor: "var(--line)" }}>
                  <span className="text-[11px] font-extrabold">ملفات PDF المكتشفة ({arNum(watchFiles.length)})</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => {
                      setWatchLoading(true);
                      fetch("/api/watch-folder")
                        .then((res) => res.json())
                        .then((data) => {
                          setWatchFolder(data.folder ?? null);
                          setWatchFiles(Array.isArray(data.files) ? data.files : []);
                        })
                        .catch(() => setWatchFiles([]))
                        .finally(() => setWatchLoading(false));
                    }}
                  >
                    <Icon name="refresh" size={12} /> تحديث
                  </button>
                </div>
                <div className="scroll-thin max-h-[46vh] overflow-y-auto p-2">
                  {watchLoading ? (
                    <p className="muted p-3 text-center text-[11px]">جارٍ قراءة المجلد...</p>
                  ) : watchFiles.length ? (
                    <div className="space-y-1.5">
                      {watchFiles.map((item) => (
                        <div key={item.path} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5" style={{ background: "var(--soft)" }}>
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-extrabold" dir="ltr">{item.name}</p>
                            <p className="muted text-[9px]">{(item.size / 1024 / 1024).toFixed(1)} MB</p>
                          </div>
                          <button type="button" className="btn btn-primary btn-xs" disabled={busy} onClick={() => importWatchFile(item)}>
                            <Icon name="download" size={12} /> استيراد
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted p-4 text-center text-[11px]">
                      {watchFolder ? "لا توجد ملفات PDF في المجلد حاليًا." : "اختر مجلد المراقبة من الإعدادات أولًا."}
                    </p>
                  )}
                </div>
              </div>

              <p className="muted text-[10px] leading-5">
                عند الاستيراد من المجلد يُقسَّم الكتاب تلقائيًا إلى {arNum(defaults.partsCount)} جزء (عدد الأجزاء الافتراضي من الإعدادات) ويُنسخ الملف إلى تخزين البرنامج.
              </p>
            </div>
          )}
        </div>

        {/* التذييل */}
        <div className="flex items-center justify-between gap-2 border-t px-4 py-2.5" style={{ borderColor: "var(--line)" }}>
          <p className="muted text-[10px]">الملفات تُخزَّن في data/files — خارج قاعدة البيانات.</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
