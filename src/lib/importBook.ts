import fs from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { db } from "@/db";
import { activities, bookParts, books, settings } from "@/db/schema";
import { ensureSettings } from "@/db/seed";
import { validateRanges } from "@/lib/pricing";
import { eq } from "drizzle-orm";

/** مجلد تخزين ملفات PDF المستوردة (data/files) — خارج قاعدة البيانات. */
export function filesDir(): string {
  const dir = path.join(process.cwd(), "data", "files");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function safeFileName(name: string): string {
  const base = path.basename(name).replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(-80) || "file.pdf";
  return `${Date.now()}_${base}`;
}

export interface ImportPart {
  title: string;
  from: number;
  to: number;
}

export interface ImportBookInput {
  title: string;
  parts: ImportPart[];
  gradeId?: number | null;
  subjectId?: number | null;
  description?: string | null;
  price?: number;
  /** رفع من النافذة المنبثقة */
  sourceBuffer?: Buffer;
  sourceFileName?: string;
  coverBuffer?: Buffer;
  coverFileName?: string;
  /** استيراد من مجلد المراقبة (نسخ الملف إلى data/files) */
  sourcePath?: string;
}

/** عدد صفحات PDF عبر pdf-lib (الخادم هو المرجع — لا نثق بالمتصفح). */
export async function countPdfPages(bytes: Buffer): Promise<number> {
  const doc = await PDFDocument.load(new Uint8Array(bytes), { ignoreEncryption: true, updateMetadata: false });
  return doc.getPageCount();
}

/**
 * إنشاء كتاب مستورد: يحفظ الملفات في data/files ثم ينشئ الكتاب وأجزاءه.
 * يعيد { error } عند فشل التحقق أو { bookId } عند النجاح.
 */
export async function createImportedBook(input: ImportBookInput): Promise<{ bookId: number } | { error: string }> {
  const title = input.title.trim();
  if (!title) return { error: "اسم الكتاب مطلوب." };

  // تحديد عدد الصفحات من الملف نفسه
  let pages = 0;
  if (input.sourceBuffer) {
    try {
      pages = await countPdfPages(input.sourceBuffer);
    } catch {
      return { error: "تعذر قراءة ملف PDF — تأكد أن الملف سليم وغير محمي بكلمة مرور." };
    }
  } else if (input.sourcePath) {
    try {
      pages = await countPdfPages(fs.readFileSync(input.sourcePath));
    } catch {
      return { error: "تعذر قراءة ملف PDF من مجلد المراقبة." };
    }
  } else {
    return { error: "ملف PDF مطلوب." };
  }
  if (pages < 1) return { error: "الملف لا يحتوي على صفحات." };

  const validation = validateRanges(
    input.parts.map((part) => ({ fromPage: part.from, toPage: part.to })),
    pages,
  );
  if (!validation.ok) return { error: validation.errors.join(" · ") };
  if (validation.uncovered.length) {
    return { error: `التقسيم لا يغطي الملف بالكامل — صفحات غير مغطاة: ${validation.uncovered.slice(0, 8).join("، ")}${validation.uncovered.length > 8 ? "..." : ""}` };
  }

  // حفظ الملفات
  const dir = filesDir();
  let sourceFile: string | null = null;
  let coverFile: string | null = null;
  try {
    if (input.sourceBuffer && input.sourceFileName) {
      sourceFile = safeFileName(input.sourceFileName);
      fs.writeFileSync(path.join(dir, sourceFile), input.sourceBuffer);
    } else if (input.sourcePath) {
      sourceFile = safeFileName(path.basename(input.sourcePath));
      fs.copyFileSync(input.sourcePath, path.join(dir, sourceFile));
    }
    if (input.coverBuffer && input.coverFileName) {
      coverFile = safeFileName(input.coverFileName);
      fs.writeFileSync(path.join(dir, coverFile), input.coverBuffer);
    }
  } catch (error) {
    console.error("MALZAMA import file save failed", error);
    return { error: "تعذر حفظ ملف الكتاب على القرص." };
  }

  const [book] = await db
    .insert(books)
    .values({
      title,
      pages,
      price: Math.max(0, input.price ?? 0),
      status: "available",
      gradeId: input.gradeId ?? null,
      subjectId: input.subjectId ?? null,
      description: input.description?.trim() || null,
      sourceFile,
      coverFile,
    })
    .returning();

  for (let i = 0; i < input.parts.length; i += 1) {
    const part = input.parts[i];
    await db.insert(bookParts).values({
      bookId: book.id,
      partNumber: i + 1,
      title: part.title.trim() || `الجزء ${i + 1}`,
      fromPage: part.from,
      toPage: part.to,
      pages: part.to - part.from + 1,
      price: 0,
    });
  }

  await db.insert(activities).values({ type: "book", message: `تم استيراد كتاب PDF: ${title}` });
  return { bookId: book.id };
}

/** تقسيم تلقائي متساوي لعدد الأجزاء المطلوب (يستخدمه مجلد المراقبة). */
export function splitEvenly(pages: number, partsCount: number): ImportPart[] {
  const count = Math.min(20, Math.max(1, Math.ceil(partsCount)));
  const size = Math.ceil(pages / count);
  const parts: ImportPart[] = [];
  for (let i = 0; i < count; i += 1) {
    const from = i * size + 1;
    const to = Math.min(pages, (i + 1) * size);
    if (from > to) break;
    parts.push({ title: `الجزء ${i + 1}`, from, to });
  }
  return parts;
}

/** قائمة ملفات PDF داخل مجلد المراقبة (إن وُجد). */
export async function listWatchFolder(): Promise<{ name: string; path: string; size: number; mtime: number }[]> {
  const row = await ensureSettings();
  const folder = row.watchFolder?.trim();
  if (!folder || !fs.existsSync(folder)) return [];
  const entries = fs.readdirSync(folder, { withFileTypes: true });
  const files: { name: string; path: string; size: number; mtime: number }[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.toLowerCase().endsWith(".pdf")) continue;
    try {
      const full = path.join(folder, entry.name);
      const stat = fs.statSync(full);
      files.push({ name: entry.name, path: full, size: stat.size, mtime: stat.mtimeMs });
      if (files.length >= 200) break;
    } catch {
      /* ملف اختفى أثناء القراءة — تجاهل */
    }
  }
  return files.sort((a, b) => b.mtime - a.mtime);
}

/** التحقق أن المسار داخل مجلد المراقبة فعلًا (منع الخروج عن المجلد). */
export function isInsideWatchFolder(filePath: string, folder: string): boolean {
  const resolvedFile = path.resolve(filePath);
  const resolvedFolder = path.resolve(folder);
  return resolvedFile === resolvedFolder || resolvedFile.startsWith(resolvedFolder + path.sep);
}

export async function getWatchFolderSetting(): Promise<string | null> {
  const row = await ensureSettings();
  return row.watchFolder?.trim() || null;
}

export async function getBookById(id: number) {
  const rows = await db.select().from(books).where(eq(books.id, id)).limit(1);
  return rows[0] ?? null;
}
