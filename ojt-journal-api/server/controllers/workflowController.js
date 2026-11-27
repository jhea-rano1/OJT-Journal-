const { get, all, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { text, requireFields } = require('../utils/validate');
const { getRecordType, recordTypes, writeAuditLog } = require('../utils/recordWorkflow');

function recordNotFound() {
  return new ApiError('Record not found.', 404);
}

async function loadOwnedRecord(recordType, recordId, studentId) {
  const config = getRecordType(recordType);
  if (!config) throw new ApiError('Unsupported record type.', 400);

  const record = await get(
    `SELECT * FROM ${config.table} WHERE id = ? AND student_id = ?`,
    [recordId, studentId]
  );
  if (!record) throw recordNotFound();
  return { config, record };
}

async function submitRecord(req, res) {
  const { config, record } = await loadOwnedRecord(
    req.params.recordType,
    req.params.id,
    req.student.id
  );

  if (record.status !== 'draft') {
    throw new ApiError('Only draft records can be submitted.', 400);
  }

  const timestampUpdate = config.timestampColumn
    ? `, ${config.timestampColumn} = CURRENT_TIMESTAMP`
    : '';

  await run(
    `UPDATE ${config.table}
     SET status = 'submitted', submitted_at = CURRENT_TIMESTAMP${timestampUpdate}
     WHERE id = ? AND student_id = ?`,
    [record.id, req.student.id]
  );

  const updated = await get(`SELECT * FROM ${config.table} WHERE id = ?`, [record.id]);
  await writeAuditLog(req, {
    studentId: record.student_id,
    recordType: req.params.recordType,
    recordId: record.id,
    action: 'submitted',
    previousValues: record,
    updatedValues: updated,
    reason: 'Student submitted the record for review.',
  });

  res.json(updated);
}

async function requestCorrection(req, res) {
  requireFields(req.body, [
    ['record_type', 'Record type'],
    ['record_id', 'Record ID'],
    ['reason', 'Reason for correction'],
    ['requested_changes', 'Requested changes'],
  ]);

  const recordType = text(req.body.record_type);
  const recordId = Number(req.body.record_id);
  const reason = text(req.body.reason);
  const requestedChanges = text(req.body.requested_changes);
  const config = getRecordType(recordType);
  if (!config) throw new ApiError('Unsupported record type.', 400);
  if (!Number.isInteger(recordId) || recordId < 1) {
    throw new ApiError('A valid record ID is required.', 400);
  }

  const record = await get(
    `SELECT * FROM ${config.table} WHERE id = ? AND student_id = ?`,
    [recordId, req.student.id]
  );
  if (!record) throw recordNotFound();

  if (!['submitted', 'approved'].includes(record.status)) {
    throw new ApiError('Correction requests can only be made for submitted or approved records.', 400);
  }

  const pending = await get(
    `SELECT id FROM correction_requests
     WHERE student_id = ? AND record_type = ? AND record_id = ? AND request_status = 'pending'`,
    [req.student.id, recordType, recordId]
  );
  if (pending) {
    throw new ApiError('A correction request for this record is already pending review.', 409);
  }

  const result = await run(
    `INSERT INTO correction_requests (
      student_id, record_type, record_id, reason, requested_changes, request_status
    ) VALUES (?, ?, ?, ?, ?, 'pending')`,
    [req.student.id, recordType, recordId, reason, requestedChanges]
  );

  const request = await get(
    `SELECT cr.*, s.full_name AS student_name, s.student_id AS student_number
     FROM correction_requests cr
     JOIN students s ON s.id = cr.student_id
     WHERE cr.id = ?`,
    [result.id]
  );

  await writeAuditLog(req, {
    studentId: req.student.id,
    recordType,
    recordId,
    action: 'correction_requested',
    previousValues: record,
    updatedValues: { request_id: result.id, reason, requested_changes: requestedChanges },
    reason,
  });

  res.status(201).json(request);
}

async function getSupervisorStudentIds(supervisorEmail) {
  const rows = await all(
    'SELECT student_id FROM supervisors WHERE LOWER(email) = LOWER(?)',
    [supervisorEmail]
  );
  return rows.map((row) => row.student_id);
}

async function listCorrections(req, res) {
  let clauses = [];
  let params = [];

  if (req.student.role === 'student') {
    clauses.push('cr.student_id = ?');
    params.push(req.student.id);
  } else if (req.student.role === 'supervisor') {
    const studentIds = await getSupervisorStudentIds(req.student.email);
    if (studentIds.length === 0) {
      return res.json([]);
    }
    clauses.push(`cr.student_id IN (${studentIds.map(() => '?').join(',')})`);
    params.push(...studentIds);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const requests = await all(
    `SELECT cr.*, s.full_name AS student_name, s.student_id AS student_number
     FROM correction_requests cr
     JOIN students s ON s.id = cr.student_id
     ${where}
     ORDER BY cr.created_at DESC, cr.id DESC`,
    params
  );

  res.json(requests);
}

async function reviewCorrection(req, res) {
  const request = await get(
    `SELECT cr.*, s.full_name AS student_name, s.student_id AS student_number
     FROM correction_requests cr
     JOIN students s ON s.id = cr.student_id
     WHERE cr.id = ?`,
    [req.params.id]
  );
  if (!request) throw new ApiError('Correction request not found.', 404);
  if (request.request_status !== 'pending') {
    throw new ApiError('This correction request has already been reviewed.', 409);
  }

  if (req.student.role === 'supervisor') {
    const studentIds = await getSupervisorStudentIds(req.student.email);
    if (!studentIds.includes(request.student_id)) {
      throw new ApiError('You are not assigned to this student.', 403);
    }
  }

  requireFields(req.body, [['request_status', 'Review status']]);
  const reviewStatus = text(req.body.request_status);
  if (!['approved', 'rejected'].includes(reviewStatus)) {
    throw new ApiError('Review status must be approved or rejected.', 400);
  }
  const reviewComment = text(req.body.review_comment) || null;
  const config = getRecordType(request.record_type);
  if (!config) throw new ApiError('Unsupported record type.', 400);

  await run(
    `UPDATE correction_requests
     SET request_status = ?, reviewed_by = ?, reviewer_name = ?, review_comment = ?,
         reviewed_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [reviewStatus, req.student.id, req.student.full_name, reviewComment, request.id]
  );

  let record = await get(
    `SELECT * FROM ${config.table} WHERE id = ? AND student_id = ?`,
    [request.record_id, request.student_id]
  );
  const previousRecord = record;

  if (reviewStatus === 'approved' && record) {
    await run(
      `UPDATE ${config.table}
       SET status = 'draft', approved_at = NULL
       ${config.timestampColumn ? `, ${config.timestampColumn} = CURRENT_TIMESTAMP` : ''}
       WHERE id = ? AND student_id = ?`,
      [request.record_id, request.student_id]
    );
    record = await get(
      `SELECT * FROM ${config.table} WHERE id = ? AND student_id = ?`,
      [request.record_id, request.student_id]
    );
  }

  await writeAuditLog(req, {
    studentId: request.student_id,
    recordType: request.record_type,
    recordId: request.record_id,
    action: reviewStatus === 'approved' ? 'correction_approved' : 'correction_rejected',
    previousValues: previousRecord,
    updatedValues: {
      request_id: request.id,
      request_status: reviewStatus,
      review_comment: reviewComment,
    },
    reason: request.reason,
  });

  const updated = await get(
    `SELECT cr.*, s.full_name AS student_name, s.student_id AS student_number
     FROM correction_requests cr
     JOIN students s ON s.id = cr.student_id
     WHERE cr.id = ?`,
    [request.id]
  );

  res.json(updated);
}

async function listSubmittedRecords(req, res) {
  let allowedStudentIds = null;

  if (req.student.role === 'supervisor') {
    allowedStudentIds = await getSupervisorStudentIds(req.student.email);
    if (allowedStudentIds.length === 0) return res.json([]);
  }

  const records = [];

  for (const [recordType, config] of Object.entries(recordTypes)) {
    const params = [];
    let where = "r.status = 'submitted'";
    if (allowedStudentIds) {
      where += ` AND r.student_id IN (${allowedStudentIds.map(() => '?').join(',')})`;
      params.push(...allowedStudentIds);
    }

    const rows = await all(
      `SELECT r.id, r.student_id, r.status, r.submitted_at,
              r.${config.dateColumn} AS record_date,
              ${config.summaryColumn} AS summary,
              s.full_name AS student_name, s.student_id AS student_number
       FROM ${config.table} r
       JOIN students s ON s.id = r.student_id
       WHERE ${where}
       ORDER BY r.submitted_at DESC, r.id DESC`,
      params
    );

    for (const row of rows) {
      records.push({ ...row, record_type: recordType });
    }
  }

  records.sort((a, b) => String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')));
  res.json(records);
}

async function reviewRecord(req, res) {
  const config = getRecordType(req.params.recordType);
  if (!config) throw new ApiError('Unsupported record type.', 400);

  const record = await get(`SELECT * FROM ${config.table} WHERE id = ?`, [req.params.id]);
  if (!record) throw new ApiError('Record not found.', 404);

  if (req.student.role === 'supervisor') {
    const studentIds = await getSupervisorStudentIds(req.student.email);
    if (!studentIds.includes(record.student_id)) {
      throw new ApiError('You are not assigned to this student.', 403);
    }
  }

  if (record.status !== 'submitted') {
    throw new ApiError('Only submitted records can be reviewed.', 400);
  }

  requireFields(req.body, [['review_status', 'Review status']]);
  const reviewStatus = text(req.body.review_status);
  if (!['approved', 'draft'].includes(reviewStatus)) {
    throw new ApiError('Review status must be approved or draft.', 400);
  }
  const reviewComment = text(req.body.review_comment) || null;
  const timestampUpdate = config.timestampColumn
    ? `, ${config.timestampColumn} = CURRENT_TIMESTAMP`
    : '';

  await run(
    `UPDATE ${config.table}
     SET status = ?, approved_at = ${reviewStatus === 'approved' ? 'CURRENT_TIMESTAMP' : 'NULL'}${timestampUpdate}
     WHERE id = ?`,
    [reviewStatus, record.id]
  );

  const updated = await get(`SELECT * FROM ${config.table} WHERE id = ?`, [record.id]);

  await writeAuditLog(req, {
    studentId: record.student_id,
    recordType: req.params.recordType,
    recordId: record.id,
    action: reviewStatus === 'approved' ? 'record_approved' : 'record_returned',
    previousValues: record,
    updatedValues: updated,
    reason: reviewComment || (reviewStatus === 'approved' ? 'Record approved.' : 'Returned for revision.'),
  });

  res.json(updated);
}

async function listAuditLogs(req, res) {
  let rows;
  if (req.student.role === 'admin') {
    rows = await all('SELECT * FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT 500');
  } else if (req.student.role === 'supervisor') {
    const studentIds = await getSupervisorStudentIds(req.student.email);
    if (studentIds.length === 0) return res.json([]);
    rows = await all(
      `SELECT * FROM audit_logs
       WHERE student_id IN (${studentIds.map(() => '?').join(',')})
       ORDER BY created_at DESC, id DESC LIMIT 500`,
      studentIds
    );
  } else {
    rows = await all(
      'SELECT * FROM audit_logs WHERE student_id = ? ORDER BY created_at DESC, id DESC LIMIT 200',
      [req.student.id]
    );
  }

  res.json(rows);
}

module.exports = {
  submitRecord,
  requestCorrection,
  listCorrections,
  reviewCorrection,
  listSubmittedRecords,
  reviewRecord,
  listAuditLogs,
  recordTypes,
};
