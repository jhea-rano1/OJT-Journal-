const { get, all, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { text, requireDate, requireFields, dateRange } = require('../utils/validate');
const { requireStudent } = require('../utils/student');
const { assertStudentCanModify, writeAuditLog } = require('../utils/recordWorkflow');

function readReflection(body) {
  requireFields(body, [
    ['date', 'Date'],
    ['personal_reflection', 'Personal reflection'],
  ]);
  return {
    date: requireDate(body.date, 'Date'),
    new_skills: text(body.new_skills) || null,
    knowledge_gained: text(body.knowledge_gained) || null,
    challenges: text(body.challenges) || null,
    areas_for_improvement: text(body.areas_for_improvement) || null,
    personal_reflection: text(body.personal_reflection),
  };
}

async function listReflections(req, res) {
  const student = await requireStudent(req);
  const { from, to } = dateRange(req.query.from, req.query.to);
  const search = text(req.query.search);

  const clauses = ['student_id = ?'];
  const params = [student.id];
  if (from) {
    clauses.push('date >= ?');
    params.push(from);
  }
  if (to) {
    clauses.push('date <= ?');
    params.push(to);
  }
  if (search) {
    const term = `%${search}%`;
    clauses.push(`(
      new_skills LIKE ? OR knowledge_gained LIKE ? OR challenges LIKE ?
      OR areas_for_improvement LIKE ? OR personal_reflection LIKE ?
    )`);
    params.push(term, term, term, term, term);
  }

  const records = await all(
    `SELECT * FROM reflections WHERE ${clauses.join(' AND ')} ORDER BY date DESC, id DESC`,
    params
  );
  res.json(records);
}

async function getReflection(req, res) {
  const student = await requireStudent(req);
  const record = await get('SELECT * FROM reflections WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!record) throw new ApiError('Learning reflection not found.', 404);
  res.json(record);
}

async function createReflection(req, res) {
  const student = await requireStudent(req);
  const record = readReflection(req.body);
  const result = await run(
    `INSERT INTO reflections (student_id, date, new_skills, knowledge_gained, challenges,
      areas_for_improvement, personal_reflection) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      student.id,
      record.date,
      record.new_skills,
      record.knowledge_gained,
      record.challenges,
      record.areas_for_improvement,
      record.personal_reflection,
    ]
  );
  const created = await get('SELECT * FROM reflections WHERE id = ?', [result.id]);
  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'reflection',
    recordId: created.id,
    action: 'created',
    updatedValues: created,
    reason: 'Draft learning reflection created.',
  });

  res.status(201).json(created);
}

async function updateReflection(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT * FROM reflections WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!existing) throw new ApiError('Learning reflection not found.', 404);
  assertStudentCanModify(req, existing, 'This learning reflection');

  const record = readReflection(req.body);
  await run(
    `UPDATE reflections SET date = ?, new_skills = ?, knowledge_gained = ?, challenges = ?,
     areas_for_improvement = ?, personal_reflection = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND student_id = ?`,
    [
      record.date,
      record.new_skills,
      record.knowledge_gained,
      record.challenges,
      record.areas_for_improvement,
      record.personal_reflection,
      req.params.id,
      student.id,
    ]
  );

  const updated = await get('SELECT * FROM reflections WHERE id = ?', [req.params.id]);
  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'reflection',
    recordId: existing.id,
    action: 'updated',
    previousValues: existing,
    updatedValues: updated,
    reason: text(req.body.reason) || 'Draft learning reflection updated.',
  });

  res.json(updated);
}

async function deleteReflection(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT * FROM reflections WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!existing) throw new ApiError('Learning reflection not found.', 404);
  assertStudentCanModify(req, existing, 'This learning reflection');

  const reason = text(req.body?.reason);
  if (!reason) throw new ApiError('A reason is required when deleting a learning reflection.', 400);

  await run('DELETE FROM reflections WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);

  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'reflection',
    recordId: existing.id,
    action: 'deleted',
    previousValues: existing,
    reason,
  });

  res.json({ message: 'Learning reflection deleted successfully.' });
}

module.exports = {
  listReflections,
  getReflection,
  createReflection,
  updateReflection,
  deleteReflection,
};
