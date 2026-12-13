import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { applyMigrations } from "./migrate";

/**
 * قاعدة بيانات SQLite مدمجة (ملف واحد).
 * - في تطبيق سطح المكتب يمرّر Electron مسار الملف عبر MALZAMA_DB_PATH
 *   داخل مجلد بيانات المستخدم.
 * - في التطوير يُنشأ الملف داخل ./data/malzama.db
 */
function resolveDbPath(): string {
  const fromEnv = process.env.MALZAMA_DB_PATH?.trim();
  if (fromEnv) return fromEnv;
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "malzama.db");
}

function openDatabase(): Database.Database {
  const dbPath = resolveDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  applyMigrations(sqlite);
  return sqlite;
}

const globalForDb = globalThis as typeof globalThis & {
  __malzamaSqlite?: Database.Database;
};

export const sqlite = globalForDb.__malzamaSqlite ?? openDatabase();
globalForDb.__malzamaSqlite = sqlite;

export const db = drizzle(sqlite);
