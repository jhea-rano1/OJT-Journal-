const { get, all, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { text, requireDate, numberValue } = require('../utils/validate');
const { requireStudent } = require('../utils/student');

const criteria = [
  ['work_performance', 'Work performance'],
  ['attendance_punctuality', 'Attendance and punctuality'],
  ['communication_skills', 'Communication skills'],
  ['teamwork_cooperation', 'Teamwork and cooperation'],
  ['technical_skills', 'Technical skills'],
  ['work_attitude', 'Work attitude'],
];

function readEvaluation(body) {
  const evaluationDate = requireDate(body.evaluation_date, 'Evaluation date');
  const ratings = {};
  criteria.forEach(([field, label]) => {
    ratings[field] = Math.trunc(
      numberValue(body[field], label, { min: 1, max: 5, required: true })
    );
  });

  const total = criteria.reduce((sum, [field]) => sum + ratings[field], 0);
  const overallRating = Math.round((total / criteria.length) * 100) / 100;

  return {
    evaluation_date: evaluationDate,
    ...ratings,
    overall_rating: overallRating,
    supervisor_comments: text(body.supervisor_comments) || null,
  };
}

async function listEvaluations(req, res) {
  const student = await requireStudent(req);
  const evaluations = await all(
    'SELECT * FROM evaluations WHERE student_id = ? ORDER BY evaluation_date DESC, id DESC',
    [student.id]
  );
  res.json(evaluations);
}

async function getEvaluation(req, res) {
  const student = await requireStudent(req);
  const evaluation = await get('SELECT * FROM evaluations WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!evaluation) throw new ApiError('Supervisor evaluation not found.', 404);
  res.json(evaluation);
}

async function createEvaluation(req, res) {
  const student = await requireStudent(req);
  const evaluation = readEvaluation(req.body);
  const result = await run(
    `INSERT INTO evaluations (student_id, evaluation_date, work_performance,
      attendance_punctuality, communication_skills, teamwork_cooperation,
      technical_skills, work_attitude, overall_rating, supervisor_comments)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      student.id,
      evaluation.evaluation_date,
      evaluation.work_performance,
      evaluation.attendance_punctuality,
      evaluation.communication_skills,
      evaluation.teamwork_cooperation,
      evaluation.technical_skills,
      evaluation.work_attitude,
      evaluation.overall_rating,
      evaluation.supervisor_comments,
    ]
  );
  res.status(201).json(await get('SELECT * FROM evaluations WHERE id = ?', [result.id]));
}

async function updateEvaluation(req, res) {
  const student = await requireStudent(req);
  const existing = await get('SELECT id FROM evaluations WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!existing) throw new ApiError('Supervisor evaluation not found.', 404);

  const evaluation = readEvaluation(req.body);
  await run(
    `UPDATE evaluations SET evaluation_date = ?, work_performance = ?,
     attendance_punctuality = ?, communication_skills = ?, teamwork_cooperation = ?,
     technical_skills = ?, work_attitude = ?, overall_rating = ?, supervisor_comments = ?,
     updated_at = CURRENT_TIMESTAMP WHERE id = ? AND student_id = ?`,
    [
      evaluation.evaluation_date,
      evaluation.work_performance,
      evaluation.attendance_punctuality,
      evaluation.communication_skills,
      evaluation.teamwork_cooperation,
      evaluation.technical_skills,
      evaluation.work_attitude,
      evaluation.overall_rating,
      evaluation.supervisor_comments,
      req.params.id,
      student.id,
    ]
  );
  res.json(await get('SELECT * FROM evaluations WHERE id = ?', [req.params.id]));
}

async function deleteEvaluation(req, res) {
  const student = await requireStudent(req);
  const result = await run('DELETE FROM evaluations WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (result.changes === 0) throw new ApiError('Supervisor evaluation not found.', 404);
  res.json({ message: 'Supervisor evaluation deleted successfully.' });
}

module.exports = {
  criteria,
  listEvaluations,
  getEvaluation,
  createEvaluation,
  updateEvaluation,
  deleteEvaluation,
};
