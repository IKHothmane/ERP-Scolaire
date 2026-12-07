/* Compléments fictifs pour les écrans récents (appelé uniquement en mode démonstration, après seed()). */
import { db, tx } from '../db.js';
import { hashPassword } from '../auth.js';
import { DEMO } from '../mode.js';
import { DEMO_PASSWORD } from '../seed.js';

export function seedDemoExtras() {
  if (!DEMO) return;
  const hash = hashPassword(DEMO_PASSWORD);
  const all = (sql, ...p) => db.prepare(sql).all(...p);
  const run = (sql, ...p) => db.prepare(sql).run(...p);
  tx(() => {
    for (const [profile, role, name] of [['caissier', 'comptable', 'Caisse (démo)'], ['surveillant', 'secretaire', 'Surveillance (démo)'], ['bibliothecaire', 'secretaire', 'Bibliothèque (démo)'], ['resp_transport', 'secretaire', 'Transport (démo)']]) {
      run('INSERT OR IGNORE INTO users(email,name,role,profile,password_hash) VALUES (?,?,?,?,?)', `${profile}@demo.local`, name, role, profile, hash);
    }
    for (const y of all('SELECT * FROM years WHERE current=1')) {
      run('INSERT INTO year_periods(year_id,name,start_date,end_date) VALUES (?,?,?,?)', y.id, 'Semestre 1', y.start_date, '2027-01-31');
      run('INSERT INTO year_periods(year_id,name,start_date,end_date) VALUES (?,?,?,?)', y.id, 'Semestre 2', '2027-02-01', y.end_date);
      run("UPDATE years SET sem2_start='2027-02-01' WHERE id=?", y.id);
      run('UPDATE courses SET year_id=?', y.id);
    }
    run("UPDATE school SET type='groupe', director='Direction (fictive)', massar_code='00000X', website='https://ecole.example'");
    const levels = all('SELECT id FROM levels ORDER BY position');
    [['Adam', 'M', 'nouvelle'], ['Lina', 'F', 'nouvelle'], ['Rayan', 'M', 'entretien'], ['Salma', 'F', 'entretien'], ['Yassine', 'M', 'attente'], ['Hiba', 'F', 'acceptee'], ['Anas', 'M', 'acceptee'], ['Nour', 'F', 'refusee']]
      .forEach(([first, gender, status], i) => {
        for (const y of all('SELECT id FROM years WHERE current=1')) {
          run('INSERT INTO admissions(year_id,level_id,first_name,last_name,gender,birth_date,parent_name,parent_phone,status,source,test_score,documents) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
            y.id, levels[i % levels.length].id, first, 'Fictif', gender, `201${5 + (i % 4)}-03-1${i}`, 'Parent Fictif', `060000000${i}`, status, i % 2 ? 'en_ligne' : 'sur_place', status === 'nouvelle' ? null : 12 + (i % 6),
            JSON.stringify(['acte_naissance', 'photos', 'bulletins', 'cin_tuteur'].slice(0, 1 + (i % 4))));
        }
      });
    // Leçons lues, devoirs remis (dont certains à corriger) et résultats de quiz.
    for (const course of all('SELECT * FROM courses')) {
      const students = all("SELECT id FROM students WHERE class_id=? AND status='inscrit' ORDER BY id LIMIT 12", course.class_id);
      students.forEach((s, i) => {
        for (const l of all('SELECT id FROM lessons WHERE course_id=? ORDER BY position LIMIT ?', course.id, 1 + (i % 3))) run('INSERT OR IGNORE INTO lesson_views(lesson_id,student_id) VALUES (?,?)', l.id, s.id);
        for (const h of all('SELECT id FROM homework WHERE course_id=?', course.id)) {
          if (i % 4 === 3) continue;
          run('INSERT OR IGNORE INTO homework_submissions(homework_id,student_id,content,submitted_on,grade,feedback) VALUES (?,?,?,date(\'now\'),?,?)', h.id, s.id, 'Réponses rédigées (exemple fictif).', i % 2 ? 11 + (i % 8) : null, i % 2 ? 'Bon travail' : null);
        }
        for (const q of all('SELECT quiz_id AS id, SUM(points) AS max FROM quiz_questions WHERE quiz_id IN (SELECT id FROM quizzes WHERE course_id=?) GROUP BY quiz_id', course.id)) run('INSERT INTO quiz_attempts(quiz_id,student_id,score,max_score) VALUES (?,?,?,?)', q.id, s.id, Math.round(q.max * (1 + (i % 4)) / 4), q.max);
      });
    }
    // Historique d'exemple : statuts SIMULÉS (rien n'a été envoyé).
    all('SELECT p.id, p.first_name, p.last_name, p.phone, sp.student_id FROM parents p JOIN student_parents sp ON sp.parent_id=p.id GROUP BY p.id ORDER BY p.id DESC LIMIT 12').forEach((p, i) => {
      const [status, state] = [['sent', null], ['sent', 'delivered'], ['sent', 'read'], ['failed', null]][i % 4];
      run("INSERT INTO messages(channel,parent_id,student_id,phone,body,status,state,provider,recipient,simulated,error) VALUES (?,?,?,?,?,?,?,'demo',?,1,?)",
        i % 3 ? 'whatsapp' : 'sms', p.id, p.student_id, p.phone || '—', `Bonjour ${p.first_name} ${p.last_name}, le bulletin est disponible (exemple fictif).`, status, state, `${p.last_name} ${p.first_name}`, status === 'failed' ? 'Échec simulé' : null);
    });
    for (const u of all("SELECT id, name, ref_id FROM users WHERE role='parent' ORDER BY id LIMIT 3")) {
      run("INSERT INTO messages(channel,parent_id,phone,body,subject,status,state,provider,recipient,user_id) VALUES ('interne',?,'compte',?,?,'sent','delivered','interne',?,?)",
        u.ref_id, 'Bienvenue sur votre espace parent (message de démonstration).', 'Bienvenue', u.name, u.id);
    }
    // Messages préparés en file d'attente : aucun envoi réel en démonstration.
    all('SELECT p.id, p.first_name, p.last_name, p.phone, sp.student_id FROM parents p JOIN student_parents sp ON sp.parent_id=p.id GROUP BY p.id LIMIT 15').forEach((p) => {
      run("INSERT INTO messages(channel,parent_id,student_id,phone,body,status,provider) VALUES ('whatsapp',?,?,?,?,'queued','outbox')", p.id, p.student_id, p.phone || '—', `Bonjour ${p.first_name} ${p.last_name}, réunion parents-professeurs prévue prochainement (message de démonstration).`);
    });
  });
}
