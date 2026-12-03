const { get } = require('../database');
const ApiError = require('./ApiError');

function sanitizeStudent(student) {
  if (!student) return null;
  const { password_hash: passwordHash, ...safeStudent } = student;
  return safeStudent;
}

async function requireStudent(req) {
  if (!req || !req.session || !req.session.studentId) {
    throw new ApiError('You must be signed in to access this record.', 401);
  }

  if (req.student) {
    return req.student;
  }

  const student = await get('SELECT * FROM students WHERE id = ?', [req.session.studentId]);
  if (!student) {
    throw new ApiError('Your account could not be found. Please sign in again.', 401);
  }

  req.student = student;
  return student;
}

module.exports = { sanitizeStudent, requireStudent };
