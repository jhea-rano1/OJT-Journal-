const { get } = require('../database');

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

async function getRequirementStatus(student) {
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

  const requiredHours = round2(student.required_hours);
  const completedHours = round2(attendance.hours);
  const requiredJournals = Number(student.required_journal_entries) || 0;
  const requiredWeeklyReports = Number(student.required_weekly_reports) || 0;
  const journalEntries = journals.count;
  const weeklyReports = weekly.count;

  const hoursMet = completedHours >= requiredHours;
  const journalsMet = journalEntries >= requiredJournals;
  const weeklyReportsMet = weeklyReports >= requiredWeeklyReports;

  return {
    requiredHours,
    completedHours,
    remainingHours: round2(Math.max(requiredHours - completedHours, 0)),
    hoursMet,
    requiredJournals,
    journalEntries,
    journalsMet,
    requiredWeeklyReports,
    weeklyReports,
    weeklyReportsMet,
    allMet: hoursMet && journalsMet && weeklyReportsMet,
    attendanceDays: attendance.days,
    completionStatus: student.completion_status || 'in_progress',
    completionDate: student.completion_date,
    authorizedBy: student.authorized_by,
  };
}

module.exports = { getRequirementStatus, round2 };
