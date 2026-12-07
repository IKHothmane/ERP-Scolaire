import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applyPendingRestore } from './backup-core.js';
import './mode.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const dataDir = process.env.ERP_DATA_DIR || path.join(root, 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const dbFile = process.env.ERP_DB || path.join(dataDir, 'erp.sqlite');
applyPendingRestore(dataDir, dbFile); // restauration demandée depuis l'interface : appliquée avant l'ouverture de la base
export const db = new DatabaseSync(dbFile);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS school (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL, name_ar TEXT, city TEXT, address TEXT, phone TEXT, email TEXT,
  ice TEXT, currency TEXT DEFAULT 'MAD', academie TEXT, direction_provinciale TEXT
);
CREATE TABLE IF NOT EXISTS years (
  id INTEGER PRIMARY KEY, label TEXT NOT NULL UNIQUE, start_date TEXT, end_date TEXT, current INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS levels (
  id INTEGER PRIMARY KEY, cycle TEXT NOT NULL CHECK (cycle IN ('primaire','college','lycee')),
  code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, name_ar TEXT, position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, name_ar TEXT
);
CREATE TABLE IF NOT EXISTS level_subjects (
  level_id INTEGER NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  track TEXT NOT NULL DEFAULT '',
  coef REAL NOT NULL DEFAULT 1, hours_week REAL DEFAULT 2,
  PRIMARY KEY (level_id, subject_id, track)
);
CREATE TABLE IF NOT EXISTS teachers (
  id INTEGER PRIMARY KEY, first_name TEXT NOT NULL, last_name TEXT NOT NULL, cin TEXT,
  phone TEXT, email TEXT, subject_id INTEGER REFERENCES subjects(id), hire_date TEXT,
  active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY, first_name TEXT NOT NULL, last_name TEXT NOT NULL, cin TEXT,
  position TEXT, phone TEXT, email TEXT, hire_date TEXT, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY, year_id INTEGER NOT NULL REFERENCES years(id),
  level_id INTEGER NOT NULL REFERENCES levels(id), name TEXT NOT NULL, track TEXT DEFAULT '',
  main_teacher_id INTEGER REFERENCES teachers(id), room TEXT, capacity INTEGER DEFAULT 30,
  UNIQUE (year_id, name)
);
CREATE TABLE IF NOT EXISTS class_subjects (
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_id INTEGER REFERENCES teachers(id),
  PRIMARY KEY (class_id, subject_id)
);
CREATE TABLE IF NOT EXISTS parents (
  id INTEGER PRIMARY KEY, first_name TEXT NOT NULL, last_name TEXT NOT NULL, cin TEXT,
  phone TEXT, email TEXT, job TEXT, address TEXT
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY, massar TEXT UNIQUE, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
  first_name_ar TEXT, last_name_ar TEXT, gender TEXT CHECK (gender IN ('M','F')),
  birth_date TEXT, birth_place TEXT, address TEXT, class_id INTEGER REFERENCES classes(id),
  status TEXT NOT NULL DEFAULT 'inscrit' CHECK (status IN ('preinscrit','inscrit','radie','diplome')),
  enrolled_on TEXT, notes TEXT
);
CREATE TABLE IF NOT EXISTS student_parents (
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  parent_id INTEGER NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  relation TEXT DEFAULT 'parent', PRIMARY KEY (student_id, parent_id)
);
CREATE TABLE IF NOT EXISTS timetable (
  id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id), teacher_id INTEGER REFERENCES teachers(id),
  day INTEGER NOT NULL CHECK (day BETWEEN 1 AND 6), start_time TEXT NOT NULL, end_time TEXT NOT NULL, room TEXT
);
CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  date TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('absence','retard')),
  minutes INTEGER, justified INTEGER DEFAULT 0, reason TEXT, subject_id INTEGER REFERENCES subjects(id),
  recorded_by INTEGER
);
CREATE INDEX IF NOT EXISTS idx_att_student ON attendance(student_id, date);
CREATE TABLE IF NOT EXISTS assessments (
  id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id), semester INTEGER NOT NULL CHECK (semester IN (1,2)),
  kind TEXT NOT NULL DEFAULT 'controle', title TEXT NOT NULL, date TEXT,
  max_score REAL NOT NULL DEFAULT 20, weight REAL NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS grades (
  assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  value REAL, absent INTEGER DEFAULT 0, PRIMARY KEY (assessment_id, student_id)
);
CREATE TABLE IF NOT EXISTS fee_plans (
  id INTEGER PRIMARY KEY, level_id INTEGER NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
  label TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('inscription','scolarite','transport','cantine','assurance','autre')),
  amount REAL NOT NULL, months INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY, number TEXT UNIQUE, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  label TEXT NOT NULL, kind TEXT, issue_date TEXT, due_date TEXT, amount REAL NOT NULL,
  discount REAL NOT NULL DEFAULT 0, cancelled INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY, invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  amount REAL NOT NULL CHECK (amount > 0), method TEXT NOT NULL DEFAULT 'especes'
    CHECK (method IN ('especes','cheque','virement','carte','autre')),
  paid_on TEXT NOT NULL, reference TEXT, recorded_by INTEGER
);
CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, author TEXT, isbn TEXT, category TEXT, copies INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS loans (
  id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES students(id), teacher_id INTEGER REFERENCES teachers(id),
  loaned_on TEXT NOT NULL, due_on TEXT NOT NULL, returned_on TEXT
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT, audience TEXT NOT NULL DEFAULT 'tous',
  created_on TEXT NOT NULL, author_id INTEGER
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','directeur','secretaire','comptable','enseignant','parent','eleve')),
  password_hash TEXT NOT NULL, ref_id INTEGER, locale TEXT DEFAULT 'fr', active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL DEFAULT (datetime('now')), user_id INTEGER,
  action TEXT NOT NULL, entity TEXT, entity_id INTEGER, detail TEXT
);
`);

/** Transaction helper (imbriquable via SAVEPOINT). */
let depth = 0;
export function tx(fn) {
  const name = `sp${depth}`;
  db.exec(depth === 0 ? 'BEGIN' : `SAVEPOINT ${name}`);
  depth++;
  try {
    const r = fn();
    depth--;
    db.exec(depth === 0 ? 'COMMIT' : `RELEASE ${name}`);
    return r;
  } catch (e) {
    depth--;
    db.exec(depth === 0 ? 'ROLLBACK' : `ROLLBACK TO ${name}; RELEASE ${name}`);
    throw e;
  }
}
