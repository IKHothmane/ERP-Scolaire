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
  { version: 4, name: 'classes archivables, préscolaire, matières (code, statut) et coefficients par année scolaire', fkOff: true, up(d) {
    d.exec("ALTER TABLE classes ADD COLUMN archived INTEGER NOT NULL DEFAULT 0");
    d.exec("ALTER TABLE classes ADD COLUMN section TEXT NOT NULL DEFAULT ''");
    d.exec("ALTER TABLE subjects ADD COLUMN code TEXT");
    d.exec("ALTER TABLE subjects ADD COLUMN archived INTEGER NOT NULL DEFAULT 0");
    d.exec("CREATE UNIQUE INDEX subjects_code_uq ON subjects(code) WHERE code IS NOT NULL AND code <> ''");
    // levels : le cycle « prescolaire » est ajouté à la contrainte CHECK (reconstruction de la table, clés étrangères suspendues)
    d.exec(`CREATE TABLE levels_new (
      id INTEGER PRIMARY KEY, cycle TEXT NOT NULL CHECK (cycle IN ('prescolaire','primaire','college','lycee')),
      code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, name_ar TEXT, position INTEGER NOT NULL
    );
    INSERT INTO levels_new(id,cycle,code,name,name_ar,position) SELECT id,cycle,code,name,name_ar,position FROM levels;
    DROP TABLE levels;
    ALTER TABLE levels_new RENAME TO levels;
    INSERT OR IGNORE INTO levels(cycle,code,name,name_ar,position) VALUES
      ('prescolaire','PS','Petite section','القسم الأول (الصغرى)',-3),
      ('prescolaire','MS','Moyenne section','القسم الثاني (المتوسطة)',-2),
      ('prescolaire','GS','Grande section','القسم الثالث (الكبرى)',-1);`);
    // level_subjects : une configuration par année scolaire (les valeurs actuelles sont conservées pour chaque année existante) + caractère obligatoire
    d.exec(`CREATE TABLE level_subjects_new (
      level_id INTEGER NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
      subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      track TEXT NOT NULL DEFAULT '',
      year_id INTEGER NOT NULL REFERENCES years(id) ON DELETE CASCADE,
      coef REAL NOT NULL DEFAULT 1, hours_week REAL DEFAULT 2, mandatory INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (level_id, subject_id, track, year_id)
    );
    INSERT INTO level_subjects_new(level_id,subject_id,track,year_id,coef,hours_week,mandatory)
      SELECT ls.level_id, ls.subject_id, ls.track, y.id, ls.coef, ls.hours_week, 1 FROM level_subjects ls CROSS JOIN years y;
    DROP TABLE level_subjects;
    ALTER TABLE level_subjects_new RENAME TO level_subjects;`);
    const bad = d.prepare('PRAGMA foreign_key_check').all();
    if (bad.length) throw new Error('intégrité référentielle rompue après reconstruction (' + bad.length + ')');
  } },
  { version: 5, name: 'emploi du temps : exceptions par date (annulation, remplacement), indisponibilités, statut et historique de publication', up(d) {
    d.exec(`
      CREATE TABLE timetable_exceptions (
        id INTEGER PRIMARY KEY, timetable_id INTEGER NOT NULL REFERENCES timetable(id) ON DELETE CASCADE, date TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('annule','remplace')), substitute_teacher_id INTEGER REFERENCES teachers(id), note TEXT,
        created_by INTEGER, created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE (timetable_id, date)
      );
      CREATE TABLE teacher_unavailability (
        id INTEGER PRIMARY KEY, teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        day INTEGER NOT NULL CHECK (day BETWEEN 1 AND 6), start_time TEXT NOT NULL, end_time TEXT NOT NULL, reason TEXT
      );
      CREATE TABLE timetable_state (
        class_id INTEGER PRIMARY KEY REFERENCES classes(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'brouillon' CHECK (status IN ('brouillon','publie','archive')), published_at TEXT, published_by INTEGER
      );
      CREATE TABLE timetable_history (
        id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        published_at TEXT NOT NULL DEFAULT (datetime('now')), published_by INTEGER, snapshot TEXT NOT NULL
      );
      INSERT INTO timetable_state(class_id,status,published_at) SELECT DISTINCT class_id,'publie',datetime('now') FROM timetable;
    `);
  } },
  { version: 6, name: 'absences : justification à trois états, auteur et cours de l\'appel, justificatifs', up(d) {
    d.exec(`
      ALTER TABLE attendance ADD COLUMN class_id INTEGER;
      ALTER TABLE attendance ADD COLUMN justification TEXT CHECK (justification IS NULL OR justification IN ('attente','justifiee','non_justifiee'));
      ALTER TABLE attendance ADD COLUMN notified_at TEXT;
      UPDATE attendance SET class_id=COALESCE(
        (SELECT e.class_id FROM enrollments e JOIN years y ON y.id=e.year_id WHERE e.student_id=attendance.student_id AND attendance.date BETWEEN y.start_date AND y.end_date LIMIT 1),
        (SELECT class_id FROM students WHERE id=attendance.student_id));
      ALTER TABLE attendance_rolls ADD COLUMN recorded_by INTEGER;
      ALTER TABLE attendance_rolls ADD COLUMN recorded_at TEXT;
      ALTER TABLE attendance_rolls ADD COLUMN subject_id INTEGER;
      ALTER TABLE attendance_rolls ADD COLUMN teacher_id INTEGER;
      ALTER TABLE attendance_rolls ADD COLUMN start_time TEXT;
      ALTER TABLE attendance_rolls ADD COLUMN end_time TEXT;
      CREATE TABLE attendance_documents (
        id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        date TEXT NOT NULL, period INTEGER NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL,
        medical INTEGER NOT NULL DEFAULT 0, data BLOB NOT NULL, uploaded_by INTEGER, uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_att_docs ON attendance_documents(student_id, date, period);
    `);
  } },
  { version: 7, name: 'notes : statut des évaluations, enseignant, dispense et appréciation', up(d) {
    d.exec(`
      ALTER TABLE assessments ADD COLUMN status TEXT NOT NULL DEFAULT 'publiee' CHECK (status IN ('brouillon','validee','publiee','archivee'));
      ALTER TABLE assessments ADD COLUMN teacher_id INTEGER;
      ALTER TABLE grades ADD COLUMN status TEXT CHECK (status IS NULL OR status IN ('notee','absent','dispense'));
      ALTER TABLE grades ADD COLUMN comment TEXT;
      UPDATE assessments SET teacher_id=(SELECT cs.teacher_id FROM class_subjects cs WHERE cs.class_id=assessments.class_id AND cs.subject_id=assessments.subject_id);
      UPDATE assessments SET status='brouillon'
        WHERE NOT EXISTS (SELECT 1 FROM grades g WHERE g.assessment_id=assessments.id AND (g.value IS NOT NULL OR g.absent=1));
    `);
  } },
  { version: 8, name: 'bulletins, publications et historique', up(d) {
    d.exec(`
      CREATE TABLE bulletin_records (
        id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id),
        year_id INTEGER NOT NULL REFERENCES years(id), semester INTEGER NOT NULL CHECK(semester IN (0,1,2)),
        class_id INTEGER NOT NULL REFERENCES classes(id),
        status TEXT NOT NULL CHECK(status IN ('brouillon','incomplet','valide','publie','archive')),
        payload TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(student_id,year_id,semester)
      );
      CREATE INDEX bulletin_class_period ON bulletin_records(class_id,year_id,semester);
      CREATE TABLE bulletin_publications (
        id INTEGER PRIMARY KEY, record_id INTEGER NOT NULL REFERENCES bulletin_records(id),
        code TEXT NOT NULL UNIQUE, payload TEXT NOT NULL, published_at TEXT NOT NULL DEFAULT (datetime('now')),
        revoked_at TEXT, reason TEXT
      );
      CREATE UNIQUE INDEX bulletin_one_active ON bulletin_publications(record_id) WHERE revoked_at IS NULL;
      CREATE TABLE bulletin_notices (
        publication_id INTEGER NOT NULL REFERENCES bulletin_publications(id),
        parent_id INTEGER NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
        read_at TEXT, ack_at TEXT, PRIMARY KEY(publication_id,parent_id)
      );
      CREATE INDEX bulletin_notice_parent ON bulletin_notices(parent_id,read_at);
    `);
  } },
  { version: 9, name: 'finances : brouillons, avoirs, remboursements, reçus, échéanciers, remises et tarifs individuels', up(d) {
    d.exec(`
      ALTER TABLE invoices ADD COLUMN draft INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE invoices ADD COLUMN credited REAL NOT NULL DEFAULT 0;
      ALTER TABLE invoices ADD COLUMN year_id INTEGER;
      ALTER TABLE invoices ADD COLUMN fee_plan_id INTEGER;
      ALTER TABLE invoices ADD COLUMN period TEXT;
      ALTER TABLE invoices ADD COLUMN created_by INTEGER;
      ALTER TABLE invoices ADD COLUMN request_key TEXT;
      ALTER TABLE invoices ADD COLUMN discount_note TEXT;
      ALTER TABLE invoices ADD COLUMN cancelled_at TEXT;
      ALTER TABLE invoices ADD COLUMN cancelled_by INTEGER;
      ALTER TABLE invoices ADD COLUMN cancel_reason TEXT;
      UPDATE invoices SET year_id=COALESCE(
        (SELECT id FROM years WHERE invoices.issue_date BETWEEN start_date AND end_date ORDER BY start_date DESC LIMIT 1),
        (SELECT id FROM years WHERE invoices.due_date BETWEEN start_date AND end_date ORDER BY start_date DESC LIMIT 1),
        (SELECT id FROM years WHERE current=1));
      ALTER TABLE payments ADD COLUMN receipt_no TEXT;
      ALTER TABLE payments ADD COLUMN request_key TEXT;
      ALTER TABLE payments ADD COLUMN void_kind TEXT;
      ALTER TABLE fee_plans ADD COLUMN category TEXT;
      ALTER TABLE fee_plans ADD COLUMN frequency TEXT;
      ALTER TABLE fee_plans ADD COLUMN bill_months TEXT;
      ALTER TABLE fee_plans ADD COLUMN due_day INTEGER;
      ALTER TABLE messages ADD COLUMN category TEXT;
      ALTER TABLE messages ADD COLUMN invoice_id INTEGER;
      CREATE TABLE refunds (
        id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE, payment_id INTEGER NOT NULL REFERENCES payments(id), amount REAL NOT NULL CHECK (amount > 0),
        method TEXT NOT NULL, reason TEXT NOT NULL, refunded_on TEXT NOT NULL, created_by INTEGER, created_at TEXT NOT NULL DEFAULT (datetime('now')), request_key TEXT UNIQUE
      );
      CREATE TABLE credit_notes (
        id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE, invoice_id INTEGER NOT NULL REFERENCES invoices(id), amount REAL NOT NULL CHECK (amount > 0),
        reason TEXT NOT NULL, issued_on TEXT NOT NULL, created_by INTEGER, request_key TEXT UNIQUE
      );
      CREATE TABLE invoice_installments (
        id INTEGER PRIMARY KEY, invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE, due_date TEXT NOT NULL, amount REAL NOT NULL CHECK (amount > 0),
        UNIQUE (invoice_id, due_date)
      );
      CREATE TABLE fee_discounts (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL CHECK (type IN ('remise','fratrie','bourse','exoneration')),
        mode TEXT NOT NULL CHECK (mode IN ('pct','fixed')), value REAL NOT NULL CHECK (value > 0), student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
        kind TEXT, min_rank INTEGER, year_id INTEGER, active INTEGER NOT NULL DEFAULT 1, created_by INTEGER, created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE student_fees (
        student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, fee_plan_id INTEGER NOT NULL REFERENCES fee_plans(id) ON DELETE CASCADE,
        amount REAL NOT NULL CHECK (amount >= 0), PRIMARY KEY (student_id, fee_plan_id)
      );
      CREATE INDEX idx_payments_invoice ON payments(invoice_id);
      CREATE INDEX idx_refunds_payment ON refunds(payment_id);
      CREATE INDEX idx_invoices_student ON invoices(student_id);
      CREATE UNIQUE INDEX invoices_plan_period_uq ON invoices(student_id, fee_plan_id, period) WHERE cancelled=0 AND fee_plan_id IS NOT NULL;
      CREATE UNIQUE INDEX invoices_request_uq ON invoices(request_key) WHERE request_key IS NOT NULL;
      CREATE UNIQUE INDEX payments_request_uq ON payments(request_key, invoice_id) WHERE request_key IS NOT NULL;

      -- les remboursements sont déduits de tous les montants encaissés
      DROP VIEW valid_payments;
      CREATE VIEW valid_payments AS SELECT p.id, p.invoice_id,
          ROUND(p.amount - COALESCE((SELECT SUM(r.amount) FROM refunds r WHERE r.payment_id=p.id),0), 2) AS amount,
          p.method, p.paid_on, p.reference, p.recorded_by, p.voided_at, p.voided_by, p.void_reason, p.receipt_no
        FROM payments p WHERE p.voided_at IS NULL;

      -- soldes calculés côté serveur (eff_due = première échéance non couverte d'un échéancier)
      CREATE VIEW invoice_balances AS
        SELECT x.*, ROUND(x.due_total - x.paid, 2) AS balance,
          COALESCE((SELECT MIN(s.due_date) FROM invoice_installments s WHERE s.invoice_id=x.id
            AND (SELECT SUM(s2.amount) FROM invoice_installments s2 WHERE s2.invoice_id=s.invoice_id AND s2.due_date<=s.due_date) > x.paid + 0.005), x.due_date) AS eff_due
        FROM (SELECT i.*, ROUND(i.amount - i.discount - i.credited, 2) AS due_total,
            ROUND(COALESCE((SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id),0), 2) AS paid
          FROM invoices i) x;
    `);
  } },
  { version: 10, name: 'finances : échéance effective après annulation d’un paiement couvert par un échéancier', up(d) {
    // la ligne 1900-01-01 (part déjà réglée) ne doit jamais devenir l'échéance affichée
    d.exec(`
      DROP VIEW invoice_balances;
      CREATE VIEW invoice_balances AS
        SELECT x.*, ROUND(x.due_total - x.paid, 2) AS balance,
          COALESCE((SELECT CASE WHEN MIN(s.due_date)='1900-01-01' THEN x.due_date ELSE MIN(s.due_date) END
            FROM invoice_installments s WHERE s.invoice_id=x.id
            AND (SELECT SUM(s2.amount) FROM invoice_installments s2 WHERE s2.invoice_id=s.invoice_id AND s2.due_date<=s.due_date) > x.paid + 0.005), x.due_date) AS eff_due
        FROM (SELECT i.*, ROUND(i.amount - i.discount - i.credited, 2) AS due_total,
            ROUND(COALESCE((SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id),0), 2) AS paid
          FROM invoices i) x;
    `);
  } },
  { version: 11, name: 'comptabilité : statuts d’écriture, exercices, fournisseurs, trésorerie, rapprochement, immobilisations, pièces', up(d) {
    d.exec(`
      ALTER TABLE entries ADD COLUMN status TEXT NOT NULL DEFAULT 'validee' CHECK (status IN ('brouillon','validee'));
      ALTER TABLE entries ADD COLUMN reversed_by INTEGER;
      ALTER TABLE entries ADD COLUMN created_at TEXT;
      ALTER TABLE entries ADD COLUMN validated_at TEXT;
      ALTER TABLE entries ADD COLUMN validated_by INTEGER;
      ALTER TABLE entries ADD COLUMN request_key TEXT;
      CREATE UNIQUE INDEX entries_request_uq ON entries(request_key) WHERE request_key IS NOT NULL;
      ALTER TABLE entry_lines ADD COLUMN student_id INTEGER;
      ALTER TABLE entry_lines ADD COLUMN supplier_id INTEGER;
      CREATE INDEX idx_lines_entry ON entry_lines(entry_id);
      ALTER TABLE journals ADD COLUMN active INTEGER NOT NULL DEFAULT 1;

      -- écritures déjà annulées par contre-passation
      UPDATE entries SET reversed_by=(SELECT r.id FROM entries r WHERE r.source_id=entries.source_id AND r.source_type=
          CASE entries.source_type WHEN 'invoice' THEN 'invoice_cancel' WHEN 'payment' THEN 'payment_void' WHEN 'expense' THEN 'expense_void' END)
        WHERE source_type IN ('invoice','payment','expense');

      -- tiers des comptes clients, pour la balance auxiliaire
      UPDATE entry_lines SET student_id=(SELECT CASE
          WHEN e.source_type IN ('invoice','invoice_cancel') THEN (SELECT i.student_id FROM invoices i WHERE i.id=e.source_id)
          WHEN e.source_type IN ('payment','payment_void') THEN (SELECT i.student_id FROM payments p JOIN invoices i ON i.id=p.invoice_id WHERE p.id=e.source_id)
          WHEN e.source_type='credit_note' THEN (SELECT i.student_id FROM credit_notes n JOIN invoices i ON i.id=n.invoice_id WHERE n.id=e.source_id)
          WHEN e.source_type='refund' THEN (SELECT i.student_id FROM refunds r JOIN payments p ON p.id=r.payment_id JOIN invoices i ON i.id=p.invoice_id WHERE r.id=e.source_id)
        END FROM entries e WHERE e.id=entry_lines.entry_id)
        WHERE account_id IN (SELECT id FROM accounts WHERE code='3421');

      CREATE TABLE fiscal_years (
        id INTEGER PRIMARY KEY, label TEXT NOT NULL UNIQUE, start_date TEXT NOT NULL, end_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'ouvert' CHECK (status IN ('ouvert','verrouille','cloture')), closed_at TEXT, closed_by INTEGER, closing_entry_id INTEGER
      );
      CREATE TABLE accounting_documents (
        id INTEGER PRIMARY KEY, entity TEXT NOT NULL CHECK (entity IN ('entry','bill','asset')), entity_id INTEGER NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL,
        size INTEGER NOT NULL, data BLOB NOT NULL, uploaded_by INTEGER, uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_acc_docs ON accounting_documents(entity, entity_id);
      CREATE TABLE suppliers (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, ice TEXT, if_number TEXT, phone TEXT, email TEXT, address TEXT, active INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE supplier_bills (
        id INTEGER PRIMARY KEY, supplier_id INTEGER REFERENCES suppliers(id), number TEXT, date TEXT NOT NULL, due_date TEXT NOT NULL, label TEXT NOT NULL, category TEXT NOT NULL,
        account_id INTEGER NOT NULL REFERENCES accounts(id), counterpart_id INTEGER NOT NULL REFERENCES accounts(id), amount REAL NOT NULL CHECK (amount > 0),
        vat_amount REAL NOT NULL DEFAULT 0, voided_at TEXT, void_reason TEXT, created_by INTEGER, request_key TEXT UNIQUE
      );
      CREATE TABLE treasury_accounts (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('banque','caisse')), account_id INTEGER NOT NULL UNIQUE REFERENCES accounts(id),
        bank_name TEXT, rib TEXT, active INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE bill_payments (
        id INTEGER PRIMARY KEY, bill_id INTEGER NOT NULL REFERENCES supplier_bills(id), amount REAL NOT NULL CHECK (amount > 0), paid_on TEXT NOT NULL,
        treasury_id INTEGER NOT NULL REFERENCES treasury_accounts(id), method TEXT NOT NULL, reference TEXT, voided_at TEXT, void_reason TEXT, created_by INTEGER, request_key TEXT UNIQUE
      );
      CREATE TABLE cash_sessions (
        id INTEGER PRIMARY KEY, treasury_id INTEGER NOT NULL REFERENCES treasury_accounts(id), opened_at TEXT NOT NULL, opened_by INTEGER, opening_counted REAL NOT NULL,
        opening_book REAL NOT NULL, closed_at TEXT, closed_by INTEGER, closing_counted REAL, closing_book REAL, difference REAL, note TEXT
      );
      CREATE UNIQUE INDEX cash_one_open ON cash_sessions(treasury_id) WHERE closed_at IS NULL;
      CREATE TABLE bank_lines (
        id INTEGER PRIMARY KEY, treasury_id INTEGER NOT NULL REFERENCES treasury_accounts(id), date TEXT NOT NULL, label TEXT NOT NULL, reference TEXT, amount REAL NOT NULL,
        hash TEXT NOT NULL, entry_line_id INTEGER UNIQUE, matched_at TEXT, matched_by INTEGER, imported_at TEXT NOT NULL DEFAULT (datetime('now')), imported_by INTEGER,
        UNIQUE (treasury_id, hash)
      );
      CREATE TABLE assets (
        id INTEGER PRIMARY KEY, label TEXT NOT NULL, category TEXT NOT NULL, reference TEXT, acquired_on TEXT NOT NULL, value REAL NOT NULL CHECK (value > 0),
        residual REAL NOT NULL DEFAULT 0, years INTEGER NOT NULL, method TEXT NOT NULL CHECK (method IN ('lineaire','degressif')), coefficient REAL,
        asset_account_id INTEGER NOT NULL REFERENCES accounts(id), created_by INTEGER, amort_account_id INTEGER, expense_account_id INTEGER,
        acquisition_entry_id INTEGER, disposed_on TEXT, disposal_price REAL, disposal_note TEXT
      );
      CREATE TABLE asset_postings (
        id INTEGER PRIMARY KEY, asset_id INTEGER NOT NULL REFERENCES assets(id), year INTEGER NOT NULL, amount REAL NOT NULL, posted_on TEXT NOT NULL,
        entry_id INTEGER, created_by INTEGER, UNIQUE (asset_id, year)
      );
    `);
  } },
  { version: 12, name: 'bibliothèque : exemplaires, réservations et circulation', up(d) {
    d.exec(`
      ALTER TABLE books ADD COLUMN publisher TEXT;
      ALTER TABLE books ADD COLUMN published_year INTEGER;
      ALTER TABLE books ADD COLUMN language TEXT;
      ALTER TABLE books ADD COLUMN cover TEXT;
      ALTER TABLE books ADD COLUMN location TEXT;
      ALTER TABLE books ADD COLUMN archived_at TEXT;
      CREATE TABLE library_categories (name TEXT PRIMARY KEY COLLATE NOCASE);
      INSERT OR IGNORE INTO library_categories SELECT DISTINCT trim(category) FROM books WHERE trim(category)<>'';
      CREATE TABLE library_copies (
        id INTEGER PRIMARY KEY AUTOINCREMENT, book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
        condition TEXT NOT NULL DEFAULT 'available' CHECK(condition IN ('available','damaged','lost')),
        archived_at TEXT
      );
      CREATE INDEX library_copy_book ON library_copies(book_id,archived_at);
      ALTER TABLE loans ADD COLUMN copy_id INTEGER REFERENCES library_copies(id);
      ALTER TABLE loans ADD COLUMN staff_id INTEGER REFERENCES staff(id);
      ALTER TABLE loans ADD COLUMN lost_on TEXT;
      ALTER TABLE loans ADD COLUMN return_condition TEXT;
      ALTER TABLE loans ADD COLUMN return_note TEXT;
      ALTER TABLE loans ADD COLUMN penalty REAL NOT NULL DEFAULT 0;
      WITH RECURSIVE stock(book_id,n) AS (
        SELECT id,max(copies,(SELECT count(*) FROM loans WHERE book_id=books.id AND returned_on IS NULL)) FROM books
        UNION ALL SELECT book_id,n-1 FROM stock WHERE n>1
      ) INSERT INTO library_copies(book_id) SELECT book_id FROM stock WHERE n>0;
      WITH open_loans AS (
        SELECT id,book_id,row_number() OVER(PARTITION BY book_id ORDER BY id) position FROM loans WHERE returned_on IS NULL
      ), numbered AS (
        SELECT id,book_id,row_number() OVER(PARTITION BY book_id ORDER BY id) position FROM library_copies
      )
      UPDATE loans SET copy_id=(SELECT c.id FROM open_loans l JOIN numbered c USING(book_id,position) WHERE l.id=loans.id)
        WHERE returned_on IS NULL;
      UPDATE books SET copies=(SELECT count(*) FROM library_copies WHERE book_id=books.id);
      CREATE UNIQUE INDEX library_one_open ON loans(copy_id) WHERE returned_on IS NULL AND copy_id IS NOT NULL;
      CREATE INDEX library_loan_book ON loans(book_id,returned_on,due_on);
      CREATE TABLE library_reservations (
        id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
        borrower_type TEXT NOT NULL CHECK(borrower_type IN ('student','teacher','staff')), borrower_id INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','ready','fulfilled','expired','cancelled')),
        copy_id INTEGER REFERENCES library_copies(id), created_at TEXT NOT NULL DEFAULT (datetime('now')),
        ready_until TEXT, closed_at TEXT
      );
      CREATE UNIQUE INDEX library_live_hold ON library_reservations(book_id,borrower_type,borrower_id) WHERE status IN ('waiting','ready');
      CREATE UNIQUE INDEX library_reserved_copy ON library_reservations(copy_id) WHERE status='ready';
      CREATE INDEX library_queue ON library_reservations(book_id,status,id);
      CREATE TABLE library_notices (
        key TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
  } },
  { version: 13, name: 'discipline : dossiers, mesures et confidentialité', up(d) {
    d.exec(`
      ALTER TABLE incidents ADD COLUMN workflow TEXT CHECK(workflow IN ('open','review','waiting','resolved','archived'));
      ALTER TABLE incidents ADD COLUMN severity_level INTEGER CHECK(severity_level BETWEEN 1 AND 4);
      ALTER TABLE incidents ADD COLUMN occurred_at TEXT;
      ALTER TABLE incidents ADD COLUMN location TEXT;
      ALTER TABLE incidents ADD COLUMN responsible_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
      ALTER TABLE incidents ADD COLUMN proposal TEXT;
      ALTER TABLE incidents ADD COLUMN attendance_id INTEGER REFERENCES attendance(id) ON DELETE SET NULL;
      ALTER TABLE incidents ADD COLUMN created_at TEXT;
      ALTER TABLE incidents ADD COLUMN resolved_at TEXT;
      ALTER TABLE incidents ADD COLUMN archived_at TEXT;
      ALTER TABLE incidents ADD COLUMN retain_until TEXT;
      CREATE TABLE discipline_students (
        incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES students(id), class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
        PRIMARY KEY(incident_id,student_id)
      );
      INSERT INTO discipline_students SELECT i.id,i.student_id,COALESCE(
        (SELECT e.class_id FROM enrollments e JOIN years y ON y.id=e.year_id
          WHERE e.student_id=i.student_id AND i.date BETWEEN y.start_date AND y.end_date ORDER BY y.start_date DESC LIMIT 1),
        (SELECT class_id FROM students WHERE id=i.student_id)) FROM incidents i;
      CREATE TRIGGER discipline_primary_student AFTER INSERT ON incidents BEGIN
        INSERT INTO discipline_students(incident_id,student_id,class_id)
        SELECT NEW.id,s.id,s.class_id FROM students s WHERE s.id=NEW.student_id;
      END;
      CREATE INDEX discipline_student_lookup ON discipline_students(student_id,incident_id);
      CREATE INDEX discipline_incident_date ON incidents(date,workflow);
      CREATE UNIQUE INDEX discipline_attendance_unique ON incidents(attendance_id) WHERE attendance_id IS NOT NULL;
      CREATE TABLE discipline_measures (
        id INTEGER PRIMARY KEY, incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES students(id), kind TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'proposed' CHECK(status IN ('proposed','approved','applied','completed','rejected')),
        starts_on TEXT, duration INTEGER, rule_reference TEXT, notes TEXT, public_note TEXT, followup TEXT,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')),
        approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL, approved_at TEXT, applied_at TEXT, completed_at TEXT,
        shared_at TEXT
      );
      CREATE INDEX discipline_measure_incident ON discipline_measures(incident_id,student_id);
      CREATE TABLE discipline_notes (
        id INTEGER PRIMARY KEY, incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
        student_id INTEGER REFERENCES students(id), kind TEXT NOT NULL CHECK(kind IN ('witness','student','parent','exchange')),
        body TEXT NOT NULL, confidential INTEGER NOT NULL DEFAULT 1,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE discipline_files (
        id INTEGER PRIMARY KEY, incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
        title TEXT NOT NULL, mime TEXT NOT NULL, content BLOB NOT NULL,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE discipline_events (
        id INTEGER PRIMARY KEY, incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
        actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL, action TEXT NOT NULL, detail TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
  } },
  { version: 14, name: 'transport : trajets, passagers, incidents, entretiens, documents, indisponibilités, formules d’abonnement', up(d) {
    d.exec(`
      ALTER TABLE vehicles ADD COLUMN model TEXT;
      ALTER TABLE vehicles ADD COLUMN mileage INTEGER;
      ALTER TABLE vehicles ADD COLUMN status TEXT NOT NULL DEFAULT 'disponible';
      ALTER TABLE drivers ADD COLUMN kind TEXT NOT NULL DEFAULT 'chauffeur';
      ALTER TABLE drivers ADD COLUMN license_category TEXT;
      ALTER TABLE drivers ADD COLUMN staff_id INTEGER REFERENCES staff(id) ON DELETE SET NULL;
      ALTER TABLE routes ADD COLUMN attendant_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL;
      ALTER TABLE routes ADD COLUMN days TEXT NOT NULL DEFAULT '1,2,3,4,5';
      ALTER TABLE routes ADD COLUMN aller_end TEXT;
      ALTER TABLE routes ADD COLUMN retour_start TEXT;
      ALTER TABLE routes ADD COLUMN retour_end TEXT;
      ALTER TABLE routes ADD COLUMN archived_at TEXT;
      ALTER TABLE route_stops ADD COLUMN dropoff_time TEXT;
      ALTER TABLE transport_subs ADD COLUMN formula TEXT NOT NULL DEFAULT 'aller_retour';
      ALTER TABLE transport_subs ADD COLUMN status TEXT NOT NULL DEFAULT 'actif';
      ALTER TABLE transport_subs ADD COLUMN start_date TEXT;
      ALTER TABLE transport_subs ADD COLUMN end_date TEXT;
      ALTER TABLE transport_subs ADD COLUMN fee REAL;
      ALTER TABLE transport_subs ADD COLUMN discount REAL NOT NULL DEFAULT 0;
      ALTER TABLE transport_subs ADD COLUMN discount_note TEXT;
      UPDATE transport_subs SET status='resilie' WHERE active=0;
      ALTER TABLE gps_positions ADD COLUMN trip_id INTEGER;
      CREATE TABLE transport_trips (
        id INTEGER PRIMARY KEY, route_id INTEGER NOT NULL REFERENCES routes(id), direction TEXT NOT NULL CHECK (direction IN ('aller','retour')),
        date TEXT NOT NULL, vehicle_id INTEGER NOT NULL REFERENCES vehicles(id), driver_id INTEGER NOT NULL REFERENCES drivers(id),
        attendant_id INTEGER REFERENCES drivers(id), status TEXT NOT NULL DEFAULT 'en_cours' CHECK (status IN ('en_cours','termine')),
        started_at TEXT NOT NULL DEFAULT (datetime('now')), ended_at TEXT, started_by INTEGER, ended_by INTEGER, UNIQUE (route_id, direction, date)
      );
      CREATE UNIQUE INDEX transport_vehicle_live ON transport_trips(vehicle_id) WHERE status='en_cours';
      CREATE UNIQUE INDEX transport_driver_live ON transport_trips(driver_id) WHERE status='en_cours';
      CREATE TABLE transport_trip_riders (
        id INTEGER PRIMARY KEY, trip_id INTEGER NOT NULL REFERENCES transport_trips(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, stop_id INTEGER, stop_name TEXT, position INTEGER,
        status TEXT NOT NULL DEFAULT 'attendu' CHECK (status IN ('attendu','a_bord','depose','absent')), boarded_at TEXT, dropped_at TEXT,
        UNIQUE (trip_id, student_id)
      );
      CREATE TABLE transport_incidents (
        id INTEGER PRIMARY KEY, trip_id INTEGER REFERENCES transport_trips(id), route_id INTEGER, vehicle_id INTEGER,
        kind TEXT NOT NULL CHECK (kind IN ('incident','panne','retard')), description TEXT NOT NULL, delay_min INTEGER,
        created_by INTEGER, created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE vehicle_maintenance (
        id INTEGER PRIMARY KEY, vehicle_id INTEGER NOT NULL REFERENCES vehicles(id),
        kind TEXT NOT NULL CHECK (kind IN ('entretien','reparation','carburant','assurance','autre')), label TEXT NOT NULL,
        planned_on TEXT, done_on TEXT, cost REAL NOT NULL DEFAULT 0 CHECK (cost >= 0), mileage INTEGER, created_by INTEGER,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE transport_documents (
        id INTEGER PRIMARY KEY, entity TEXT NOT NULL CHECK (entity IN ('vehicle','driver')), entity_id INTEGER NOT NULL, label TEXT NOT NULL,
        expires_on TEXT, name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, data BLOB NOT NULL, uploaded_by INTEGER,
        uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE driver_unavailability (
        id INTEGER PRIMARY KEY, driver_id INTEGER NOT NULL REFERENCES drivers(id) ON DELETE CASCADE, date_from TEXT NOT NULL, date_to TEXT NOT NULL,
        reason TEXT, replacement_id INTEGER REFERENCES drivers(id) ON DELETE SET NULL, created_by INTEGER
      );
    `);
  } },
  { version: 16, name: 'documents : fichier émis conservé et révocation', up(d) {
    d.exec(`
      ALTER TABLE documents ADD COLUMN pdf BLOB;
      ALTER TABLE documents ADD COLUMN revoked_at TEXT;
      ALTER TABLE documents ADD COLUMN revoked_by INTEGER;
      ALTER TABLE documents ADD COLUMN revoke_reason TEXT;
    `);
  } },
  { version: 17, name: 'messagerie : modèles, statuts complémentaires et anti-doublon', up(d) {
    d.exec(`
      ALTER TABLE messages ADD COLUMN state TEXT;
      ALTER TABLE messages ADD COLUMN recipient TEXT;
      CREATE TABLE message_templates (id INTEGER PRIMARY KEY, key TEXT, name TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'fr', body TEXT NOT NULL, archived_at TEXT);
      CREATE TABLE message_dedup (key TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')));
      INSERT INTO message_templates(key,name,lang,body) VALUES
        ('absence','Absence','fr','Bonjour {parent}, {eleve} était absent(e) le {date}. Merci de justifier cette absence. — {ecole}'),
        ('absence','Absence','ar','مرحبا {parent}، تغيب {eleve} يوم {date}. المرجو تبرير الغياب. — {ecole}'),
        ('retard','Retard','fr','Bonjour {parent}, {eleve} est arrivé(e) en retard le {date}. — {ecole}'),
        ('retard','Retard','ar','مرحبا {parent}، تأخر {eleve} يوم {date}. — {ecole}'),
        ('impaye','Rappel de paiement','fr','Bonjour {parent}, un solde de {montant} MAD reste à régler pour {eleve}. — {ecole}'),
        ('impaye','Rappel de paiement','ar','مرحبا {parent}، يتبقى مبلغ {montant} درهم عن {eleve}. — {ecole}'),
        ('echeance','Rappel avant échéance','fr','Bonjour {parent}, un paiement de {montant} MAD pour {eleve} arrive à échéance le {date}. — {ecole}'),
        ('echeance','Rappel avant échéance','ar','مرحبا {parent}، أجل أداء {montant} درهم عن {eleve} هو {date}. — {ecole}'),
        ('convocation','Convocation des parents','fr','Bonjour {parent}, merci de vous présenter à l''école au sujet de {eleve}. — {ecole}'),
        ('convocation','Convocation des parents','ar','مرحبا {parent}، المرجو الحضور إلى المؤسسة بخصوص {eleve}. — {ecole}'),
        ('reunion','Réunion','fr','Bonjour {parent}, vous êtes invité(e) à la réunion parents-enseignants. — {ecole}'),
        ('reunion','Réunion','ar','مرحبا {parent}، أنتم مدعوون لاجتماع الآباء والأساتذة. — {ecole}'),
        ('bulletin','Publication des bulletins','fr','Bonjour {parent}, le bulletin de {eleve} est disponible sur le portail. — {ecole}'),
        ('bulletin','Publication des bulletins','ar','مرحبا {parent}، بيان نقط {eleve} متاح على البوابة. — {ecole}'),
        ('info','Information générale','fr','Bonjour {parent}, information de l''établissement : — {ecole}'),
        ('info','Information générale','ar','مرحبا {parent}، إعلان من المؤسسة: — {ecole}');
    `);
  } },
  { version: 18, name: 'documents : versions, validation et empreintes des PDF', up(d) {
    d.exec(`
      ALTER TABLE documents ADD COLUMN workflow TEXT NOT NULL DEFAULT 'issued'
        CHECK(workflow IN ('draft','pending','issued','revoked','archived'));
      ALTER TABLE documents ADD COLUMN source_key TEXT;
      ALTER TABLE documents ADD COLUMN staff_id INTEGER REFERENCES staff(id) ON DELETE SET NULL;
      ALTER TABLE documents ADD COLUMN year_id INTEGER REFERENCES years(id) ON DELETE SET NULL;
      ALTER TABLE documents ADD COLUMN class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL;
      ALTER TABLE documents ADD COLUMN version_of INTEGER REFERENCES documents(id) ON DELETE SET NULL;
      ALTER TABLE documents ADD COLUMN snapshot TEXT;
      ALTER TABLE documents ADD COLUMN pdf_hash TEXT;
      ALTER TABLE documents ADD COLUMN signed_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
      ALTER TABLE documents ADD COLUMN signed_at TEXT;
      ALTER TABLE documents ADD COLUMN shared_at TEXT;
      ALTER TABLE documents ADD COLUMN created_at TEXT;
      CREATE UNIQUE INDEX documents_source_key ON documents(source_key) WHERE source_key IS NOT NULL;
      CREATE INDEX documents_workflow_date ON documents(workflow,issued_on);
      CREATE TABLE document_templates (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL,
        archived_at TEXT, created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
      );
      CREATE TABLE document_signers (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE);
      INSERT INTO document_signers SELECT id FROM users WHERE active=1 AND role IN ('admin','directeur');
      UPDATE documents SET workflow='revoked' WHERE revoked_at IS NOT NULL;
      ALTER TABLE bulletin_publications ADD COLUMN pdf BLOB;
      ALTER TABLE bulletin_publications ADD COLUMN pdf_hash TEXT;
    `);
  } },
  { version: 19, name: 'e-learning : statuts, fichiers, progression, quiz chronométrés et lien avec les notes', up(d) {
    d.exec(`
      ALTER TABLE courses ADD COLUMN status TEXT NOT NULL DEFAULT 'publie';
      ALTER TABLE courses ADD COLUMN year_id INTEGER REFERENCES years(id) ON DELETE SET NULL;
      UPDATE courses SET status='brouillon' WHERE published=0;
      UPDATE courses SET year_id=(SELECT year_id FROM classes WHERE classes.id=courses.class_id);
      ALTER TABLE lessons ADD COLUMN chapter TEXT;
      ALTER TABLE homework ADD COLUMN published INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE homework ADD COLUMN allow_late INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE homework ADD COLUMN assessment_id INTEGER REFERENCES assessments(id) ON DELETE SET NULL;
      ALTER TABLE quizzes ADD COLUMN duration_min INTEGER;
      ALTER TABLE quizzes ADD COLUMN assessment_id INTEGER REFERENCES assessments(id) ON DELETE SET NULL;
      ALTER TABLE quiz_questions ADD COLUMN type TEXT NOT NULL DEFAULT 'qcm';
      ALTER TABLE quiz_attempts ADD COLUMN answers TEXT;
      ALTER TABLE quiz_attempts ADD COLUMN pending INTEGER NOT NULL DEFAULT 0;
      CREATE TABLE course_files (
        id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK(kind IN ('cover','lesson','homework','submission')), ref_id INTEGER NOT NULL,
        student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
        name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, data BLOB NOT NULL,
        uploaded_by INTEGER, uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX course_files_ref ON course_files(course_id,kind,ref_id);
      CREATE TABLE lesson_views (lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, PRIMARY KEY(lesson_id,student_id));
      CREATE TABLE quiz_starts (quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, started_at INTEGER NOT NULL, PRIMARY KEY(quiz_id,student_id));
    `);
  } },
  { version: 20, name: 'visioconférence : participants, rappels, documents et historique', up(d) {
    d.exec(`
      ALTER TABLE meetings ADD COLUMN organizer_id INTEGER;
      ALTER TABLE meetings ADD COLUMN state TEXT NOT NULL DEFAULT 'programmee';
      ALTER TABLE meetings ADD COLUMN open INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE meetings ADD COLUMN course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL;
      ALTER TABLE meetings ADD COLUMN reminder_min INTEGER;
      ALTER TABLE meetings ADD COLUMN reminder_channel TEXT;
      ALTER TABLE meetings ADD COLUMN reminded_at TEXT;
      UPDATE meetings SET organizer_id=created_by;
      CREATE TABLE meeting_participants (meeting_id INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK(kind IN ('class','student','parent','teacher','staff')), ref_id INTEGER NOT NULL, PRIMARY KEY(meeting_id,kind,ref_id));
      CREATE TABLE meeting_files (id INTEGER PRIMARY KEY, meeting_id INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
        name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, data BLOB NOT NULL, uploaded_by INTEGER, uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP);
      CREATE TABLE meeting_notifications (id INTEGER PRIMARY KEY, meeting_id INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
        type TEXT NOT NULL, channel TEXT NOT NULL, queued INTEGER NOT NULL, sent INTEGER NOT NULL, failed INTEGER NOT NULL,
        created_by INTEGER, created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')));
    `);
  } },
  { version: 21, name: 'établissement : identité, périodes et clôture des années scolaires', up(d) {
    d.exec(`
      ALTER TABLE school ADD COLUMN type TEXT;
      ALTER TABLE school ADD COLUMN director TEXT;
      ALTER TABLE school ADD COLUMN whatsapp TEXT;
      ALTER TABLE school ADD COLUMN website TEXT;
      ALTER TABLE school ADD COLUMN tax_id TEXT;
      ALTER TABLE school ADD COLUMN rc TEXT;
      ALTER TABLE school ADD COLUMN auth_number TEXT;
      ALTER TABLE school ADD COLUMN massar_code TEXT;
      ALTER TABLE years ADD COLUMN closed_at TEXT;
      ALTER TABLE years ADD COLUMN archived_at TEXT;
      CREATE TABLE year_periods (id INTEGER PRIMARY KEY, year_id INTEGER NOT NULL REFERENCES years(id) ON DELETE CASCADE,
        name TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL);
      CREATE TRIGGER closed_assessments_insert BEFORE INSERT ON assessments WHEN EXISTS (SELECT 1 FROM classes c JOIN years y ON y.id=c.year_id WHERE c.id=NEW.class_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_assessments_update BEFORE UPDATE ON assessments WHEN EXISTS (SELECT 1 FROM classes c JOIN years y ON y.id=c.year_id WHERE c.id=OLD.class_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_assessments_delete BEFORE DELETE ON assessments WHEN EXISTS (SELECT 1 FROM classes c JOIN years y ON y.id=c.year_id WHERE c.id=OLD.class_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_timetable_insert BEFORE INSERT ON timetable WHEN EXISTS (SELECT 1 FROM classes c JOIN years y ON y.id=c.year_id WHERE c.id=NEW.class_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_timetable_update BEFORE UPDATE ON timetable WHEN EXISTS (SELECT 1 FROM classes c JOIN years y ON y.id=c.year_id WHERE c.id=OLD.class_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_attendance_insert BEFORE INSERT ON attendance WHEN EXISTS (SELECT 1 FROM classes c JOIN years y ON y.id=c.year_id WHERE c.id=NEW.class_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_attendance_update BEFORE UPDATE ON attendance WHEN EXISTS (SELECT 1 FROM classes c JOIN years y ON y.id=c.year_id WHERE c.id=OLD.class_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_attendance_delete BEFORE DELETE ON attendance WHEN EXISTS (SELECT 1 FROM classes c JOIN years y ON y.id=c.year_id WHERE c.id=OLD.class_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_grades_insert BEFORE INSERT ON grades WHEN EXISTS (SELECT 1 FROM assessments a JOIN classes c ON c.id=a.class_id JOIN years y ON y.id=c.year_id WHERE a.id=NEW.assessment_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_grades_update BEFORE UPDATE ON grades WHEN EXISTS (SELECT 1 FROM assessments a JOIN classes c ON c.id=a.class_id JOIN years y ON y.id=c.year_id WHERE a.id=OLD.assessment_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
      CREATE TRIGGER closed_grades_delete BEFORE DELETE ON grades WHEN EXISTS (SELECT 1 FROM assessments a JOIN classes c ON c.id=a.class_id JOIN years y ON y.id=c.year_id WHERE a.id=OLD.assessment_id AND y.closed_at IS NOT NULL)
        BEGIN SELECT RAISE(ABORT,'Année scolaire clôturée : données protégées'); END;
    `);
  } },
  { version: 22, name: 'utilisateurs : profils restreints, invitations et suivi des sessions', up(d) {
    d.exec(`
      ALTER TABLE users ADD COLUMN phone TEXT;
      ALTER TABLE users ADD COLUMN profile TEXT;
      ALTER TABLE users ADD COLUMN restrictions TEXT;
      ALTER TABLE users ADD COLUMN must_change INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN invited_at TEXT;
      ALTER TABLE users ADD COLUMN last_login_at TEXT;
      ALTER TABLE users ADD COLUMN created_at TEXT;
      ALTER TABLE sessions ADD COLUMN user_agent TEXT;
      ALTER TABLE sessions ADD COLUMN created_at INTEGER;
      ALTER TABLE sessions ADD COLUMN last_seen INTEGER;
    `);
  } },
  { version: 23, name: 'import des élèves : historique', up(d) {
    d.exec(`CREATE TABLE import_runs (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')), user_id INTEGER,
      filename TEXT, year_id INTEGER, total INTEGER, created INTEGER, updated INTEGER, skipped INTEGER, errors INTEGER, parents INTEGER)`);
  } },
  { version: 24, name: 'admissions : candidatures et préinscriptions', up(d) {
    d.exec(`CREATE TABLE admissions (
      id INTEGER PRIMARY KEY, year_id INTEGER NOT NULL REFERENCES years(id), level_id INTEGER NOT NULL REFERENCES levels(id),
      first_name TEXT NOT NULL, last_name TEXT NOT NULL, gender TEXT, birth_date TEXT NOT NULL, previous_school TEXT,
      parent_name TEXT NOT NULL, parent_phone TEXT NOT NULL, parent_email TEXT, message TEXT,
      status TEXT NOT NULL DEFAULT 'nouvelle' CHECK (status IN ('nouvelle','entretien','attente','acceptee','refusee','inscrite')),
      source TEXT NOT NULL DEFAULT 'sur_place', interview_at TEXT, test_score REAL, notes TEXT, documents TEXT NOT NULL DEFAULT '[]',
      student_id INTEGER REFERENCES students(id) ON DELETE SET NULL, decided_at TEXT, created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')))`);
  } },
  { version: 25, name: 'messagerie : e-mail, notification interne, programmation et pièces jointes', fkOff: true, up(d) {
    // Élargit la contrainte de canal en recopiant la table à l'identique (aucune ligne perdue).
    const { sql } = d.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='messages'").get();
    const widened = sql.replace(/CHECK \(channel IN \('sms','whatsapp'\)\)/, "CHECK (channel IN ('sms','whatsapp','email','interne'))").replace(/\bmessages\b/, 'messages_new');
    if (!widened.includes("'interne'")) throw new Error('structure de la table messages inattendue');
    const extra = d.prepare("SELECT sql FROM sqlite_master WHERE type IN ('index','trigger') AND tbl_name='messages' AND sql IS NOT NULL").all();
    d.exec(widened);
    d.exec('INSERT INTO messages_new SELECT * FROM messages; DROP TABLE messages; ALTER TABLE messages_new RENAME TO messages');
    for (const x of extra) d.exec(x.sql);
    d.exec(`
      ALTER TABLE messages ADD COLUMN scheduled_at TEXT;
      ALTER TABLE messages ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
      ALTER TABLE messages ADD COLUMN subject TEXT;
      ALTER TABLE messages ADD COLUMN simulated INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE messages ADD COLUMN file_id INTEGER;
      CREATE TABLE message_files (id INTEGER PRIMARY KEY, name TEXT NOT NULL, mime TEXT NOT NULL, data BLOB NOT NULL, created_by INTEGER);
      CREATE TABLE message_optouts (parent_id INTEGER NOT NULL REFERENCES parents(id) ON DELETE CASCADE, channel TEXT NOT NULL, PRIMARY KEY (parent_id, channel));
      ALTER TABLE message_templates ADD COLUMN category TEXT;
      UPDATE message_templates SET category=CASE key WHEN 'absence' THEN 'absence' WHEN 'retard' THEN 'retard' WHEN 'impaye' THEN 'paiement'
        WHEN 'echeance' THEN 'paiement' WHEN 'bulletin' THEN 'bulletin' WHEN 'reunion' THEN 'evenement' WHEN 'convocation' THEN 'evenement' END;
      INSERT INTO message_templates(key,category,name,lang,body) VALUES
        ('rendezvous','evenement','Rappel de rendez-vous','fr','Bonjour {parent}, rappel : rendez-vous le {date} au sujet de {eleve}. — {ecole}'),
        ('rendezvous','evenement','Rappel de rendez-vous','ar','مرحبا {parent}، تذكير بالموعد يوم {date} بخصوص {eleve}. — {ecole}'),
        ('reinscription','inscription','Réinscription','fr','Bonjour {parent}, les réinscriptions de {eleve} sont ouvertes. Merci de contacter l''administration. — {ecole}'),
        ('reinscription','inscription','Réinscription','ar','مرحبا {parent}، فتح باب إعادة تسجيل {eleve}. — {ecole}'),
        ('anniversaire','evenement','Anniversaire','fr','Joyeux anniversaire {eleve} ! — {ecole}'),
        ('anniversaire','evenement','Anniversaire','ar','عيد ميلاد سعيد {eleve}! — {ecole}'),
        ('urgence','urgence','Urgence','fr','Bonjour {parent}, message urgent concernant {eleve} : merci de contacter l''école. — {ecole}'),
        ('urgence','urgence','Urgence','ar','مرحبا {parent}، رسالة مستعجلة بخصوص {eleve}: المرجو الاتصال بالمؤسسة. — {ecole}');
    `);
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
    if (m.fkOff) db.exec('PRAGMA foreign_keys = OFF');
    db.exec('BEGIN');
    try {
      if (process.env.NODE_ENV === 'test' && process.env.ERP_TEST_FAIL_MIGRATION === '1') throw new Error('échec simulé (test)');
      m.up(db);
      db.exec(`PRAGMA user_version = ${m.version}`);
      db.exec('COMMIT');
      applied.push(m.version);
      if (m.fkOff) db.exec('PRAGMA foreign_keys = ON');
    } catch (e) {
      if (m.fkOff) db.exec('PRAGMA foreign_keys = ON');
      try { db.exec('ROLLBACK'); } catch { /* déjà annulée */ }
      throw new Error(`Migration ${m.version} (${m.name}) échouée, base inchangée : ${e.message}`);
    }
  }
  return { from: cur, to: pending.at(-1).version, applied };
}
