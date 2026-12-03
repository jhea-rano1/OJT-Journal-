const bcrypt = require('bcrypt');
const { get, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { text, requireFields, emailValue } = require('../utils/validate');
const { sanitizeStudent } = require('../utils/student');

const BCRYPT_ROUNDS = 12;
const REMEMBER_ME_DURATION = 30 * 24 * 60 * 60 * 1000;

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

async function register(req, res) {
  requireFields(req.body, [
    ['full_name', 'Full name'],
    ['student_id', 'Student ID'],
    ['email', 'Email address'],
    ['password', 'Password'],
  ]);

  const fullName = text(req.body.full_name);
  const studentId = text(req.body.student_id);
  const email = emailValue(req.body.email, 'Email address').toLowerCase();
  const course = text(req.body.course) || null;
  const yearLevel = text(req.body.year_level) || null;
  const password = String(req.body.password || '');

  if (password.length < 8) {
    throw new ApiError('Password must be at least 8 characters long.', 400);
  }

  if (req.body.confirm_password !== undefined && password !== String(req.body.confirm_password)) {
    throw new ApiError('Password and confirm password do not match.', 400);
  }

  const duplicate = await get(
    `SELECT id, email, student_id FROM students
     WHERE LOWER(email) = LOWER(?) OR LOWER(student_id) = LOWER(?) LIMIT 1`,
    [email, studentId]
  );

  if (duplicate) {
    if (String(duplicate.email || '').toLowerCase() === email) {
      throw new ApiError('An account with this email address already exists.', 409);
    }
    throw new ApiError('An account with this Student ID already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const result = await run(
    `INSERT INTO students (
      full_name, student_id, course, year_level, email, password_hash, role
    ) VALUES (?, ?, ?, ?, ?, ?, 'student')`,
    [fullName, studentId, course, yearLevel, email, passwordHash]
  );

  const student = await get('SELECT * FROM students WHERE id = ?', [result.id]);
  res.status(201).json({
    message: 'Student account created successfully.',
    user: sanitizeStudent(student),
  });
}

async function login(req, res) {
  requireFields(req.body, [
    ['identifier', 'Email address or Student ID'],
    ['password', 'Password'],
  ]);

  const identifier = text(req.body.identifier);
  const password = String(req.body.password || '');

  const student = await get(
    `SELECT s.*,
      CASE WHEN a.student_id IS NOT NULL THEN 'admin' ELSE s.role END AS role
     FROM students s
     LEFT JOIN admins a ON s.id = a.student_id
     WHERE LOWER(s.email) = LOWER(?) OR LOWER(s.student_id) = LOWER(?) LIMIT 1`,
    [identifier, identifier]
  );

  if (!student || !student.password_hash) {
    throw new ApiError('Invalid email, Student ID, or password.', 401);
  }

  const passwordMatches = await bcrypt.compare(password, student.password_hash);
  if (!passwordMatches) {
    throw new ApiError('Invalid email, Student ID, or password.', 401);
  }

  await regenerateSession(req);
  req.session.studentId = student.id;
  req.session.role = student.role || 'student';
  req.session.cookie.maxAge =
    req.body.remember === true ? REMEMBER_ME_DURATION : null;

  await saveSession(req);

  res.json({
    message: 'Signed in successfully.',
    user: sanitizeStudent(student),
  });
}

async function getCurrentUser(req, res) {
  if (!req.session || !req.session.studentId) {
    return res.json({ user: null });
  }

  const student = await get('SELECT * FROM students WHERE id = ?', [req.session.studentId]);
  if (!student) {
    return res.json({ user: null });
  }

  return res.json({ user: sanitizeStudent(student) });
}

async function logout(req, res) {
  await new Promise((resolve, reject) => {
    req.session.destroy((error) => {
      if (error) reject(new ApiError('Unable to sign out. Please try again.', 500));
      else resolve();
    });
  });

  res.clearCookie('ojt.sid');
  res.json({ message: 'Signed out successfully.' });
}

module.exports = { register, login, getCurrentUser, logout };
