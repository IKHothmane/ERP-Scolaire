// Migrations de schéma versionnées (PRAGMA user_version).
// Règles : changements ADDITIFS (nouvelles tables/colonnes/index), jamais de suppression ni de renommage destructif ;
// chaque migration s'exécute dans une transaction ; sauvegarde « avant-migration » automatique si la base contient déjà des données.
import crypto from 'node:crypto';
import { db } from './db.js';
import { makeBackup } from './backup.js';

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

export const MIGRATIONS = [
  { version: 1, name: 'base initiale (état livré au 2026-12-06)', up() { /* les tables d'origine sont créées par db.js et schema.js */ } },

  { version: 2, name: 'fondations : paramètres, séquences, inscriptions par année, séances, paiements annulables',
    up(d) {
      d.exec(`
        CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
        CREATE TABLE IF NOT EXISTS sequences (name TEXT PRIMARY KEY, value INTEGER NOT NULL);

        -- historique d'inscription : une ligne par élève et par année scolaire
        CREATE TABLE enrollments (
          id INTEGER PRIMARY KEY,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          year_id INTEGER NOT NULL REFERENCES years(id),
          class_id INTEGER NOT NULL REFERENCES classes(id),
          status TEXT NOT NULL DEFAULT 'inscrit' CHECK (status IN ('preinscrit','inscrit','radie','diplome')),
          decision TEXT CHECK (decision IS NULL OR decision IN ('admis','redouble','sorti','diplome')),
          date_in TEXT, date_out TEXT,
          UNIQUE (student_id, year_id)
        );
        CREATE INDEX idx_enr_class ON enrollments(class_id);
        INSERT INTO enrollments(student_id,year_id,class_id,status,date_in)
          SELECT s.id, c.year_id, s.class_id, s.status, s.enrolled_on FROM students s JOIN classes c ON c.id=s.class_id;

        -- students.class_id reste la classe COURANTE (compatibilité) ; ces déclencheurs gardent l'inscription de l'année de cette classe à jour
        -- et ne touchent jamais aux inscriptions des années précédentes.
        CREATE TRIGGER trg_students_enroll_ins AFTER INSERT ON students WHEN NEW.class_id IS NOT NULL
        BEGIN
          INSERT INTO enrollments(student_id,year_id,class_id,status,date_in)
            SELECT NEW.id, c.year_id, NEW.class_id, NEW.status, NEW.enrolled_on FROM classes c WHERE c.id=NEW.class_id;
        END;
        CREATE TRIGGER trg_students_enroll_upd AFTER UPDATE OF class_id, status ON students WHEN NEW.class_id IS NOT NULL
        BEGIN
          UPDATE enrollments SET class_id=NEW.class_id, status=NEW.status
            WHERE student_id=NEW.id AND year_id=(SELECT year_id FROM classes WHERE id=NEW.class_id);
          INSERT INTO enrollments(student_id,year_id,class_id,status,date_in)
            SELECT NEW.id, c.year_id, NEW.class_id, NEW.status, NEW.enrolled_on FROM classes c
            WHERE c.id=NEW.class_id AND NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id=NEW.id AND e.year_id=c.year_id);
        END;

        -- présences par séance (période 0 = appel de la journée, comportement historique)
        ALTER TABLE attendance ADD COLUMN period INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE attendance ADD COLUMN teacher_id INTEGER;
        CREATE INDEX idx_att_session ON attendance(date, period);

        -- année : début du 2e semestre (par défaut : milieu de l'année)
        ALTER TABLE years ADD COLUMN sem2_start TEXT;
        UPDATE years SET current=0 WHERE current=1
          AND id <> (SELECT id FROM years WHERE current=1 ORDER BY start_date DESC, id DESC LIMIT 1);
        CREATE UNIQUE INDEX one_current_year ON years(current) WHERE current=1;

        -- paiements : annulation par contre-passation (rien n'est effacé)
        ALTER TABLE payments ADD COLUMN voided_at TEXT;
        ALTER TABLE payments ADD COLUMN voided_by INTEGER;
        ALTER TABLE payments ADD COLUMN void_reason TEXT;
        CREATE VIEW valid_payments AS SELECT * FROM payments WHERE voided_at IS NULL;
        ALTER TABLE expenses ADD COLUMN voided_at TEXT;
      `);

      // numérotation des factures : la séquence repart du plus grand numéro existant
      const max = {};
      for (const r of d.prepare("SELECT number FROM invoices WHERE number IS NOT NULL").all()) {
        const m = /^F(\d{4})-(\d+)$/.exec(r.number);
        if (m) max[m[1]] = Math.max(max[m[1]] || 0, Number(m[2]));
      }
      for (const [y, v] of Object.entries(max)) d.prepare('INSERT INTO sequences(name,value) VALUES (?,?) ON CONFLICT(name) DO UPDATE SET value=MAX(value,excluded.value)').run(`invoice-${y}`, v);

      // jetons GPS : stockés hachés (les boîtiers existants continuent de fonctionner : ils envoient le jeton en clair, comparé au haché)
      for (const v of d.prepare("SELECT id, gps_token FROM vehicles WHERE gps_token IS NOT NULL AND length(gps_token) <> 64").all()) {
        d.prepare('UPDATE vehicles SET gps_token=? WHERE id=?').run(sha(v.gps_token), v.id);
      }
    } },
  { version: 3, name: 'mesure de présence sur les appels enregistrés', up(d) {
    d.exec(`CREATE TABLE attendance_rolls (
      class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      date TEXT NOT NULL, period INTEGER NOT NULL,
      expected INTEGER NOT NULL, absent INTEGER NOT NULL,
      PRIMARY KEY (class_id, date, period),
      CHECK (expected >= absent AND absent >= 0)
    )`);
  } },
];

export function migrate() {
  const cur = db.prepare('PRAGMA user_version').get().user_version;
  const pending = MIGRATIONS.filter((m) => m.version > cur);
  if (!pending.length) return { from: cur, to: cur, applied: [] };
  const hasData = db.prepare('SELECT 1 FROM users LIMIT 1').get() || db.prepare('SELECT 1 FROM school LIMIT 1').get() || db.prepare('SELECT 1 FROM students LIMIT 1').get();
  if (hasData) {
    try { makeBackup('avant-migration'); } catch (e) { throw new Error(`Migration annulée : sauvegarde préalable impossible (${e.message})`); }
  }
  const applied = [];
  for (const m of pending) {
    db.exec('BEGIN');
    try {
      if (process.env.NODE_ENV === 'test' && process.env.ERP_TEST_FAIL_MIGRATION === '1') throw new Error('échec simulé (test)');
      m.up(db);
      db.exec(`PRAGMA user_version = ${m.version}`);
      db.exec('COMMIT');
      applied.push(m.version);
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch { /* déjà annulée */ }
      throw new Error(`Migration ${m.version} (${m.name}) échouée, base inchangée : ${e.message}`);
    }
  }
  return { from: cur, to: pending.at(-1).version, applied };
}
