import { registerMeetings } from './meetings.js';
import { registerElearning } from './elearning.js';
import { registerDiscipline } from './discipline.js';
import { db, tx } from '../db.js';
import { can, audit, visibleStudentIds, visibleClassIds } from '../auth.js';
import { err, today, coerce, T, I, R, D, B, E, dbMsg, inList } from '../core.js';

const MANAGE = ['admin', 'directeur', 'secretaire'];
const TEACHING = ['admin', 'directeur', 'enseignant'];

export function registerSchoolLife(api) {
  registerDiscipline(api);
  registerElearning(api);
  registerMeetings(api);
  void R; void B; void MANAGE; void TEACHING;
}
