const { get, all, run } = require('../database');
const ApiError = require('../utils/ApiError');
const {
  requireDate,
  requireTime,
  calculateHours,
  dateRange,
  text,
} = require('../utils/validate');
const { requireStudent } = require('../utils/student');
const { assertStudentCanModify, writeAuditLog } = require('../utils/recordWorkflow');

function readAttendance(body) {
  const date = requireDate(body.date, 'Date');
  const timeIn = requireTime(body.time_in, 'Time in');
  const timeOut = requireTime(body.time_out, 'Time out');
  return {
    date,
    time_in: timeIn,
    time_out: timeOut,
    total_hours: calculateHours(timeIn, timeOut),
  };
}

async function listAttendance(req, res) {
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
    clauses.push('date LIKE ?');
    params.push(`%${search}%`);
  }

  const records = await all(
    `SELECT * FROM attendance WHERE ${clauses.join(' AND ')} ORDER BY date DESC, id DESC`,
    params
  );
  res.json(records);
}

async function createAttendance(req, res) {
  const student = await requireStudent(req);
  const record = readAttendance(req.body);

  const duplicate = await get('SELECT id FROM attendance WHERE student_id = ? AND date = ?', [
    student.id,
    record.date,
  ]);
  if (duplicate) {
    throw new ApiError(
      `An attendance record for ${record.date} already exists. Please edit that record instead.`,
      409
    );
  }

  const result = await run(
    `INSERT INTO attendance (student_id, date, time_in, time_out, total_hours)
     VALUES (?, ?, ?, ?, ?)`,
    [student.id, record.date, record.time_in, record.time_out, record.total_hours]
  );

  const created = await get('SELECT * FROM attendance WHERE id = ?', [result.id]);
  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'attendance',
    recordId: created.id,
    action: 'created',
    updatedValues: created,
    reason: 'Draft attendance record created.',
  });

  res.status(201).json(created);
}

async function updateAttendance(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT * FROM attendance WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!existing) throw new ApiError('Attendance record not found.', 404);
  assertStudentCanModify(req, existing, 'This attendance record');

  const reason = text(req.body.reason);
  if (!reason) {
    throw new ApiError('A reason is required for attendance corrections.', 400);
  }

  const record = readAttendance(req.body);
  const duplicate = await get(
    'SELECT id FROM attendance WHERE student_id = ? AND date = ? AND id <> ?',
    [student.id, record.date, req.params.id]
  );
  if (duplicate) {
    throw new ApiError(
      `Another attendance record for ${record.date} already exists. Duplicate dates are not allowed.`,
      409
    );
  }

  await run(
    `UPDATE attendance SET date = ?, time_in = ?, time_out = ?, total_hours = ?,
     updated_at = CURRENT_TIMESTAMP WHERE id = ? AND student_id = ?`,
    [record.date, record.time_in, record.time_out, record.total_hours, req.params.id, student.id]
  );

  const updated = await get('SELECT * FROM attendance WHERE id = ?', [req.params.id]);
  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'attendance',
    recordId: existing.id,
    action: 'updated',
    previousValues: existing,
    updatedValues: updated,
    reason,
  });

  res.json(updated);
}

async function deleteAttendance(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT * FROM attendance WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!existing) throw new ApiError('Attendance record not found.', 404);
  assertStudentCanModify(req, existing, 'This attendance record');

  const reason = text(req.body?.reason);
  if (!reason) {
    throw new ApiError('A reason is required when deleting an attendance record.', 400);
  }

  await run('DELETE FROM attendance WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);

  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'attendance',
    recordId: existing.id,
    action: 'deleted',
    previousValues: existing,
    reason,
  });

  res.json({ message: 'Attendance record deleted successfully.' });
}

module.exports = {
  listAttendance,
  createAttendance,
  updateAttendance,
  deleteAttendance,
};
