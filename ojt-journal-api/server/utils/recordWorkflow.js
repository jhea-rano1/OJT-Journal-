const { run } = require('../database');

const recordTypes = {
  attendance: {
    table: 'attendance',
    label: 'Attendance / DTR',
    timestampColumn: 'updated_at',
    dateColumn: 'date',
    summaryColumn: "time_in || ' to ' || time_out",
  },
  journal: {
    table: 'journals',
    label: 'Daily OJT Journal',
    timestampColumn: 'updated_at',
    dateColumn: 'entry_date',
    summaryColumn: 'assigned_tasks',
  },
  weekly_report: {
    table: 'weekly_reports',
    label: 'Weekly Accomplishment Report',
    timestampColumn: 'updated_at',
    dateColumn: 'start_date',
    summaryColumn: "'Week ' || week_number || ': ' || tasks_completed",
  },
  reflection: {
    table: 'reflections',
    label: 'Learning Reflection',
    timestampColumn: 'updated_at',
    dateColumn: 'date',
    summaryColumn: 'personal_reflection',
  },
  photo: {
    table: 'photos',
    label: 'Photo Documentation',
    timestampColumn: null,
    dateColumn: 'activity_date',
    summaryColumn: 'caption',
  },
};

function getRecordType(value) {
  return recordTypes[value] || null;
}

function statusLabel(status) {
  if (status === 'submitted') return 'Submitted';
  if (status === 'approved') return 'Approved';
  return 'Draft';
}

function assertStudentCanModify(req, record, label = 'This record') {
  if (req.student.role !== 'student') return;
  if (record.status !== 'draft') {
    const ApiError = require('./ApiError');
    throw new ApiError(
      `${label} is ${statusLabel(record.status).toLowerCase()} and can no longer be edited or deleted. Submit a correction request instead.`,
      403
    );
  }
}

async function writeAuditLog(req, options) {
  await run(
    `INSERT INTO audit_logs (
      student_id, record_type, record_id, action, previous_values,
      updated_values, performed_by, performed_by_name, reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      options.studentId,
      options.recordType,
      options.recordId,
      options.action,
      options.previousValues ? JSON.stringify(options.previousValues) : null,
      options.updatedValues ? JSON.stringify(options.updatedValues) : null,
      req.student ? req.student.id : null,
      req.student ? req.student.full_name : null,
      options.reason || null,
    ]
  );
}

module.exports = { recordTypes, getRecordType, statusLabel, assertStudentCanModify, writeAuditLog };
