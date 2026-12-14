import type { Database } from "better-sqlite3";
import { MIGRATION_SQL } from "./migrations";

/**
 * يطبّق مخطط قاعدة البيانات v2 عند أول تشغيل (SQLite مدمج داخل التطبيق).
 *
 * - قاعدة جديدة → إنشاء الجداول مباشرة.
 * - قاعدة قديمة (بيانات تجريبية من نسخ سابقة) → مسح كامل للجداول ثم
 *   إعادة إنشاء v2 — الهيكل التعليمي (مراحل/صفوف/مواد) يُعاد توليده تلقائيًا
 *   من الـ seed، بينما تُمحى الكتب والطلبات والفواتير والمخزون القديمة.
 * - الملف مضمّن كنص داخل الحزمة حتى يعمل بدون أي ملفات خارجية.
 */
export function applyMigrations(sqlite: Database): void {
  const version = Number(sqlite.pragma("user_version", { simple: true }));
  if (version >= 2) return;

  const oldLayout = sqlite
    .prepare("select name from sqlite_master where type = 'table' and name = 'settings'")
    .get();

  if (oldLayout) {
    // مسح بيانات النسخة القديمة بالكامل (الطلب من المستخدم: مسح كل البيانات).
    sqlite.pragma("foreign_keys = OFF");
    const tables = sqlite
      .prepare("select name from sqlite_master where type = 'table' and name not like 'sqlite_%'")
      .all() as { name: string }[];
    sqlite.exec("BEGIN");
    try {
      for (const table of tables) sqlite.exec(`DROP TABLE IF EXISTS "${table.name}"`);
      sqlite.exec("COMMIT");
    } catch (error) {
      sqlite.exec("ROLLBACK");
      throw error;
    }
    sqlite.pragma("foreign_keys = ON");
  }

  sqlite.exec(MIGRATION_SQL);
  sqlite.pragma("user_version = 2");
}
