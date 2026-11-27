const { get, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { requireStudent } = require('../utils/student');
const { getRequirementStatus } = require('../utils/requirements');
const { requireFields, text, optionalDate } = require('../utils/validate');

async function getCompletionStatus(req, res) {
  const student = await requireStudent(req);
  res.json(await getRequirementStatus(student));
}

async function markCompleted(req, res) {
  const student = await requireStudent(req);
  const requirement = await getRequirementStatus(student);

  if (!requirement.allMet) {
    const missing = [];
    if (!requirement.hoursMet) {
      missing.push(
        `${requirement.remainingHours.toFixed(2)} more training hours`
      );
    }
    if (!requirement.journalsMet) {
      missing.push(
        `${requirement.requiredJournals - requirement.journalEntries} more journal entries`
      );
    }
    if (!requirement.weeklyReportsMet) {
      missing.push(
        `${requirement.requiredWeeklyReports - requirement.weeklyReports} more weekly reports`
      );
    }
    throw new ApiError(
      `The OJT requirements are not complete. The student still needs ${missing.join(', ')}.`,
      400
    );
  }

  requireFields(req.body, [['authorized_by', 'Authorized by']]);
  const authorizedBy = text(req.body.authorized_by);
  const completionDate = optionalDate(req.body.completion_date, 'Completion date') ||
    new Date().toISOString().slice(0, 10);

  await run(
    `UPDATE students SET completion_status = 'completed', completion_date = ?,
     authorized_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [completionDate, authorizedBy, student.id]
  );

  const updatedStudent = await get('SELECT * FROM students WHERE id = ?', [student.id]);
  req.student = updatedStudent;
  res.json(await getRequirementStatus(updatedStudent));
}

async function revokeCompletion(req, res) {
  const student = await requireStudent(req);
  await run(
    `UPDATE students SET completion_status = 'in_progress', completion_date = NULL,
     authorized_by = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [student.id]
  );
  const updatedStudent = await get('SELECT * FROM students WHERE id = ?', [student.id]);
  req.student = updatedStudent;
  res.json(await getRequirementStatus(updatedStudent));
}

module.exports = { getCompletionStatus, markCompleted, revokeCompletion };
