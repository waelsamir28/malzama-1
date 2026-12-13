import type { Database } from "better-sqlite3";
import { MIGRATION_SQL } from "./migrations";

/**
 * ينشئ جداول قاعدة البيانات عند أول تشغيل (SQLite مدمج داخل التطبيق).
 * الملف مضمّن كنص داخل الحزمة حتى يعمل بدون أي ملفات خارجية.
 */
export function applyMigrations(sqlite: Database): void {
  const existing = sqlite
    .prepare("select name from sqlite_master where type = 'table' and name = 'stages'")
    .get();
  if (existing) return;
  sqlite.exec(MIGRATION_SQL);
}
