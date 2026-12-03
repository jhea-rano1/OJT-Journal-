const { get, all } = require('../database');
const { requireStudent } = require('../utils/student');
const { getRequirementStatus } = require('../utils/requirements');
const { dateRange } = require('../utils/validate');

async function getReportSummary(req, res) {
  const student = await requireStudent(req);
  const { from, to } = dateRange(req.query.from, req.query.to);

  const journalClauses = ['student_id = ?'];
  const journalParams = [student.id];
  const attendanceClauses = ['student_id = ?'];
  const attendanceParams = [student.id];
  const weeklyClauses = ['student_id = ?'];
  const weeklyParams = [student.id];
  const reflectionClauses = ['student_id = ?'];
  const reflectionParams = [student.id];

  if (from) {
    journalClauses.push('entry_date >= ?');
    journalParams.push(from);
    attendanceClauses.push('date >= ?');
    attendanceParams.push(from);
    weeklyClauses.push('start_date >= ?');
    weeklyParams.push(from);
    reflectionClauses.push('date >= ?');
    reflectionParams.push(from);
  }
  if (to) {
    journalClauses.push('entry_date <= ?');
    journalParams.push(to);
    attendanceClauses.push('date <= ?');
    attendanceParams.push(to);
    weeklyClauses.push('end_date <= ?');
    weeklyParams.push(to);
    reflectionClauses.push('date <= ?');
    reflectionParams.push(to);
  }

  const journals = await all(
    `SELECT * FROM journals WHERE ${journalClauses.join(' AND ')}
     ORDER BY entry_date DESC, id DESC`,
    journalParams
  );
  const attendance = await all(
    `SELECT * FROM attendance WHERE ${attendanceClauses.join(' AND ')}
     ORDER BY date DESC, id DESC`,
    attendanceParams
  );
  const weeklyReports = await all(
    `SELECT * FROM weekly_reports WHERE ${weeklyClauses.join(' AND ')}
     ORDER BY week_number DESC, id DESC`,
    weeklyParams
  );
  const reflections = await all(
    `SELECT * FROM reflections WHERE ${reflectionClauses.join(' AND ')}
     ORDER BY date DESC, id DESC`,
    reflectionParams
  );
  const evaluations = await all(
    'SELECT * FROM evaluations WHERE student_id = ? ORDER BY evaluation_date DESC, id DESC',
    [student.id]
  );

  const attendanceTotals = await get(
    `SELECT COALESCE(SUM(total_hours), 0) AS hours, COUNT(*) AS days,
      MIN(date) AS firstDate, MAX(date) AS lastDate
     FROM attendance WHERE ${attendanceClauses.join(' AND ')}`,
    attendanceParams
  );

  const requirement = await getRequirementStatus(student);
  const photoCount = await get('SELECT COUNT(*) AS count FROM photos WHERE student_id = ?', [
    student.id,
  ]);

  res.json({
    range: { from: from || null, to: to || null },
    profile: {
      full_name: student.full_name,
      student_id: student.student_id,
      course: student.course,
      year_level: student.year_level,
      school_name: student.school_name,
      ojt_start_date: student.ojt_start_date,
      ojt_end_date: student.ojt_end_date,
    },
    totals: {
      journalEntries: journals.length,
      weeklyReports: weeklyReports.length,
      reflections: reflections.length,
      photos: photoCount.count,
      evaluations: evaluations.length,
      attendanceDays: attendanceTotals.days,
      trainingHours: Math.round(Number(attendanceTotals.hours) * 100) / 100,
    },
    attendanceSummary: {
      days: attendanceTotals.days,
      totalHours: Math.round(Number(attendanceTotals.hours) * 100) / 100,
      firstDate: attendanceTotals.firstDate,
      lastDate: attendanceTotals.lastDate,
      records: attendance,
    },
    dailyActivities: journals.map((journal) => ({
      id: journal.id,
      entry_date: journal.entry_date,
      assigned_tasks: journal.assigned_tasks,
      activities_performed: journal.activities_performed,
      skills_learned: journal.skills_learned,
    })),
    weeklySummary: weeklyReports,
    reflectionsSummary: reflections,
    evaluationsSummary: evaluations,
    progress: requirement,
  });
}

module.exports = { getReportSummary };
