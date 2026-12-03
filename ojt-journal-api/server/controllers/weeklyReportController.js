const { get, all, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { text, requireDate, requireFields, numberValue, dateRange } = require('../utils/validate');
const { requireStudent } = require('../utils/student');
const { assertStudentCanModify, writeAuditLog } = require('../utils/recordWorkflow');

function readReport(body) {
  requireFields(body, [['tasks_completed', 'Tasks completed']]);
  const weekNumber = Math.trunc(
    numberValue(body.week_number, 'Week number', { min: 1, max: 100, required: true })
  );
  const startDate = requireDate(body.start_date, 'Start date');
  const endDate = requireDate(body.end_date, 'End date');
  if (endDate < startDate) {
    throw new ApiError('End date cannot be earlier than the start date.', 400);
  }

  return {
    week_number: weekNumber,
    start_date: startDate,
    end_date: endDate,
    tasks_completed: text(body.tasks_completed),
    skills_acquired: text(body.skills_acquired) || null,
    challenges: text(body.challenges) || null,
    reflection: text(body.reflection) || null,
  };
}

async function listReports(req, res) {
  const student = await requireStudent(req);
  const { from, to } = dateRange(req.query.from, req.query.to);
  const search = text(req.query.search);

  const clauses = ['student_id = ?'];
  const params = [student.id];
  if (from) {
    clauses.push('start_date >= ?');
    params.push(from);
  }
  if (to) {
    clauses.push('end_date <= ?');
    params.push(to);
  }
  if (search) {
    const term = `%${search}%`;
    clauses.push(`(
      CAST(week_number AS TEXT) LIKE ? OR tasks_completed LIKE ? OR skills_acquired LIKE ?
      OR challenges LIKE ? OR reflection LIKE ?
    )`);
    params.push(term, term, term, term, term);
  }

  const reports = await all(
    `SELECT * FROM weekly_reports WHERE ${clauses.join(' AND ')}
     ORDER BY week_number DESC, id DESC`,
    params
  );
  res.json(reports);
}

async function getReport(req, res) {
  const student = await requireStudent(req);
  const report = await get('SELECT * FROM weekly_reports WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!report) throw new ApiError('Weekly report not found.', 404);
  res.json(report);
}

async function createReport(req, res) {
  const student = await requireStudent(req);
  const report = readReport(req.body);

  const duplicate = await get(
    'SELECT id FROM weekly_reports WHERE student_id = ? AND week_number = ?',
    [student.id, report.week_number]
  );
  if (duplicate) {
    throw new ApiError(`A report for Week ${report.week_number} already exists.`, 409);
  }

  const result = await run(
    `INSERT INTO weekly_reports (student_id, week_number, start_date, end_date, tasks_completed,
      skills_acquired, challenges, reflection) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      student.id,
      report.week_number,
      report.start_date,
      report.end_date,
      report.tasks_completed,
      report.skills_acquired,
      report.challenges,
      report.reflection,
    ]
  );
  const created = await get('SELECT * FROM weekly_reports WHERE id = ?', [result.id]);
  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'weekly_report',
    recordId: created.id,
    action: 'created',
    updatedValues: created,
    reason: 'Draft weekly report created.',
  });

  res.status(201).json(created);
}

async function updateReport(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT * FROM weekly_reports WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!existing) throw new ApiError('Weekly report not found.', 404);
  assertStudentCanModify(req, existing, 'This weekly report');

  const report = readReport(req.body);
  const duplicate = await get(
    'SELECT id FROM weekly_reports WHERE student_id = ? AND week_number = ? AND id <> ?',
    [student.id, report.week_number, req.params.id]
  );
  if (duplicate) {
    throw new ApiError(`Another report for Week ${report.week_number} already exists.`, 409);
  }

  await run(
    `UPDATE weekly_reports SET week_number = ?, start_date = ?, end_date = ?,
     tasks_completed = ?, skills_acquired = ?, challenges = ?, reflection = ?,
     updated_at = CURRENT_TIMESTAMP WHERE id = ? AND student_id = ?`,
    [
      report.week_number,
      report.start_date,
      report.end_date,
      report.tasks_completed,
      report.skills_acquired,
      report.challenges,
      report.reflection,
      req.params.id,
      student.id,
    ]
  );

  const updated = await get('SELECT * FROM weekly_reports WHERE id = ?', [req.params.id]);
  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'weekly_report',
    recordId: existing.id,
    action: 'updated',
    previousValues: existing,
    updatedValues: updated,
    reason: text(req.body.reason) || 'Draft weekly report updated.',
  });

  res.json(updated);
}

async function deleteReport(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT * FROM weekly_reports WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!existing) throw new ApiError('Weekly report not found.', 404);
  assertStudentCanModify(req, existing, 'This weekly report');

  const reason = text(req.body?.reason);
  if (!reason) throw new ApiError('A reason is required when deleting a weekly report.', 400);

  await run('DELETE FROM weekly_reports WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);

  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'weekly_report',
    recordId: existing.id,
    action: 'deleted',
    previousValues: existing,
    reason,
  });
  res.json({ message: 'Weekly report deleted successfully.' });
}

module.exports = {
  listReports,
  getReport,
  createReport,
  updateReport,
  deleteReport,
};
