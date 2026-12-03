const { get, all, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { requireStudent } = require('../utils/student');
const { getRequirementStatus } = require('../utils/requirements');
const { text, requireFields, optionalDate } = require('../utils/validate');

async function getAdminStats(req, res) {
  const studentCount = await get(
    "SELECT COUNT(*) AS count FROM students WHERE role = 'student'"
  );
  const adminCount = await get(
    "SELECT COUNT(*) AS count FROM students WHERE role = 'admin'"
  );
  const supervisorCount = await get(
    "SELECT COUNT(*) AS count FROM students WHERE role = 'supervisor'"
  );
  const completedCount = await get(
    "SELECT COUNT(*) AS count FROM students WHERE completion_status = 'completed'"
  );
  const inProgressCount = await get(
    "SELECT COUNT(*) AS count FROM students WHERE completion_status = 'in_progress'"
  );

  const totalHours = await get(
    `SELECT COALESCE(SUM(total_hours), 0) AS hours FROM attendance
     WHERE status IN ('submitted', 'approved')`
  );
  const totalJournals = await get(
    `SELECT COUNT(*) AS count FROM journals
     WHERE TRIM(COALESCE(activities_performed, '')) <> ''
       AND status IN ('submitted', 'approved')`
  );
  const totalWeeklyReports = await get(
    `SELECT COUNT(*) AS count FROM weekly_reports
     WHERE status IN ('submitted', 'approved')`
  );
  const totalReflections = await get(
    `SELECT COUNT(*) AS count FROM reflections
     WHERE status IN ('submitted', 'approved')`
  );
  const totalPhotos = await get(`SELECT COUNT(*) AS count FROM photos`);

  const pendingSubmissions = await get(
    `SELECT COUNT(*) AS count FROM (
      SELECT id FROM journals WHERE status = 'submitted'
      UNION ALL SELECT id FROM weekly_reports WHERE status = 'submitted'
      UNION ALL SELECT id FROM reflections WHERE status = 'submitted'
      UNION ALL SELECT id FROM attendance WHERE status = 'submitted'
      UNION ALL SELECT id FROM photos WHERE status = 'submitted'
    )`
  );

  res.json({
    totalStudents: studentCount.count,
    totalAdmins: adminCount.count,
    totalSupervisors: supervisorCount.count,
    completedStudents: completedCount.count,
    inProgressStudents: inProgressCount.count,
    totalHours: Number(totalHours.hours || 0),
    totalJournals: totalJournals.count,
    totalWeeklyReports: totalWeeklyReports.count,
    totalReflections: totalReflections.count,
    totalPhotos: totalPhotos.count,
    pendingSubmissions: pendingSubmissions.count,
  });
}

async function listStudents(req, res) {
  const students = await all(
    `SELECT id, full_name, student_id, course, year_level, school_name, email,
            role, completion_status, completion_date, authorized_by, created_at,
            required_hours, required_journal_entries, required_weekly_reports
     FROM students
     ORDER BY created_at DESC`
  );

  const enriched = await Promise.all(
    students.map(async (student) => {
      const attendance = await get(
        `SELECT COALESCE(SUM(total_hours), 0) AS hours, COUNT(*) AS days
         FROM attendance
         WHERE student_id = ? AND status IN ('submitted', 'approved')`,
        [student.id]
      );
      const journals = await get(
        `SELECT COUNT(*) AS count FROM journals
         WHERE student_id = ?
           AND TRIM(COALESCE(activities_performed, '')) <> ''
           AND status IN ('submitted', 'approved')`,
        [student.id]
      );
      const weekly = await get(
        `SELECT COUNT(*) AS count FROM weekly_reports
         WHERE student_id = ? AND status IN ('submitted', 'approved')`,
        [student.id]
      );
      const reflections = await get(
        `SELECT COUNT(*) AS count FROM reflections
         WHERE student_id = ? AND status IN ('submitted', 'approved')`,
        [student.id]
      );
      const photos = await get(
        `SELECT COUNT(*) AS count FROM photos WHERE student_id = ?`,
        [student.id]
      );
      const pending = await get(
        `SELECT COUNT(*) AS count FROM (
          SELECT id FROM journals WHERE student_id = ? AND status = 'submitted'
          UNION ALL SELECT id FROM weekly_reports WHERE student_id = ? AND status = 'submitted'
          UNION ALL SELECT id FROM reflections WHERE student_id = ? AND status = 'submitted'
          UNION ALL SELECT id FROM attendance WHERE student_id = ? AND status = 'submitted'
          UNION ALL SELECT id FROM photos WHERE student_id = ? AND status = 'submitted'
        )`,
        [student.id, student.id, student.id, student.id, student.id]
      );

      return {
        id: student.id,
        full_name: student.full_name,
        student_id: student.student_id,
        course: student.course,
        year_level: student.year_level,
        school_name: student.school_name,
        email: student.email,
        role: student.role,
        completion_status: student.completion_status,
        completion_date: student.completion_date,
        authorized_by: student.authorized_by,
        created_at: student.created_at,
        totalHours: Number(attendance.hours || 0),
        attendanceDays: attendance.days,
        journals: journals.count,
        weeklyReports: weekly.count,
        reflections: reflections.count,
        photos: photos.count,
        pendingSubmissions: pending.count,
      };
    })
  );

  res.json(enriched);
}

async function getStudentDetail(req, res) {
  const student = await get('SELECT * FROM students WHERE id = ?', [req.params.id]);
  if (!student) throw new ApiError('Student not found.', 404);

  const requirement = await getRequirementStatus(student);

  const journals = await all(
    `SELECT * FROM journals WHERE student_id = ? ORDER BY entry_date DESC, id DESC LIMIT 10`,
    [student.id]
  );
  const weeklyReports = await all(
    `SELECT * FROM weekly_reports WHERE student_id = ? ORDER BY week_number DESC, id DESC LIMIT 10`,
    [student.id]
  );
  const reflections = await all(
    `SELECT * FROM reflections WHERE student_id = ? ORDER BY date DESC, id DESC LIMIT 10`,
    [student.id]
  );
  const attendance = await all(
    `SELECT * FROM attendance WHERE student_id = ? ORDER BY date DESC, id DESC LIMIT 10`,
    [student.id]
  );
  const photos = await all(
    `SELECT * FROM photos WHERE student_id = ? ORDER BY activity_date DESC, id DESC LIMIT 10`,
    [student.id]
  );

  res.json({
    student: {
      id: student.id,
      full_name: student.full_name,
      student_id: student.student_id,
      course: student.course,
      year_level: student.year_level,
      school_name: student.school_name,
      email: student.email,
      role: student.role,
      completion_status: student.completion_status,
      completion_date: student.completion_date,
      authorized_by: student.authorized_by,
      created_at: student.created_at,
      required_hours: student.required_hours,
      required_journal_entries: student.required_journal_entries,
      required_weekly_reports: student.required_weekly_reports,
    },
    requirement,
    recentRecords: {
      journals,
      weeklyReports,
      reflections,
      attendance,
      photos,
    },
  });
}

async function markStudentCompleted(req, res) {
  const student = await get('SELECT * FROM students WHERE id = ?', [req.params.id]);
  if (!student) throw new ApiError('Student not found.', 404);

  const requirement = await getRequirementStatus(student);
  if (!requirement.allMet) {
    const missing = [];
    if (!requirement.hoursMet) {
      missing.push(`${requirement.remainingHours.toFixed(2)} more training hours`);
    }
    if (!requirement.journalsMet) {
      missing.push(`${requirement.requiredJournals - requirement.journalEntries} more journal entries`);
    }
    if (!requirement.weeklyReportsMet) {
      missing.push(`${requirement.requiredWeeklyReports - requirement.weeklyReports} more weekly reports`);
    }
    throw new ApiError(
      `The OJT requirements are not complete. The student still needs ${missing.join(', ')}.`,
      400
    );
  }

  requireFields(req.body, [['authorized_by', 'Authorized by']]);
  const authorizedBy = text(req.body.authorized_by);
  const completionDate =
    optionalDate(req.body.completion_date, 'Completion date') ||
    new Date().toISOString().slice(0, 10);

  await run(
    `UPDATE students SET completion_status = 'completed', completion_date = ?,
     authorized_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [completionDate, authorizedBy, student.id]
  );

  await run(
    `INSERT INTO audit_logs (
      student_id, record_type, record_id, action, updated_values,
      performed_by, performed_by_name, reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      student.id,
      'student',
      student.id,
      'completed',
      JSON.stringify({ completion_status: 'completed', completion_date: completionDate, authorized_by: authorizedBy }),
      req.student.id,
      req.student.full_name,
      'Admin marked OJT as completed.',
    ]
  );

  const updatedStudent = await get('SELECT * FROM students WHERE id = ?', [student.id]);
  res.json(await getRequirementStatus(updatedStudent));
}

async function revokeStudentCompletion(req, res) {
  const student = await get('SELECT * FROM students WHERE id = ?', [req.params.id]);
  if (!student) throw new ApiError('Student not found.', 404);

  await run(
    `UPDATE students SET completion_status = 'in_progress', completion_date = NULL,
     authorized_by = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [student.id]
  );

  await run(
    `INSERT INTO audit_logs (
      student_id, record_type, record_id, action, previous_values,
      performed_by, performed_by_name, reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      student.id,
      'student',
      student.id,
      'revoked',
      JSON.stringify({ completion_status: student.completion_status }),
      req.student.id,
      req.student.full_name,
      'Admin revoked OJT completion.',
    ]
  );

  const updatedStudent = await get('SELECT * FROM students WHERE id = ?', [student.id]);
  res.json(await getRequirementStatus(updatedStudent));
}

module.exports = {
  getAdminStats,
  listStudents,
  getStudentDetail,
  markStudentCompleted,
  revokeStudentCompletion,
};
