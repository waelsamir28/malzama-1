import { db } from "@/db";
import { grades, inventoryItems, settings, stages, subjects } from "@/db/schema";
import { eq } from "drizzle-orm";

let seedPromise: Promise<void> | null = null;

export async function ensureSettings() {
  const rows = await db.select().from(settings).limit(1);
  if (rows.length) return rows[0];
  const inserted = await db.insert(settings).values({}).returning();
  return inserted[0];
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed().catch((error) => {
      seedPromise = null;
      console.error("MALZAMA seed failed", error);
    });
  }
  return seedPromise;
}

/**
 * البذور الوحيدة المسموحة: الهيكل التعليمي (مراحل/صفوف/مواد)
 * وثلاثة أصناف مخزون (الغلاف، سلك التكعيب، الورق).
 * لا كتب ولا طلبات ولا فواتير ولا مدرسين ولا عملاء — المستخدم يبدأ نظيفًا.
 */
async function seed() {
  const existing = await db.select({ id: stages.id }).from(stages).limit(1);
  if (existing.length) {
    await ensureSettings();
    return;
  }

  const stageRows = await db
    .insert(stages)
    .values([
      { name: "المرحلة الابتدائية", description: "من الصف الأول إلى السادس الابتدائي", color: "#2563EB", orderIndex: 1 },
      { name: "المرحلة الإعدادية", description: "الصفوف الإعدادية الثلاثة", color: "#7C3AED", orderIndex: 2 },
      { name: "المرحلة الثانوية", description: "الثانوية العامة وما يعادلها", color: "#F59E0B", orderIndex: 3 },
    ])
    .returning();

  const gradePlan: Record<string, string[]> = {
    "المرحلة الابتدائية": ["الأول الابتدائي", "الثاني الابتدائي", "الثالث الابتدائي", "الرابع الابتدائي", "الخامس الابتدائي", "السادس الابتدائي"],
    "المرحلة الإعدادية": ["الأول الإعدادي", "الثاني الإعدادي", "الثالث الإعدادي"],
    "المرحلة الثانوية": ["الأول الثانوي", "الثاني الثانوي", "الثالث الثانوي"],
  };

  const gradeRows: { id: number; name: string }[] = [];
  for (const stage of stageRows) {
    const names = gradePlan[stage.name] ?? [];
    const inserted = await db
      .insert(grades)
      .values(names.map((name, index) => ({ stageId: stage.id, name, orderIndex: index + 1 })))
      .returning();
    inserted.forEach((g) => gradeRows.push({ id: g.id, name: g.name }));
  }

  const subjectNames = ["اللغة العربية", "الرياضيات", "العلوم", "اللغة الإنجليزية", "الدراسات الاجتماعية"];
  for (const grade of gradeRows) {
    await db.insert(subjects).values(subjectNames.map((name) => ({ gradeId: grade.id, name })));
  }

  // ثلاثة أصناف المخزون فقط — البداية بصفر (الكميات الحقيقية يسجّلها المستخدم).
  await db.insert(inventoryItems).values([
    { name: "الغلاف", category: "cover", unit: "ورقة", quantity: 0, reorderLevel: 0, unitCost: 0 },
    { name: "سلك التكعيب", category: "spiral", unit: "شريط", quantity: 0, reorderLevel: 0, unitCost: 0 },
    { name: "الورق", category: "paper", unit: "رزمة", quantity: 0, reorderLevel: 0, unitCost: 0 },
  ]);

  await ensureSettings();
}

/** مساعدة صغيرة تُستخدم عند تعديل إعداد افتراضي. */
export async function setSetting<K extends keyof typeof settings.$inferInsert>(key: K, value: (typeof settings.$inferInsert)[K]) {
  const row = await ensureSettings();
  await db.update(settings).set({ [key]: value } as never).where(eq(settings.id, row.id));
}
