import { db } from '../db.js';
import { migrate } from '../migrations.js';

db.exec(`
-- Transport
CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY, plate TEXT NOT NULL UNIQUE, kind TEXT DEFAULT 'bus', brand TEXT, seats INTEGER NOT NULL DEFAULT 30,
  insurance_until TEXT, inspection_until TEXT, gps_token TEXT, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS drivers (
  id INTEGER PRIMARY KEY, first_name TEXT NOT NULL, last_name TEXT NOT NULL, phone TEXT, license_no TEXT, license_until TEXT,
  vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS routes (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, direction TEXT NOT NULL DEFAULT 'both' CHECK (direction IN ('aller','retour','both')),
  vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL, driver_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
  start_time TEXT, monthly_fee REAL NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS route_stops (
  id INTEGER PRIMARY KEY, route_id INTEGER NOT NULL REFERENCES routes(id) ON DELETE CASCADE, name TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 1, pickup_time TEXT, lat REAL, lng REAL
);
CREATE TABLE IF NOT EXISTS transport_subs (
  id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  route_id INTEGER NOT NULL REFERENCES routes(id) ON DELETE CASCADE, stop_id INTEGER REFERENCES route_stops(id) ON DELETE SET NULL, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS gps_positions (
  id INTEGER PRIMARY KEY, vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  lat REAL NOT NULL, lng REAL NOT NULL, speed REAL, at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_gps_vehicle ON gps_positions(vehicle_id, id);

-- Discipline
CREATE TABLE IF NOT EXISTS incidents (
  id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, date TEXT NOT NULL,
  kind TEXT NOT NULL, severity INTEGER NOT NULL DEFAULT 1 CHECK (severity BETWEEN 1 AND 3), description TEXT, sanction TEXT,
  status TEXT NOT NULL DEFAULT 'ouvert' CHECK (status IN ('ouvert','traite')), parent_notified INTEGER DEFAULT 0, reported_by INTEGER
);

-- E-learning
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE, subject_id INTEGER NOT NULL REFERENCES subjects(id),
  teacher_id INTEGER REFERENCES teachers(id), title TEXT NOT NULL, description TEXT, published INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, position INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL, content TEXT, video_url TEXT
);
CREATE TABLE IF NOT EXISTS quizzes (
  id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, title TEXT NOT NULL,
  pass_percent REAL NOT NULL DEFAULT 50, published INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS quiz_questions (
  id INTEGER PRIMARY KEY, quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE, position INTEGER NOT NULL DEFAULT 1,
  text TEXT NOT NULL, options TEXT NOT NULL, correct INTEGER NOT NULL, points REAL NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INTEGER PRIMARY KEY, quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  score REAL NOT NULL, max_score REAL NOT NULL, taken_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS homework (
  id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, title TEXT NOT NULL, instructions TEXT, due_date TEXT
);
CREATE TABLE IF NOT EXISTS homework_submissions (
  id INTEGER PRIMARY KEY, homework_id INTEGER NOT NULL REFERENCES homework(id) ON DELETE CASCADE, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  content TEXT NOT NULL, submitted_on TEXT NOT NULL, grade REAL, feedback TEXT, UNIQUE (homework_id, student_id)
);

-- Messagerie
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY, channel TEXT NOT NULL CHECK (channel IN ('sms','whatsapp')), parent_id INTEGER REFERENCES parents(id) ON DELETE SET NULL,
  student_id INTEGER REFERENCES students(id) ON DELETE SET NULL, phone TEXT NOT NULL, body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed')), provider TEXT, provider_ref TEXT, error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), created_by INTEGER
);

-- Visioconference
CREATE TABLE IF NOT EXISTS meetings (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'cours', provider TEXT NOT NULL DEFAULT 'jitsi',
  url TEXT NOT NULL, starts_at TEXT NOT NULL, duration_min INTEGER DEFAULT 45, class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  host_name TEXT, notes TEXT, created_by INTEGER
);

-- Comptabilite generale
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, class INTEGER NOT NULL, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS journals (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY, journal_id INTEGER NOT NULL REFERENCES journals(id), date TEXT NOT NULL, label TEXT NOT NULL, ref TEXT,
  source_type TEXT, source_id INTEGER, created_by INTEGER, UNIQUE (source_type, source_id)
);
CREATE TABLE IF NOT EXISTS entry_lines (
  id INTEGER PRIMARY KEY, entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE, account_id INTEGER NOT NULL REFERENCES accounts(id),
  debit REAL NOT NULL DEFAULT 0 CHECK (debit >= 0), credit REAL NOT NULL DEFAULT 0 CHECK (credit >= 0), label TEXT,
  CHECK (NOT (debit > 0 AND credit > 0))
);
CREATE INDEX IF NOT EXISTS idx_lines_account ON entry_lines(account_id);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY, date TEXT NOT NULL, label TEXT NOT NULL, account_id INTEGER NOT NULL REFERENCES accounts(id), amount REAL NOT NULL CHECK (amount > 0),
  payee TEXT, method TEXT NOT NULL DEFAULT 'especes' CHECK (method IN ('especes','cheque','virement','carte','autre')), ref TEXT, entry_id INTEGER
);

-- Documents et signatures
CREATE TABLE IF NOT EXISTS signatures (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, image TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, type TEXT NOT NULL, student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
  issued_on TEXT NOT NULL, issued_by INTEGER, hash TEXT NOT NULL, label TEXT, signed INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS bulletin_acks (
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, semester INTEGER NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  signed_at TEXT NOT NULL DEFAULT (datetime('now')), ip TEXT, PRIMARY KEY (student_id, semester, user_id)
);
`);

export const MODULE_TABLES = ['bulletin_acks', 'documents', 'signatures', 'accounting_documents', 'asset_postings', 'assets', 'bank_lines', 'cash_sessions', 'bill_payments', 'supplier_bills', 'suppliers', 'fiscal_years', 'expenses', 'entry_lines', 'entries', 'journals', 'accounts', 'meeting_participants', 'meeting_files', 'meeting_notifications', 'meetings', 'messages',
  'course_files', 'lesson_views', 'quiz_starts', 'homework_submissions', 'homework', 'quiz_attempts', 'quiz_questions', 'quizzes', 'lessons', 'courses', 'incidents', 'transport_documents', 'driver_unavailability', 'vehicle_maintenance', 'transport_incidents', 'transport_trip_riders', 'transport_trips', 'gps_positions', 'transport_subs',
  'route_stops', 'routes', 'drivers', 'vehicles'];

// Tables d'origine créées ci-dessus ; les évolutions passent TOUJOURS par src/migrations.js.
export const MIGRATION_RESULT = migrate();
