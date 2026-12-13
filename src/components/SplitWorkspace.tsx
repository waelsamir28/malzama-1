"use client";

import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Icon } from "@/components/icons";
import { Badge, Card } from "@/components/ui";
import { saveSplitToBook } from "@/lib/actions";
import { validateRanges } from "@/lib/pricing";

interface Range {
  label: string;
  fromPage: number;
  toPage: number;
}

export function SplitWorkspace({
  books,
  targetBookId,
}: {
  books: { id: number; title: string }[];
  targetBookId?: number;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [totalPages, setTotalPages] = useState(0);
  const [sizeKb, setSizeKb] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [ranges, setRanges] = useState<Range[]>([
    { label: "الجزء الأول", fromPage: 1, toPage: 30 },
    { label: "الجزء الثاني", fromPage: 31, toPage: 65 },
    { label: "الجزء الثالث", fromPage: 66, toPage: 100 },
  ]);
  const [bookId, setBookId] = useState<string>(targetBookId ? String(targetBookId) : "");
  const [previewPage, setPreviewPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validation = useMemo(() => validateRanges(ranges, totalPages), [ranges, totalPages]);
  const segmentsJson = JSON.stringify(ranges);

  async function handleFile(nextFile: File) {
    if (!nextFile.name.toLowerCase().endsWith(".pdf")) {
      setMessage({ tone: "error", text: "الملف يجب أن يكون PDF" });
      return;
    }
    setFile(nextFile);
    setFileName(nextFile.name);
    setFileUrl(URL.createObjectURL(nextFile));
    setBusy(true);
    setMessage(null);
    try {
      const body = new FormData();
      body.append("file", nextFile);
      const response = await fetch("/api/pdf/inspect", { method: "POST", body });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setMessage({ tone: "error", text: data.error ?? "تعذر قراءة الملف" });
        setTotalPages(0);
      } else {
        setTotalPages(data.pageCount);
        setSizeKb(data.sizeKb);
        setPreviewPage(1);
        setMessage({ tone: "ok", text: `تم فحص الملف: ${data.pageCount} صفحة — ${data.sizeKb} كيلوبايت` });
      }
    } catch {
      setMessage({ tone: "error", text: "فشل الاتصال بخدمة فحص PDF" });
    } finally {
      setBusy(false);
    }
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0];
    if (next) void handleFile(next);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const next = event.dataTransfer.files?.[0];
    if (next) void handleFile(next);
  }

  function autoSplit(parts: number) {
    if (!totalPages) return;
    const size = Math.ceil(totalPages / parts);
    const next: Range[] = [];
    for (let index = 0; index < parts; index += 1) {
      const fromPage = index * size + 1;
      const toPage = Math.min(totalPages, (index + 1) * size);
      if (fromPage > toPage) break;
      next.push({ label: `الجزء ${index + 1}`, fromPage, toPage });
    }
    setRanges(next);
  }

  function updateRange(index: number, patch: Partial<Range>) {
    setRanges((prev) => prev.map((range, i) => (i === index ? { ...range, ...patch } : range)));
  }

  async function downloadZip() {
    if (!file) {
      setMessage({ tone: "error", text: "اختر ملف PDF أولاً" });
      return;
    }
    if (!validation.ok) {
      setMessage({ tone: "error", text: "صحّح أخطاء النطاقات قبل التقسيم" });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("ranges", segmentsJson);
      const response = await fetch("/api/pdf/split", { method: "POST", body });
      if (!response.ok) {
        const data = await response.json().catch(() => ({ error: "فشل التقسيم" }));
        setMessage({ tone: "error", text: data.error ?? "فشل التقسيم" });
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `MALZAMA-${fileName.replace(/\.pdf$/i, "")}-parts.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage({ tone: "ok", text: `تم تقسيم الملف وتسليم ${ranges.length} أجزاء كملف ZIP` });
    } catch {
      setMessage({ tone: "error", text: "تعذر تنفيذ التقسيم" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="space-y-4 xl:col-span-2">
        <Card title="استيراد ملف PDF" subtitle="اسحب الملف أو اختره من الجهاز — يتم فحص الصفحات والتحقق من السلامة" icon="upload">
          <div
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition ${dragging ? "border-royal bg-royal/5" : ""}`}
            style={{ borderColor: dragging ? "#2563EB" : "var(--line)" }}
          >
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-royal/10 text-royal">
              <Icon name="file" size={22} />
            </span>
            <p className="text-sm font-extrabold">أفلت ملف PDF هنا أو اختره</p>
            <p className="muted text-[11px]">يدعم الملفات الكبيرة — يتم التحقق من الصفحات والتلف والتشفير</p>
            <input ref={inputRef} type="file" accept="application/pdf" className="hidden" onChange={onInputChange} />
            <button type="button" className="btn btn-primary btn-xs mt-1" onClick={() => inputRef.current?.click()}>
              <Icon name="upload" size={13} /> اختيار ملف
            </button>
            {fileName ? (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                <Badge tone="blue" ><span dir="ltr">{fileName}</span></Badge>
                {totalPages ? <Badge tone="emerald">{totalPages} صفحة</Badge> : null}
                {sizeKb ? <Badge tone="slate">{sizeKb} KB</Badge> : null}
              </div>
            ) : null}
            {busy ? <p className="muted text-[10px]">جارٍ المعالجة…</p> : null}
          </div>
          {message ? (
            <p className={`mt-2 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${message.tone === "ok" ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"}`}>
              {message.text}
            </p>
          ) : null}
        </Card>

        <Card
          title="نطاقات التقسيم"
          subtitle="تأكد من عدم تداخل النطاقات أو فقد أي صفحة قبل الحفظ"
          icon="split"
          action={
            <div className="flex items-center gap-1">
              {[2, 3, 4].map((parts) => (
                <button key={parts} type="button" onClick={() => autoSplit(parts)} className="btn btn-ghost btn-xs" disabled={!totalPages}>
                  {parts} أجزاء
                </button>
              ))}
            </div>
          }
        >
          <div className="space-y-2">
            {ranges.map((range, index) => {
              const pages = Math.max(0, range.toPage - range.fromPage + 1);
              return (
                <div key={index} className="grid grid-cols-2 items-end gap-2 rounded-xl p-2 sm:grid-cols-12" style={{ background: "var(--soft)" }}>
                  <label className="block sm:col-span-4">
                    <span className="label">اسم الجزء</span>
                    <input value={range.label} onChange={(event) => updateRange(index, { label: event.target.value })} className="input h-8 text-xs" />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="label">من صفحة</span>
                    <input type="number" min={1} value={range.fromPage} onChange={(event) => updateRange(index, { fromPage: Number(event.target.value) })} className="input h-8 text-xs" />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="label">إلى صفحة</span>
                    <input type="number" min={1} value={range.toPage} onChange={(event) => updateRange(index, { toPage: Number(event.target.value) })} className="input h-8 text-xs" />
                  </label>
                  <div className="sm:col-span-2">
                    <span className="label">عدد الصفحات</span>
                    <div className="flex h-8 items-center rounded-lg px-2 text-[11px] font-black" style={{ background: "var(--surface)" }}>{pages}</div>
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-1">
                    <button type="button" className="btn btn-ghost btn-xs h-8" onClick={() => setPreviewPage(Math.min(totalPages || range.fromPage, range.fromPage))}>
                      <Icon name="eye" size={12} />
                    </button>
                    <button type="button" className="btn btn-danger btn-xs h-8" onClick={() => setRanges((prev) => prev.filter((_, i) => i !== index))}>
                      <Icon name="trash" size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button type="button" onClick={() => setRanges((prev) => [...prev, { label: `الجزء ${prev.length + 1}`, fromPage: (prev.at(-1)?.toPage ?? 0) + 1, toPage: totalPages || 1 }])} className="btn btn-ghost btn-xs mt-2 w-full">
            <Icon name="plus" size={13} /> إضافة جزء
          </button>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={downloadZip} className="btn btn-primary" disabled={busy || !file || !validation.ok}>
              <Icon name="download" size={15} /> تقسيم وتنزيل ZIP
            </button>
            <span className={`badge ${validation.ok ? "badge-emerald" : "badge-rose"}`}>
              {validation.ok ? "النطاقات سليمة" : "توجد أخطاء"}
            </span>
            {validation.uncovered.length ? <span className="badge badge-amber">{validation.uncovered.length} صفحة غير مغطاة</span> : null}
          </div>
          {validation.errors.length ? (
            <ul className="mt-2 space-y-1">
              {validation.errors.map((error) => (
                <li key={error} className="text-[11px] font-bold text-rose-500">• {error}</li>
              ))}
            </ul>
          ) : null}
        </Card>

        <Card title="معاينة الملف" subtitle="عارض داخلي — تنقل بين الصفحات بدون فتح برامج خارجية" icon="eye">
          {fileUrl ? (
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <button type="button" className="btn btn-ghost btn-xs" onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}><Icon name="chevronLeft" size={12} /></button>
                <input type="number" min={1} max={totalPages || undefined} value={previewPage} onChange={(event) => setPreviewPage(Number(event.target.value) || 1)} className="input h-8 w-16 text-center text-xs" />
                <span className="muted text-[11px]">من {totalPages || "؟"}</span>
                <button type="button" className="btn btn-ghost btn-xs" onClick={() => setPreviewPage((p) => Math.min(totalPages || p + 1, p + 1))}><Icon name="chevronLeft" size={12} className="rotate-180" /></button>
                <div className="mr-auto flex items-center gap-1">
                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}>−</button>
                  <span className="muted text-[11px]">{Math.round(zoom * 100)}%</span>
                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => setZoom((z) => Math.min(1.8, z + 0.15))}>+</button>
                  <a href={fileUrl} target="_blank" rel="noreferrer" className="btn btn-ghost btn-xs"><Icon name="eye" size={12} /> نافذة</a>
                </div>
              </div>
              <div className="overflow-hidden rounded-xl border" style={{ borderColor: "var(--line)", height: 420 }}>
                <iframe
                  title="معاينة PDF"
                  src={`${fileUrl}#page=${previewPage}&zoom=page-width`}
                  className="h-full w-full"
                  style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
                />
              </div>
            </div>
          ) : (
            <div className="flex h-40 flex-col items-center justify-center gap-1 rounded-xl border border-dashed hairline">
              <Icon name="file" size={22} className="muted" />
              <p className="muted text-[11px]">اختر ملف PDF لعرض المعاينة</p>
            </div>
          )}
        </Card>
      </div>

      <div className="space-y-4">
        <Card title="حفظ الأجزاء في المكتبة" subtitle="اربط الأجزاء بكتاب ليظهر في المكتبة وسلة الطالب" icon="layers">
          <form action={saveSplitToBook} className="space-y-2.5">
            <input type="hidden" name="segments" value={segmentsJson} />
            <input type="hidden" name="fileName" value={fileName || "document.pdf"} />
            <input type="hidden" name="totalPages" value={totalPages} />
            <label className="block">
              <span className="label">الكتاب المستهدف</span>
              <select name="bookId" value={bookId} onChange={(event) => setBookId(event.target.value)} className="select" required>
                <option value="">اختر الكتاب</option>
                {books.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}
              </select>
            </label>
            <p className="muted text-[10px] leading-5">
              سيتم استبدال أجزاء الكتاب الحالية بنطاقات التقسيم الجديدة، مع الاحتفاظ بسجل الملف وإصداراته.
            </p>
            <button type="submit" className="btn btn-navy w-full" disabled={!fileName || !validation.ok || !bookId}>
              <Icon name="check" size={15} /> حفظ الأجزاء
            </button>
          </form>
        </Card>

        <Card title="الخطوات الموصى بها" icon="shield">
          <ol className="muted space-y-2 text-[11px] leading-6">
            {[
              "استورد الملف وتأكد من عدد الصفحات الظاهر.",
              "استخدم التقسيم التلقائي كبداية ثم عدّل النطاقات.",
              "راجع معاينة كل جزء قبل الحفظ.",
              "نزّل ZIP كنسخة منفصلة واحفظ الأصل دون تعديل.",
              "احفظ الأجزاء في الكتاب لاستخدامها في السلة والطباعة.",
            ].map((step, index) => (
              <li key={step} className="flex items-start gap-2">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-royal/10 text-[10px] font-black text-royal">{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
