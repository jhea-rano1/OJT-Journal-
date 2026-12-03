const { get, all } = require('../database');
const { requireStudent, sanitizeStudent } = require('../utils/student');
const { getRequirementStatus } = require('../utils/requirements');

async function getDashboard(req, res) {
  const student = await requireStudent(req);

  const requirement = await getRequirementStatus(student);
  const journalCount = await get('SELECT COUNT(*) AS count FROM journals WHERE student_id = ?', [
    student.id,
  ]);
  const activities = await get(
    `SELECT COUNT(*) AS count FROM journals
     WHERE student_id = ? AND TRIM(COALESCE(activities_performed, '')) <> ''`,
    [student.id]
  );
  const weeklyCount = await get(
    'SELECT COUNT(*) AS count FROM weekly_reports WHERE student_id = ?',
    [student.id]
  );
  const reflectionCount = await get(
    'SELECT COUNT(*) AS count FROM reflections WHERE student_id = ?',
    [student.id]
  );
  const photoCount = await get('SELECT COUNT(*) AS count FROM photos WHERE student_id = ?', [
    student.id,
  ]);
  const evaluationCount = await get(
    'SELECT COUNT(*) AS count FROM evaluations WHERE student_id = ?',
    [student.id]
  );

  const recentJournals = await all(
    'SELECT * FROM journals WHERE student_id = ? ORDER BY entry_date DESC, id DESC LIMIT 5',
    [student.id]
  );
  const recentAttendance = await all(
    'SELECT * FROM attendance WHERE student_id = ? ORDER BY date DESC, id DESC LIMIT 5',
    [student.id]
  );

  const percent =
    requirement.requiredHours > 0
      ? Math.min(
          100,
          Math.round((requirement.completedHours / requirement.requiredHours) * 1000) / 10
        )
      : 0;

  res.json({
    profile: sanitizeStudent(student),
    stats: {
      journalEntries: journalCount.count,
      totalHours: requirement.completedHours,
      completedActivities: activities.count,
      weeklyReports: weeklyCount.count,
      reflections: reflectionCount.count,
      photos: photoCount.count,
      attendanceDays: requirement.attendanceDays,
      evaluations: evaluationCount.count,
    },
    progress: {
      requiredHours: requirement.requiredHours,
      completedHours: requirement.completedHours,
      remainingHours: requirement.remainingHours,
      percent,
    },
    requirements: {
      requiredJournals: requirement.requiredJournals,
      journalEntries: requirement.journalEntries,
      journalsMet: requirement.journalsMet,
      requiredWeeklyReports: requirement.requiredWeeklyReports,
      weeklyReports: requirement.weeklyReports,
      weeklyReportsMet: requirement.weeklyReportsMet,
      hoursMet: requirement.hoursMet,
      allMet: requirement.allMet,
    },
    completion: {
      status: requirement.completionStatus,
      completionDate: requirement.completionDate,
      authorizedBy: requirement.authorizedBy,
    },
    recentJournals,
    recentAttendance,
  });
}

module.exports = { getDashboard };
