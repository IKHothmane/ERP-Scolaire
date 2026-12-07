// Données de démonstration FICTIVES pour les modules ajoutés (transport, discipline, e-learning, visio, comptabilité).
import { db } from '../db.js';
import { createExpense, accountByCode } from './accounting.js';
const INCIDENT_KINDS = ['retard_repete', 'comportement', 'violence', 'triche', 'degradation', 'absence_injustifiee', 'telephone', 'autre'];

function rng(seed) { let a = seed >>> 0; return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r = rng(777);
const pick = (a) => a[Math.floor(r() * a.length)];
const int = (a, b) => a + Math.floor(r() * (b - a + 1));
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

export function seedModules() {
  /* transport */
  const vehicles = [['12345-A-6', 'bus', 'Mercedes Sprinter', 30], ['67890-B-6', 'minibus', 'Renault Master', 20], ['24680-D-6', 'bus', 'Iveco Daily', 28]]
    .map(([plate, kind, brand, seats], i) => Number(db.prepare('INSERT INTO vehicles(plate,kind,brand,seats,insurance_until,inspection_until) VALUES (?,?,?,?,?,?)')
      .run(plate, kind, brand, seats, iso(addDays(i === 1 ? 12 : 200)), iso(addDays(i === 2 ? -5 : 150))).lastInsertRowid));
  const drivers = [['Mustapha', 'Bakkali'], ['Driss', 'Lamrani'], ['Said', 'Moutawakil']]
    .map(([fn, ln], i) => Number(db.prepare('INSERT INTO drivers(first_name,last_name,phone,license_no,license_until,vehicle_id) VALUES (?,?,?,?,?,?)').run(fn, ln, '06' + int(10000000, 99999999), 'PC' + int(100000, 999999), iso(addDays(300 + i * 40)), vehicles[i]).lastInsertRowid));
  const stopsByRoute = [['Maarif', 'Bourgogne', 'Gauthier', 'Racine'], ['Ain Diab', 'Anfa', 'Oasis', 'Californie'], ['Hay Hassani', 'Sidi Maarouf', 'CIL', 'Bouskoura']];
  const routes = ['Ligne 1 - Maarif', 'Ligne 2 - Ain Diab', 'Ligne 3 - Sud'].map((name, i) => {
    const id = Number(db.prepare('INSERT INTO routes(name,direction,vehicle_id,driver_id,start_time,monthly_fee) VALUES (?,?,?,?,?,?)').run(name, 'both', vehicles[i], drivers[i], '07:15', 450).lastInsertRowid);
    stopsByRoute[i].forEach((s, k) => db.prepare('INSERT INTO route_stops(route_id,name,position,pickup_time,lat,lng) VALUES (?,?,?,?,?,?)').run(id, s, k + 1, `07:${15 + k * 8}`, 33.57 + i * 0.02 + k * 0.004, -7.63 + k * 0.006));
    return id;
  });
  const studs = db.prepare("SELECT id FROM students WHERE status='inscrit' ORDER BY id").all().map((x) => x.id);
  studs.filter((_, i) => i % 7 === 0).forEach((sid, k) => {
    const route = routes[k % 3]; const stops = db.prepare('SELECT id FROM route_stops WHERE route_id=?').all(route);
    db.prepare('INSERT OR IGNORE INTO transport_subs(student_id,route_id,stop_id) VALUES (?,?,?)').run(sid, route, pick(stops).id);
  });
  vehicles.forEach(() => int(0, 40)); // aucune position GPS simulée (la suite pseudo-aléatoire reste identique)

  /* discipline */
  const descr = { retard_repete: 'Retards répétés ce mois-ci', comportement: 'Perturbation du cours', violence: 'Altercation dans la cour', triche: 'Triche lors d\'un contrôle', degradation: 'Dégradation de matériel', absence_injustifiee: 'Absences non justifiées', telephone: 'Téléphone utilisé en classe', autre: 'Incident divers' };
  const sanctions = ['Avertissement oral', 'Avertissement écrit', 'Convocation des parents', 'Retenue', 'Exclusion de 1 jour'];
  for (let i = 0; i < 25; i++) {
    const kind = pick(INCIDENT_KINDS);
    db.prepare('INSERT INTO incidents(student_id,date,kind,severity,description,sanction,status,parent_notified) VALUES (?,?,?,?,?,?,?,?)')
      .run(pick(studs), iso(addDays(-int(1, 60))), kind, kind === 'violence' ? 3 : int(1, 2), descr[kind], pick(sanctions), r() < 0.6 ? 'traite' : 'ouvert', r() < 0.6 ? 1 : 0);
  }

  /* e-learning : cours de mathématiques dans 4 classes */
  for (const cname of ['1AP-A', '6AP-A', '3AC-A', '2BAC Sciences Mathématiques']) {
    const cls = db.prepare('SELECT id FROM classes WHERE name=?').get(cname); if (!cls) continue;
    const cs = db.prepare("SELECT cs.subject_id, cs.teacher_id FROM class_subjects cs JOIN subjects s ON s.id=cs.subject_id WHERE cs.class_id=? AND s.name='Mathématiques'").get(cls.id); if (!cs) continue;
    const cid = Number(db.prepare('INSERT INTO courses(class_id,subject_id,teacher_id,title,description) VALUES (?,?,?,?,?)').run(cls.id, cs.subject_id, cs.teacher_id, `Mathématiques — ${cname}`, 'Cours en ligne, exercices et quiz du semestre.').lastInsertRowid);
    ['Rappels et notions de base', 'Méthode et exemples', 'Exercices corrigés'].forEach((t, i) => db.prepare('INSERT INTO lessons(course_id,position,title,content) VALUES (?,?,?,?)').run(cid, i + 1, `Leçon ${i + 1} : ${t}`, `Contenu de la leçon « ${t} ». (Texte de démonstration.)`));
    const qid = Number(db.prepare('INSERT INTO quizzes(course_id,title,pass_percent) VALUES (?,?,?)').run(cid, 'Quiz de révision', 50).lastInsertRowid);
    [['Combien font 7 × 8 ?', ['54', '56', '58', '64'], 1], ['Quel nombre est pair ?', ['13', '21', '18', '27'], 2], ['La moitié de 90 est :', ['40', '45', '50', '35'], 1], ['12 + 15 = ?', ['27', '26', '28', '25'], 0]]
      .forEach(([text, opts, ok], i) => db.prepare('INSERT INTO quiz_questions(quiz_id,position,text,options,correct,points) VALUES (?,?,?,?,?,?)').run(qid, i + 1, text, JSON.stringify(opts), ok, 1));
    db.prepare('INSERT INTO homework(course_id,title,instructions,due_date) VALUES (?,?,?,?)').run(cid, 'Exercices de la semaine', 'Résoudre les exercices 1 à 5 et rédiger la réponse.', iso(addDays(10)));
  }

  /* visioconférence (liens Jitsi générés, non vérifiés) */
  const cls1 = db.prepare("SELECT id FROM classes WHERE name='3AC-A'").get();
  [['Cours de soutien en mathématiques', 'cours', cls1?.id ?? null, 2], ['Réunion parents-professeurs S1', 'reunion_parents', null, 14], ['Conseil de classe 2BAC', 'conseil', null, 20]]
    .forEach(([title, kind, cid, days], i) => db.prepare('INSERT INTO meetings(title,kind,provider,url,starts_at,duration_min,class_id,host_name) VALUES (?,?,?,?,?,?,?,?)')
      .run(title, kind, 'jitsi', `https://meet.jit.si/ErpScolaireDemo${i + 1}`, `${iso(addDays(days))}T${i === 1 ? '18:00' : '16:30'}`, i === 1 ? 90 : 45, cid, 'Direction'));

  /* dépenses (écritures comptables générées) */
  const exp = [['Loyer du bâtiment', 6131, 25000, 'virement'], ['Électricité et eau', 6125, 4200, 'virement'], ['Fournitures scolaires', 6121, 3100, 'especes'], ['Assurance multirisque', 6134, 5200, 'cheque'],
    ['Entretien et réparations', 6133, 2800, 'especes'], ['Publicité rentrée', 6145, 1500, 'carte'], ['Rémunérations du personnel (mois)', 6171, 62000, 'virement'], ['Charges sociales CNSS', 6174, 14000, 'virement']];
  exp.forEach(([label, code, amount, method], i) => createExpense({ date: iso(addDays(-5 - i * 3)), label, account: accountByCode(code), amount, payee: 'Fournisseur (fictif)', method }, null));
}
