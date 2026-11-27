const { get, all, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { text, requireDate, requireFields, dateRange } = require('../utils/validate');
const { requireStudent } = require('../utils/student');
const { assertStudentCanModify, writeAuditLog } = require('../utils/recordWorkflow');

function readJournal(body) {
  requireFields(body, [
    ['entry_date', 'Date'],
    ['assigned_tasks', 'Assigned tasks'],
    ['activities_performed', 'Activities performed'],
  ]);
  return {
    entry_date: requireDate(body.entry_date, 'Date'),
    assigned_tasks: text(body.assigned_tasks),
    activities_performed: text(body.activities_performed),
    skills_learned: text(body.skills_learned) || null,
    challenges: text(body.challenges) || null,
    solutions: text(body.solutions) || null,
    reflection: text(body.reflection) || null,
  };
}

async function listJournals(req, res) {
  const student = await requireStudent(req);
  const { from, to } = dateRange(req.query.from, req.query.to);
  const search = text(req.query.search);

  const clauses = ['student_id = ?'];
  const params = [student.id];

  if (from) {
    clauses.push('entry_date >= ?');
    params.push(from);
  }
  if (to) {
    clauses.push('entry_date <= ?');
    params.push(to);
  }
  if (search) {
    const term = `%${search}%`;
    clauses.push(`(
      assigned_tasks LIKE ? OR activities_performed LIKE ? OR skills_learned LIKE ?
      OR challenges LIKE ? OR solutions LIKE ? OR reflection LIKE ?
    )`);
    params.push(term, term, term, term, term, term);
  }

  const journals = await all(
    `SELECT * FROM journals WHERE ${clauses.join(' AND ')}
     ORDER BY entry_date DESC, id DESC`,
    params
  );
  res.json(journals);
}

async function getJournal(req, res) {
  const student = await requireStudent(req);
  const journal = await get('SELECT * FROM journals WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!journal) throw new ApiError('Journal entry not found.', 404);
  res.json(journal);
}

async function createJournal(req, res) {
  const student = await requireStudent(req);
  const journal = readJournal(req.body);
  const result = await run(
    `INSERT INTO journals (student_id, entry_date, assigned_tasks, activities_performed,
      skills_learned, challenges, solutions, reflection)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      student.id,
      journal.entry_date,
      journal.assigned_tasks,
      journal.activities_performed,
      journal.skills_learned,
      journal.challenges,
      journal.solutions,
      journal.reflection,
    ]
  );

  const created = await get('SELECT * FROM journals WHERE id = ?', [result.id]);
  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'journal',
    recordId: created.id,
    action: 'created',
    updatedValues: created,
    reason: 'Draft journal entry created.',
  });

  res.status(201).json(created);
}

async function updateJournal(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT * FROM journals WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!existing) throw new ApiError('Journal entry not found.', 404);
  assertStudentCanModify(req, existing, 'This journal entry');

  const journal = readJournal(req.body);
  await run(
    `UPDATE journals SET entry_date = ?, assigned_tasks = ?, activities_performed = ?,
     skills_learned = ?, challenges = ?, solutions = ?, reflection = ?,
     updated_at = CURRENT_TIMESTAMP WHERE id = ? AND student_id = ?`,
    [
      journal.entry_date,
      journal.assigned_tasks,
      journal.activities_performed,
      journal.skills_learned,
      journal.challenges,
      journal.solutions,
      journal.reflection,
      req.params.id,
      student.id,
    ]
  );

  const updated = await get('SELECT * FROM journals WHERE id = ?', [req.params.id]);
  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'journal',
    recordId: existing.id,
    action: 'updated',
    previousValues: existing,
    updatedValues: updated,
    reason: text(req.body.reason) || 'Draft journal entry updated.',
  });

  res.json(updated);
}

async function deleteJournal(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT * FROM journals WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!existing) throw new ApiError('Journal entry not found.', 404);
  assertStudentCanModify(req, existing, 'This journal entry');

  const reason = text(req.body?.reason);
  if (!reason) throw new ApiError('A reason is required when deleting a journal entry.', 400);

  await run('DELETE FROM journals WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);

  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'journal',
    recordId: existing.id,
    action: 'deleted',
    previousValues: existing,
    reason,
  });

  res.json({ message: 'Journal entry deleted successfully.' });
}

module.exports = {
  listJournals,
  getJournal,
  createJournal,
  updateJournal,
  deleteJournal,
};
