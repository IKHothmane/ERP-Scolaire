// Données de démonstration FICTIVES : école privée marocaine (primaire, collège, lycée).
import { db, tx } from './db.js';
import { hashPassword } from './auth.js';
import { createInvoice } from './api.js';
import { MODULE_TABLES } from './modules/schema.js';
import { seedModules } from './modules/seed_modules.js';
import { seedPublishedExamples } from './modules/bulletins.js';
import { backfillAccounting } from './modules/accounting.js';
import { seedLibraryInventory } from './modules/library.js';
import { pathToFileURL } from 'node:url';

export const DEMO_PASSWORD = 'Demo@2026!';

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rand = rng(20261206);
const pick = (a) => a[Math.floor(rand() * a.length)];
const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
const norm = () => { let s = 0; for (let i = 0; i < 6; i++) s += rand(); return (s - 3) / 0.7071; };
const iso = (d) => d.toISOString().slice(0, 10);
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');

const M = ['Mohamed', 'Youssef', 'Ahmed', 'Omar', 'Hamza', 'Anas', 'Ayoub', 'Mehdi', 'Reda', 'Zakaria', 'Imad', 'Karim', 'Walid', 'Yassine', 'Amine', 'Adam', 'Bilal', 'Ilyas', 'Soufiane', 'Nabil'];
const F = ['Fatima', 'Khadija', 'Aicha', 'Salma', 'Imane', 'Sara', 'Meryem', 'Hajar', 'Nadia', 'Kenza', 'Lina', 'Rania', 'Zineb', 'Houda', 'Asmae', 'Ghita', 'Yasmine', 'Ikram', 'Sanaa', 'Loubna'];
const L = ['Alaoui', 'Benani', 'El Idrissi', 'Bennis', 'Tazi', 'Berrada', 'Fassi', 'Chraibi', 'Lahlou', 'Cherkaoui', 'Mansouri', 'Amrani', 'Benjelloun', 'El Amrani', 'Skalli', 'Zniber', 'Ouazzani', 'Sebti', 'Haddad', 'Naciri', 'Belkadi', 'Saidi', 'Rifai', 'Kettani', 'El Fassi', 'Tounsi', 'Bouazza', 'Slaoui', 'Daoudi', 'Ziani'];
const CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Tanger', 'Agadir', 'Meknès', 'Kénitra'];
const JOBS = ['Ingénieur', 'Médecin', 'Commerçant', 'Enseignant', 'Comptable', 'Fonctionnaire', 'Avocat', 'Pharmacien', 'Architecte', 'Entrepreneur', 'Infirmier', 'Technicien'];

const LEVELS = [
  ['primaire', '1AP', '1ère année primaire', 'السنة الأولى ابتدائي'], ['primaire', '2AP', '2ème année primaire', 'السنة الثانية ابتدائي'],
  ['primaire', '3AP', '3ème année primaire', 'السنة الثالثة ابتدائي'], ['primaire', '4AP', '4ème année primaire', 'السنة الرابعة ابتدائي'],
  ['primaire', '5AP', '5ème année primaire', 'السنة الخامسة ابتدائي'], ['primaire', '6AP', '6ème année primaire', 'السنة السادسة ابتدائي'],
  ['college', '1AC', '1ère année collège', 'السنة الأولى إعدادي'], ['college', '2AC', '2ème année collège', 'السنة الثانية إعدادي'],
  ['college', '3AC', '3ème année collège', 'السنة الثالثة إعدادي'],
  ['lycee', 'TC', 'Tronc commun', 'الجذع المشترك'], ['lycee', '1BAC', '1ère année baccalauréat', 'الأولى باكالوريا'], ['lycee', '2BAC', '2ème année baccalauréat', 'الثانية باكالوريا'],
];

// [nom, nom_ar, coef primaire, coef collège, coef lycée (null = absent), heures]
const SUBJECTS = [
  ['Arabe', 'اللغة العربية', 4, 3, 2, 5], ['Français', 'اللغة الفرنسية', 4, 3, 3, 5], ['Anglais', 'اللغة الإنجليزية', null, 2, 2, 3],
  ['Mathématiques', 'الرياضيات', 4, 3, 4, 5], ['Éveil scientifique', 'النشاط العلمي', 2, null, null, 2],
  ['Physique-chimie', 'الفيزياء والكيمياء', null, 2, 4, 3], ['SVT', 'علوم الحياة والأرض', null, 2, 3, 2],
  ['Histoire-géographie', 'الاجتماعيات', 2, 2, 2, 3], ['Éducation islamique', 'التربية الإسلامية', 2, 2, 2, 2],
  ['Philosophie', 'الفلسفة', null, null, 2, 2], ['Informatique', 'المعلوميات', null, 1, null, 1],
  ['Éducation physique', 'التربية البدنية', 1, 1, 1, 2], ['Éducation artistique', 'التربية الفنية', 1, null, null, 1],
];

const SLOTS = [['08:30', '09:30'], ['09:30', '10:30'], ['10:45', '11:45'], ['11:45', '12:45'], ['14:30', '15:30'], ['15:30', '16:30']];

export function seed({ reset = false } = {}) {
  if (reset) {
    db.exec('PRAGMA foreign_keys=OFF');
    for (const t of MODULE_TABLES.filter((x) => !['accounts', 'journals'].includes(x))) db.exec(`DELETE FROM ${t}`);
    for (const t of ['bulletin_notices', 'bulletin_publications', 'bulletin_records', 'enrollments', 'sequences', 'audit_log', 'sessions', 'users', 'announcements', 'library_notices', 'library_reservations', 'library_categories', 'loans', 'books', 'refunds', 'credit_notes', 'invoice_installments', 'fee_discounts', 'student_fees', 'payments', 'invoices', 'fee_plans', 'grades', 'assessments', 'attendance_documents', 'attendance_rolls', 'attendance', 'timetable',
      'student_parents', 'students', 'parents', 'class_subjects', 'classes', 'staff', 'teachers', 'level_subjects', 'subjects', 'levels', 'years', 'school']) db.exec(`DELETE FROM ${t}`);
    db.exec('PRAGMA foreign_keys=ON');
  }
  const pw = hashPassword(DEMO_PASSWORD); // même mot de passe de démo pour tous les comptes fictifs
  const today = new Date(); const todayIso = iso(today);

  tx(() => {
    db.prepare(`INSERT INTO school(id,name,name_ar,city,address,phone,email,ice,academie,direction_provinciale) VALUES (1,?,?,?,?,?,?,?,?,?)`)
      .run('Groupe Scolaire Al Amal (démo)', 'مجموعة الأمل المدرسية (تجريبي)', 'Casablanca', '12 Rue des Écoles, Maarif', '0522000000', 'contact@ecole.local', '000000000000000 (fictif)', 'Casablanca-Settat', 'Casablanca-Anfa');
    const year = Number(db.prepare('INSERT INTO years(label,start_date,end_date,current) VALUES (?,?,?,1)').run('2026-2027', '2026-09-01', '2027-06-30').lastInsertRowid);

    const levelId = {};
    LEVELS.forEach(([cycle, code, name, ar], i) => { levelId[code] = Number(db.prepare('INSERT INTO levels(cycle,code,name,name_ar,position) VALUES (?,?,?,?,?)').run(cycle, code, name, ar, i + 1).lastInsertRowid); });

    const subj = {};
    for (const [name, ar, cp, cc, cl, hrs] of SUBJECTS) {
      const id = Number(db.prepare('INSERT INTO subjects(name,name_ar) VALUES (?,?)').run(name, ar).lastInsertRowid);
      subj[name] = id;
      for (const [cycle, code] of LEVELS) {
        const coef = cycle === 'primaire' ? cp : cycle === 'college' ? cc : cl;
        if (coef != null) db.prepare('INSERT INTO level_subjects(level_id,subject_id,track,year_id,coef,hours_week) VALUES (?,?,?,?,?,?)').run(levelId[code], id, '', year, coef, hrs);
      }
    }

    // ---- enseignants (20) : 13 matières + doublons sur les matières principales
    const tSubjects = [...SUBJECTS.map((s) => s[0]), 'Arabe', 'Français', 'Mathématiques', 'Anglais', 'Physique-chimie', 'SVT', 'Histoire-géographie'].slice(0, 20);
    const teachers = [];
    const usedNames = new Set();
    tSubjects.forEach((sn, i) => {
      let fn, ln, key;
      do { fn = pick(i % 2 ? F : M); ln = pick(L); key = fn + ln; } while (usedNames.has(key));
      usedNames.add(key);
      const id = Number(db.prepare('INSERT INTO teachers(first_name,last_name,cin,phone,email,subject_id,hire_date) VALUES (?,?,?,?,?,?,?)')
        .run(fn, ln, 'T' + String(100000 + i * 137), '06' + String(10000000 + int(0, 89999999)), `${slug(fn)}.${slug(ln)}@ecole.local`, subj[sn], `20${int(10, 25)}-09-01`).lastInsertRowid);
      teachers.push({ id, subject: sn, fn, ln });
      db.prepare('INSERT INTO users(email,name,role,password_hash,ref_id) VALUES (?,?,?,?,?)').run(`${slug(fn)}.${slug(ln)}@ecole.local`, `${fn} ${ln}`, 'enseignant', pw, id);
    });

    // ---- personnel (5) + comptes de gestion
    const staffRows = [['Rachid', 'Benkirane', 'Directeur', 'directeur'], ['Nezha', 'El Mokhtari', 'Secrétaire de direction', 'secretaire'],
      ['Soumia', 'Lakhdar', 'Secrétaire (scolarité)', null], ['Abdelilah', 'Ghazi', 'Comptable', 'comptable'], ['Brahim', 'Oulad', 'Surveillant général', null]];
    for (const [fn, ln, position, role] of staffRows) {
      const id = Number(db.prepare('INSERT INTO staff(first_name,last_name,cin,position,phone,email,hire_date) VALUES (?,?,?,?,?,?,?)')
        .run(fn, ln, 'S' + int(100000, 999999), position, '06' + int(10000000, 99999999), `${slug(fn)}.${slug(ln)}@ecole.local`, `20${int(8, 24)}-09-01`).lastInsertRowid);
      if (role) db.prepare('INSERT INTO users(email,name,role,password_hash,ref_id) VALUES (?,?,?,?,?)').run(`${role}@ecole.local`, `${fn} ${ln}`, role, pw, id);
    }
    db.prepare('INSERT INTO users(email,name,role,password_hash) VALUES (?,?,?,?)').run('admin@ecole.local', 'Administrateur', 'admin', pw);

    // ---- classes (12)
    const classDefs = [['1AP', 'A'], ['2AP', 'A'], ['3AP', 'A'], ['4AP', 'A'], ['5AP', 'A'], ['6AP', 'A'], ['1AC', 'A'], ['2AC', 'A'], ['3AC', 'A'], ['TC', 'Sciences'], ['1BAC', 'Sciences Mathématiques'], ['2BAC', 'Sciences Mathématiques']];
    const classes = [];
    classDefs.forEach(([code, sec], idx) => {
      const track = ['TC', '1BAC', '2BAC'].includes(code) ? sec : '';
      const name = track ? `${code} ${sec}` : `${code}-${sec}`;
      const id = Number(db.prepare('INSERT INTO classes(year_id,level_id,name,track,room,capacity) VALUES (?,?,?,?,?,?)').run(year, levelId[code], name, track, `Salle ${idx + 1}`, 24).lastInsertRowid);
      classes.push({ id, code, name, level: levelId[code], cycle: LEVELS.find((l) => l[1] === code)[0], room: `Salle ${idx + 1}` });
    });

    // matières par classe + enseignant (rotation parmi les enseignants de la matière)
    const rot = {};
    const bySubject = (sn) => teachers.filter((t) => t.subject === sn);
    for (const c of classes) {
      const subs = db.prepare('SELECT s.name, s.id FROM level_subjects ls JOIN subjects s ON s.id=ls.subject_id WHERE ls.level_id=?').all(c.level);
      c.subjects = [];
      for (const s of subs) {
        const pool = bySubject(s.name);
        rot[s.name] = (rot[s.name] || 0) + 1;
        const t = pool[rot[s.name] % pool.length];
        db.prepare('INSERT INTO class_subjects(class_id,subject_id,teacher_id) VALUES (?,?,?)').run(c.id, s.id, t.id);
        c.subjects.push({ id: s.id, name: s.name, teacher: t.id, hours: db.prepare('SELECT hours_week h FROM level_subjects WHERE level_id=? AND subject_id=?').get(c.level, s.id).h });
      }
      const main = bySubject('Arabe')[0];
      db.prepare('UPDATE classes SET main_teacher_id=? WHERE id=?').run(main.id, c.id);
    }

    // ---- emploi du temps (sans conflit enseignant/classe)
    const busy = new Set();
    for (const c of classes) {
      const sessions = [];
      c.subjects.forEach((s) => { for (let k = 0; k < Math.min(Math.round(s.hours), 5); k++) sessions.push(s); });
      const cells = [];
      for (let d = 1; d <= 5; d++) for (let sl = 0; sl < SLOTS.length; sl++) cells.push([d, sl]);
      for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
      for (const s of sessions) {
        const idx = cells.findIndex(([d, sl]) => !busy.has(`T${s.teacher}|${d}|${sl}`) && !busy.has(`C${c.id}|${d}|${sl}`));
        if (idx < 0) continue;
        const [d, sl] = cells.splice(idx, 1)[0];
        busy.add(`T${s.teacher}|${d}|${sl}`); busy.add(`C${c.id}|${d}|${sl}`);
        db.prepare('INSERT INTO timetable(class_id,subject_id,teacher_id,day,start_time,end_time,room) VALUES (?,?,?,?,?,?,?)').run(c.id, s.id, s.teacher, d, SLOTS[sl][0], SLOTS[sl][1], c.room);
      }
    }

    // ---- 150 parents, 200 élèves
    const parents = [];
    for (let i = 0; i < 150; i++) {
      const female = i % 3 === 2;
      const fn = pick(female ? F : M), ln = pick(L);
      const id = Number(db.prepare('INSERT INTO parents(first_name,last_name,cin,phone,email,job,address) VALUES (?,?,?,?,?,?,?)')
        .run(fn, ln, 'P' + String(200000 + i * 71), '06' + String(20000000 + int(0, 79999999)), `${slug(fn)}.${slug(ln)}.${i}@exemple.ma`, pick(JOBS), `${int(1, 120)} Rue ${pick(L)}, ${pick(CITIES)}`).lastInsertRowid);
      parents.push({ id, ln, fn });
    }
    const perClass = [17, 17, 17, 17, 17, 17, 17, 17, 16, 16, 16, 16]; // = 200
    const students = [];
    let sIdx = 0;
    classes.forEach((c, ci) => {
      for (let k = 0; k < perClass[ci]; k++) {
        const female = rand() < 0.5; const p = parents[sIdx % 150]; // 50 familles ont 2 enfants
        const fn = pick(female ? F : M);
        const age = 5 + LEVELS.findIndex((l) => l[1] === c.code) + 1 + (rand() < 0.15 ? 1 : 0);
        const birth = `${2026 - age}-${String(int(1, 12)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`;
        const id = Number(db.prepare(`INSERT INTO students(massar,first_name,last_name,gender,birth_date,birth_place,address,class_id,status,enrolled_on) VALUES (?,?,?,?,?,?,?,?, 'inscrit', ?)`)
          .run('R' + String(130000000 + sIdx * 7919 % 99999999).padStart(9, '0'), fn, p.ln, female ? 'F' : 'M', birth, pick(CITIES), `Casablanca`, c.id, '2026-09-01').lastInsertRowid);
        db.prepare('INSERT INTO student_parents(student_id,parent_id,relation) VALUES (?,?,?)').run(id, p.id, 'parent');
        if (rand() < 0.5) { const q = parents[(sIdx + 75) % 150]; if (q.id !== p.id) db.prepare('INSERT OR IGNORE INTO student_parents(student_id,parent_id,relation) VALUES (?,?,?)').run(id, q.id, 'parent'); }
        students.push({ id, class: c, level: c.level });
        sIdx++;
      }
    });

    // comptes de démonstration : 10 parents, 10 élèves
    for (const p of parents.slice(0, 10)) db.prepare('INSERT INTO users(email,name,role,password_hash,ref_id) VALUES (?,?,?,?,?)').run(`parent${p.id}@exemple.ma`, `${p.fn} ${p.ln}`, 'parent', pw, p.id);
    for (const s of students.filter((_, i) => i % 20 === 0)) {
      const r = db.prepare('SELECT first_name, last_name FROM students WHERE id=?').get(s.id);
      db.prepare('INSERT INTO users(email,name,role,password_hash,ref_id) VALUES (?,?,?,?,?)').run(`eleve${s.id}@ecole.local`, `${r.first_name} ${r.last_name}`, 'eleve', pw, s.id);
    }

    // ---- évaluations & notes
    for (const c of classes) {
      const ids = students.filter((s) => s.class.id === c.id).map((s) => s.id);
      const level = rand() * 2 + 11; // niveau moyen de la classe
      for (const s of c.subjects) {
        const diff = norm() * 0.8;
        const plan = [[1, 'controle', 'Contrôle 1', '2026-10-15', 1], [1, 'controle', 'Contrôle 2', '2026-11-20', 1], [1, 'examen', 'Examen semestre 1', '2027-01-15', 2],
          [2, 'controle', 'Contrôle 1', '2027-03-10', 1]];
        for (const [sem, kind, title, date, weight] of plan) {
          if (sem === 1 && date > todayIso && kind === 'examen') continue; // pas d'examen futur noté
          const aid = Number(db.prepare('INSERT INTO assessments(class_id,subject_id,semester,kind,title,date,max_score,weight) VALUES (?,?,?,?,?,?,20,?)').run(c.id, s.id, sem, kind, title, date, weight).lastInsertRowid);
          if (date > todayIso) continue;
          for (const sid of ids) {
            const absent = rand() < 0.02;
            const v = Math.max(0, Math.min(20, Math.round((level + diff + norm() * 3.2) * 4) / 4));
            db.prepare('INSERT INTO grades(assessment_id,student_id,value,absent) VALUES (?,?,?,?)').run(aid, sid, absent ? null : v, absent ? 1 : 0);
          }
        }
      }
    }

    // ---- absences et retards (60 derniers jours ouvrés)
    for (const s of students) {
      const n = int(0, 5);
      for (let k = 0; k < n; k++) {
        const d = new Date(today); d.setDate(d.getDate() - int(1, 60));
        if (d.getDay() === 0) continue;
        const retard = rand() < 0.4;
        db.prepare('INSERT INTO attendance(student_id,date,kind,minutes,justified,reason) VALUES (?,?,?,?,?,?)')
          .run(s.id, iso(d), retard ? 'retard' : 'absence', retard ? int(5, 25) : null, rand() < 0.5 ? 1 : 0, rand() < 0.4 ? 'Certificat médical' : null);
      }
    }

    // ---- tarifs et factures (MAD)
    const pricing = { primaire: [1500, 1300], college: [2000, 1700], lycee: [2500, 2000] };
    const plans = {};
    for (const [code, ] of LEVELS.map((l) => [l[1]])) {
      const cycle = LEVELS.find((l) => l[1] === code)[0];
      const [insc, mens] = pricing[cycle];
      plans[code] = {
        insc: Number(db.prepare('INSERT INTO fee_plans(level_id,label,kind,amount,months) VALUES (?,?,?,?,1)').run(levelId[code], 'Frais d\'inscription', 'inscription', insc).lastInsertRowid),
        mens: Number(db.prepare('INSERT INTO fee_plans(level_id,label,kind,amount,months) VALUES (?,?,?,?,10)').run(levelId[code], 'Scolarité mensuelle', 'scolarite', mens).lastInsertRowid),
        transport: Number(db.prepare('INSERT INTO fee_plans(level_id,label,kind,amount,months) VALUES (?,?,?,?,10)').run(levelId[code], 'Transport scolaire', 'transport', 450).lastInsertRowid),
        cantine: Number(db.prepare('INSERT INTO fee_plans(level_id,label,kind,amount,months) VALUES (?,?,?,?,10)').run(levelId[code], 'Cantine', 'cantine', 500).lastInsertRowid),
      };
    }
    const methods = ['especes', 'cheque', 'virement', 'carte'];
    const payer = (invId, amount, due) => {
      const d = new Date(due + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + int(-3, 6));
      const when = d > today ? todayIso : iso(d);
      db.prepare('INSERT INTO payments(invoice_id,amount,method,paid_on,reference) VALUES (?,?,?,?,?)').run(invId, amount, pick(methods), when, 'REF' + int(10000, 99999));
    };
    for (const s of students) {
      const code = classes.find((c) => c.id === s.class.id).code;
      const profile = rand(); // <0.7 à jour, <0.85 retard partiel, sinon impayé
      const lines = [['Frais d\'inscription', 'inscription', plans[code].insc, 1], ['Scolarité mensuelle', 'scolarite', plans[code].mens, 10]];
      if (rand() < 0.3) lines.push(['Transport scolaire', 'transport', plans[code].transport, 10]);
      if (rand() < 0.4) lines.push(['Cantine', 'cantine', plans[code].cantine, 10]);
      for (const [label, kind, planId, months] of lines) {
        const amount = db.prepare('SELECT amount FROM fee_plans WHERE id=?').get(planId).amount;
        for (let m = 0; m < months; m++) {
          const due = new Date(Date.UTC(2026, 8 + m, 5)); const dueIso = iso(due);
          const lbl = months > 1 ? `${label} (${m + 1}/${months})` : label;
          const discount = kind === 'scolarite' && rand() < 0.08 ? Math.round(amount * 0.1) : 0;
          const invId = createInvoice({ student_id: s.id, label: lbl, kind, due_date: dueIso, amount, discount, issue_date: iso(new Date(Date.UTC(2026, 8 + m, 1))) });
          if (dueIso > todayIso && (m > 3 || rand() < 0.8)) continue; // échéances futures non réglées
          const net = amount - discount;
          if (profile < 0.7) payer(invId, net, dueIso);
          else if (profile < 0.85) { if (m < 2 || kind === 'inscription') payer(invId, net, dueIso); else if (m === 2) payer(invId, Math.round(net / 2), dueIso); }
          else if (kind === 'inscription') payer(invId, net, dueIso);
        }
      }
    }

    // ---- bibliothèque
    const titles = [['Le Petit Prince', 'Antoine de Saint-Exupéry'], ['Les Misérables', 'Victor Hugo'], ['Le Pain nu', 'Mohamed Choukri'], ['Kalila wa Dimna', 'Ibn al-Muqaffa'], ['La Boîte à merveilles', 'Ahmed Sefrioui'],
      ['Le Passé simple', 'Driss Chraïbi'], ['L\'Étranger', 'Albert Camus'], ['Les Fables', 'Jean de La Fontaine'], ['Alice au pays des merveilles', 'Lewis Carroll'], ['Mathématiques ludiques', 'Collectif'],
      ['Atlas du Maroc', 'Collectif'], ['Histoire du Maroc', 'Abdallah Laroui'], ['Le Vieil Homme et la mer', 'Ernest Hemingway'], ['Les Mille et Une Nuits', 'Anonyme'], ['Sciences de la vie', 'Collectif']];
    titles.forEach(([t, a], i) => db.prepare('INSERT INTO books(title,author,isbn,category,copies) VALUES (?,?,?,?,?)').run(t, a, '978' + String(2000000000 + i * 37), i % 3 === 0 ? 'Roman' : i % 3 === 1 ? 'Documentaire' : 'Littérature', int(1, 4)));
    for (let i = 0; i < 8; i++) {
      const d = new Date(today); d.setDate(d.getDate() - int(1, 25));
      const due = new Date(d); due.setDate(due.getDate() + 14);
      db.prepare('INSERT INTO loans(book_id,student_id,loaned_on,due_on,returned_on) VALUES (?,?,?,?,?)')
        .run(i + 1, students[i * 13].id, iso(d), iso(due), rand() < 0.4 ? iso(new Date(d.getTime() + 8 * 86400000)) : null);
    }

    seedLibraryInventory();
    db.prepare('INSERT INTO announcements(title,body,audience,created_on) VALUES (?,?,?,?)').run('Réunion parents-professeurs', 'La réunion du premier semestre aura lieu le samedi 20 décembre à 10h.', 'parents', todayIso);
    db.prepare('INSERT INTO announcements(title,body,audience,created_on) VALUES (?,?,?,?)').run('Conseil de classe', 'Les conseils de classe du semestre 1 se tiendront du 19 au 23 janvier.', 'enseignants', todayIso);
    db.prepare("UPDATE assessments SET status='brouillon' WHERE NOT EXISTS (SELECT 1 FROM grades g WHERE g.assessment_id=assessments.id)").run();
    seedModules();
    seedPublishedExamples();
    db.prepare('INSERT INTO announcements(title,body,audience,created_on) VALUES (?,?,?,?)').run('Bienvenue', 'Bienvenue sur l\'ERP du Groupe Scolaire Al Amal (données fictives).', 'tous', todayIso);
    db.prepare("INSERT OR IGNORE INTO timetable_state(class_id,status,published_at) SELECT DISTINCT class_id,'publie',datetime('now') FROM timetable").run();
  });
  backfillAccounting();
  console.log('Données de démonstration chargées.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) seed({ reset: process.argv.includes('--reset') });
