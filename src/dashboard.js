import { db } from './db.js';
import { can, visibleClassIds, visibleStudentIds } from './auth.js';
import { classResults, periodRange } from './grades.js';
import { today } from './core.js';

const all = (sql, ...params) => db.prepare(sql).all(...params);
const one = (sql, ...params) => db.prepare(sql).get(...params);

export function dashboardOverview(user, query) {
  const years = all('SELECT * FROM years ORDER BY current DESC, start_date DESC, id DESC');
  const year = query.year ? years.find((y) => String(y.id) === query.year) : years[0];
  const period = query.period ?? '0';
  const cycle = query.cycle ?? '';
  if ((query.year && !year) || !['0', '1', '2'].includes(period) ||
      !['', 'primaire', 'college', 'lycee'].includes(cycle)) return null;

  const school = one('SELECT name, name_ar, city FROM school WHERE id=1');
  const startEnd = year && periodRange(year, Number(period));
  const [start, end] = startEnd || [null, null];
  const out = { school, years, year, start, end, period, calendar: [] };
  if (query.summary === '1') return out;
  if (start) {
    out.calendar.push({ date: start, label: 'Début de période' }, { date: end, label: 'Fin de période' });
    if (period === '0') out.calendar.push({ date: periodRange(year, 2)[0], label: 'Début du semestre 2' });
  }
  const meetings = (classIds) => {
    const events = all(`SELECT m.title,substr(m.starts_at,1,10) date,m.class_id FROM meetings m
      WHERE substr(m.starts_at,1,10) BETWEEN ? AND ? ORDER BY m.starts_at`, start, end);
    return events.filter((m) => m.class_id == null || classIds.includes(m.class_id)).slice(0, 6)
      .map(({ title, date }) => ({ label: title, date, page: 'meetings' }));
  };
  const staff = can(user, 'parents', 'read');
  if (!staff) {
    if (user.role === 'enseignant') {
      out.classes = all(`SELECT DISTINCT c.id, c.name FROM classes c JOIN class_subjects cs ON cs.class_id=c.id
        WHERE c.year_id=? AND cs.teacher_id=? ORDER BY c.name`, year?.id ?? null, user.ref_id);
    } else {
      const ids = visibleStudentIds(user);
      const child = db.prepare(`SELECT s.id, s.first_name, s.last_name, c.name class_name
        FROM students s LEFT JOIN enrollments e ON e.student_id=s.id AND e.year_id=?
        LEFT JOIN classes c ON c.id=e.class_id WHERE s.id=?`);
      out.children = ids.map((id) => child.get(year?.id ?? null, id));
      if (can(user, 'invoices', 'read')) {
        const balance = db.prepare(`SELECT COALESCE(SUM(MAX(i.amount-i.discount-COALESCE((
          SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id
        ),0),0)),0) outstanding FROM invoices i
          WHERE i.student_id=? AND i.cancelled=0 AND COALESCE(i.issue_date,i.due_date) BETWEEN ? AND ?`);
        out.family = { outstanding: ids.reduce((sum, id) => sum + balance.get(id, start, end).outstanding, 0) };
      }
    }
    out.calendar.push(...meetings(out.classes?.map((c) => c.id) ?? visibleClassIds(user) ?? []));
    return out;
  }

  out.options = all(`SELECT c.id, c.name, l.cycle FROM classes c JOIN levels l ON l.id=c.level_id
    WHERE c.year_id=? ORDER BY l.position,c.name`, year?.id ?? null);
  const options = out.options.filter((c) => !cycle || c.cycle === cycle);
  if (query.class && !options.some((c) => String(c.id) === query.class)) return null;
  const classId = query.class ? Number(query.class) : null;
  const params = [year?.id ?? null, cycle || null, classId];
  const scope = `WITH scoped_classes AS (
    SELECT c.id,c.main_teacher_id,l.name,l.name_ar,l.cycle,l.position FROM classes c JOIN levels l ON c.level_id=l.id
    WHERE c.year_id=?1 AND (?2 IS NULL OR l.cycle=?2) AND (?3 IS NULL OR c.id=?3)
  ), scoped AS (
    SELECT e.student_id,e.class_id,e.date_in,e.status FROM enrollments e JOIN scoped_classes c ON c.id=e.class_id
  )`;
  const select = (sql, ...extra) => db.prepare(scope + ' ' + sql)
    .all(Object.fromEntries([...params, ...extra].map((v, i) => [String(i + 1), v])));
  out.by_level = select(`SELECT c.name,c.name_ar,c.cycle,COUNT(e.student_id) n FROM scoped_classes c
    LEFT JOIN scoped e ON e.class_id=c.id AND e.status='inscrit'
    GROUP BY c.position,c.name,c.name_ar,c.cycle ORDER BY c.position`);
  out.by_cycle = Object.entries(out.by_level.reduce((total, row) => {
    total[row.cycle] = (total[row.cycle] ?? 0) + row.n;
    return total;
  }, {})).map(([cycle, n]) => ({ cycle, n }));
  out.counts = {
    students: out.by_level.reduce((total, row) => total + row.n, 0),
    parents: select(`SELECT COUNT(DISTINCT p.parent_id) n FROM scoped e
      JOIN student_parents p ON p.student_id=e.student_id WHERE e.status='inscrit'`)[0].n,
    teachers: select(`SELECT COUNT(DISTINCT t.id) n FROM scoped_classes c LEFT JOIN class_subjects cs ON cs.class_id=c.id
      JOIN teachers t ON t.id=cs.teacher_id OR t.id=c.main_teacher_id
      WHERE t.active=1`)[0].n,
    classes: query.class ? 1 : options.length,
  };
  if (can(user, 'staff', 'read')) out.counts.staff = one('SELECT COUNT(*) n FROM staff WHERE active=1').n;
  out.enrollments = select(`SELECT substr(date_in,1,7) month, COUNT(*) total FROM scoped
    WHERE date_in BETWEEN ?4 AND ?5 AND status <> 'preinscrit' GROUP BY 1 ORDER BY 1`, start, end);
  out.attendance = select(`SELECT COUNT(*) FILTER (WHERE kind='absence') absences,
    COUNT(*) FILTER (WHERE kind='retard') delays
    FROM attendance a JOIN scoped e ON e.student_id=a.student_id WHERE a.date BETWEEN ?4 AND ?5`, start, end)[0];
  const roll = select(`SELECT SUM(r.expected) expected,SUM(r.absent) absent,COUNT(*) sessions
    FROM attendance_rolls r JOIN scoped_classes c ON c.id=r.class_id WHERE r.date BETWEEN ?4 AND ?5`, start, end)[0];
  out.attendance.sessions = roll.sessions;
  out.attendance.rate = roll.expected ? (roll.expected - roll.absent) / roll.expected : null;
  const reportClasses = options.filter((c) => !classId || c.id === classId);
  out.calendar.push(...meetings(reportClasses.map((c) => c.id)));
  if (['admin', 'directeur', 'secretaire'].includes(user.role)) {
    out.results = reportClasses.reduce((total, c) => {
      const { stats } = classResults(c.id, Number(period));
      total.graded += stats.graded;
      total.passing += stats.passing;
      return total;
    }, { graded: 0, passing: 0 });
  }
  if (can(user, 'fee_plans', 'read')) {
    const invoices = `, scoped_invoices AS (
      SELECT i.id,i.due_date,i.amount-i.discount billed,
        COALESCE((SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id),0) paid
      FROM invoices i JOIN scoped e ON e.student_id=i.student_id
      WHERE i.cancelled=0 AND COALESCE(i.issue_date,i.due_date) BETWEEN ?4 AND ?5
    )`;
    const finance = (sql) => select(invoices + ' ' + sql, start, end, today());
    out.finance = finance(`SELECT COALESCE(SUM(billed),0) billed, COALESCE(SUM(paid),0) collected,
      COALESCE(SUM(MAX(billed-paid,0)),0) outstanding,
      COUNT(*) FILTER (WHERE due_date<?6 AND billed-paid>0.005) overdue,
      COALESCE(SUM(billed-paid) FILTER (WHERE due_date<?6 AND billed-paid>0.005),0) overdue_amount,
      COALESCE(SUM(billed-paid) FILTER (WHERE due_date>=?6 AND billed-paid>0.005),0) forecast
      FROM scoped_invoices`)[0];
    out.finance.months = select(`SELECT substr(p.paid_on,1,7) month,SUM(p.amount) total
      FROM valid_payments p JOIN invoices i ON i.id=p.invoice_id JOIN scoped e ON i.student_id=e.student_id
      WHERE i.cancelled=0 AND p.paid_on BETWEEN ?4 AND ?5 GROUP BY 1 ORDER BY 1`, start, end);
    out.finance.due = finance(`SELECT due_date date,COUNT(*) count,SUM(billed-paid) amount FROM scoped_invoices
      WHERE due_date>=?6 AND billed-paid>0.005 GROUP BY due_date ORDER BY due_date LIMIT 5`);
    out.finance.projected = finance(`SELECT substr(due_date,1,7) month,SUM(billed-paid) total FROM scoped_invoices
      WHERE due_date>=?6 AND billed-paid>0.005 GROUP BY 1 ORDER BY 1`);
  }
  if (can(user, 'loans', 'read')) out.loans_open = one('SELECT COUNT(*) n FROM loans WHERE returned_on IS NULL').n;
  if (can(user, 'audit_log', 'read')) out.activity = all(`SELECT at,action,entity FROM audit_log
    WHERE date(at) BETWEEN ? AND ? ORDER BY id DESC LIMIT 5`, start, end);
  return out;
}
