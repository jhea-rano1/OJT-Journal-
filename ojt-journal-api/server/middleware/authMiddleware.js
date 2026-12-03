const { get } = require('../database');
const ApiError = require('../utils/ApiError');

async function requireAuth(req, res, next) {
  try {
    const studentId = req.session && req.session.studentId;

    if (!studentId) {
      return res.status(401).json({ message: 'You must be signed in to access this resource.' });
    }

    const student = await get(
      `SELECT s.*,
        CASE WHEN a.student_id IS NOT NULL THEN 'admin' ELSE s.role END AS role
       FROM students s
       LEFT JOIN admins a ON s.id = a.student_id
       WHERE s.id = ?`,
      [studentId]
    );
    if (!student) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: 'Your account session is no longer valid. Please sign in again.' });
    }

    req.student = student;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = requireAuth;
