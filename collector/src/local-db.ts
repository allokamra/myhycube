import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { config } from "./config.js";

const dbPath = config.sqlite.path;
mkdirSync(dirname(dbPath), { recursive: true });

const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("busy_timeout = 5000");

db.exec(`
  CREATE TABLE IF NOT EXISTS readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recorded_at TEXT NOT NULL,
    data TEXT NOT NULL,
    synced INTEGER DEFAULT 0,
    synced_at TEXT
  );

  CREATE TABLE IF NOT EXISTS day_readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recorded_at TEXT NOT NULL,
    data TEXT NOT NULL,
    synced INTEGER DEFAULT 0,
    synced_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_readings_synced ON readings (synced);
  CREATE INDEX IF NOT EXISTS idx_day_readings_synced ON day_readings (synced);
`);

const insertReading = db.prepare(
  "INSERT INTO readings (recorded_at, data) VALUES (?, ?)",
);

const insertDayReading = db.prepare(
  "INSERT INTO day_readings (recorded_at, data) VALUES (?, ?)",
);

const getUnsyncedReadings = db.prepare(
  "SELECT id, recorded_at, data FROM readings WHERE synced = 0 ORDER BY id LIMIT ?",
);

const getUnsyncedDayReadings = db.prepare(
  "SELECT id, recorded_at, data FROM day_readings WHERE synced = 0 ORDER BY id LIMIT ?",
);

const markReadingsSynced = db.prepare(
  "UPDATE readings SET synced = 1, synced_at = ? WHERE id = ?",
);

const markDayReadingsSynced = db.prepare(
  "UPDATE day_readings SET synced = 1, synced_at = ? WHERE id = ?",
);

export interface LocalRow {
  id: number;
  recorded_at: string;
  data: string;
}

export function saveReading(recordedAt: string, data: object): void {
  insertReading.run(recordedAt, JSON.stringify(data));
}

export function saveDayReading(recordedAt: string, data: object): void {
  insertDayReading.run(recordedAt, JSON.stringify(data));
}

export function getUnsyncedReadingsBatch(limit: number): LocalRow[] {
  return getUnsyncedReadings.all(limit) as LocalRow[];
}

export function getUnsyncedDayReadingsBatch(limit: number): LocalRow[] {
  return getUnsyncedDayReadings.all(limit) as LocalRow[];
}

export function markReadingSynced(id: number): void {
  markReadingsSynced.run(new Date().toISOString(), id);
}

export function markDayReadingSynced(id: number): void {
  markDayReadingsSynced.run(new Date().toISOString(), id);
}

export function close(): void {
  db.close();
}
