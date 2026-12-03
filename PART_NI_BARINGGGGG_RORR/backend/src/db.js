import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, "../data");
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, "member3.sqlite"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trainee_id TEXT NOT NULL,
  trainee_name TEXT NOT NULL,
  attendance_date TEXT NOT NULL,
  time_in TEXT,
  time_out TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(trainee_id, attendance_date)
);

CREATE TABLE IF NOT EXISTS evaluations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trainee_id TEXT NOT NULL,
  trainee_name TEXT NOT NULL,
  supervisor_name TEXT NOT NULL,
  punctuality INTEGER NOT NULL CHECK(punctuality BETWEEN 1 AND 5),
  work_quality INTEGER NOT NULL CHECK(work_quality BETWEEN 1 AND 5),
  teamwork INTEGER NOT NULL CHECK(teamwork BETWEEN 1 AND 5),
  communication INTEGER NOT NULL CHECK(communication BETWEEN 1 AND 5),
  initiative INTEGER NOT NULL CHECK(initiative BETWEEN 1 AND 5),
  comments TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

export default db;
