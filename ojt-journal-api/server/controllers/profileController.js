const { get, run } = require('../database');
const ApiError = require('../utils/ApiError');
const {
  text,
  requireFields,
  optionalDate,
  numberValue,
  requireEmail,
} = require('../utils/validate');
const { requireStudent, sanitizeStudent } = require('../utils/student');
const { removeStoredFile } = require('../middleware/uploadMiddleware');

const profileFields = [
  'full_name',
  'student_id',
  'course',
  'year_level',
  'school_name',
  'contact_number',
  'email',
  'school_logo',
  'required_hours',
  'required_journal_entries',
  'required_weekly_reports',
  'ojt_start_date',
  'ojt_end_date',
];

function readProfile(body) {
  requireFields(body, [
    ['full_name', 'Full name'],
    ['student_id', 'Student ID'],
    ['email', 'Email address'],
  ]);

  const startDate = optionalDate(body.ojt_start_date, 'OJT start date');
  const endDate = optionalDate(body.ojt_end_date, 'OJT end date');
  if (startDate && endDate && endDate < startDate) {
    throw new ApiError('OJT end date cannot be earlier than the OJT start date.', 400);
  }

  return {
    full_name: text(body.full_name),
    student_id: text(body.student_id),
    course: text(body.course) || null,
    year_level: text(body.year_level) || null,
    school_name: text(body.school_name) || null,
    contact_number: text(body.contact_number) || null,
    email: requireEmail(body.email, 'Email address').toLowerCase(),
    school_logo: text(body.school_logo) || null,
    required_hours: numberValue(body.required_hours ?? 500, 'Required OJT hours', {
      min: 1,
      max: 100000,
      required: true,
    }),
    required_journal_entries: Math.trunc(
      numberValue(body.required_journal_entries ?? 20, 'Required journal entries', {
        min: 0,
        max: 10000,
        required: true,
      })
    ),
    required_weekly_reports: Math.trunc(
      numberValue(body.required_weekly_reports ?? 4, 'Required weekly reports', {
        min: 0,
        max: 10000,
        required: true,
      })
    ),
    ojt_start_date: startDate,
    ojt_end_date: endDate,
  };
}

async function getProfile(req, res) {
  const student = await requireStudent(req);
  res.json(sanitizeStudent(student));
}

async function createProfile(req, res) {
  throw new ApiError('Student profiles are created through account registration.', 400);
}

async function updateProfile(req, res) {
  const existing = await requireStudent(req);
  const numericFields = new Set([
    'required_hours',
    'required_journal_entries',
    'required_weekly_reports',
  ]);
  const restrictedFields = [
    'student_id',
    'course',
    'year_level',
    'required_hours',
    'required_journal_entries',
    'required_weekly_reports',
    'ojt_start_date',
    'ojt_end_date',
  ];

  if (existing.role === 'student' && existing.completion_status === 'completed') {
    restrictedFields.push('full_name', 'school_name');
  }

  if (existing.role === 'student') {
    for (const field of restrictedFields) {
      if (!Object.prototype.hasOwnProperty.call(req.body, field)) continue;

      const currentValue = numericFields.has(field)
        ? Number(existing[field] || 0)
        : text(existing[field]);
      const incomingValue = numericFields.has(field)
        ? Number(req.body[field] || 0)
        : text(req.body[field]);

      if (currentValue !== incomingValue) {
        const message =
          existing.completion_status === 'completed' &&
          ['full_name', 'school_name'].includes(field)
            ? 'Your OJT is already authorized. Only contact information can be updated.'
            : 'Only your OJT coordinator or administrator can change academic details, OJT dates, or completion requirements.';
        throw new ApiError(message, 403);
      }
    }
  }

  const mergedBody = { ...existing, ...req.body };
  if (existing.role === 'student') {
    for (const field of restrictedFields) {
      mergedBody[field] = existing[field];
    }
  }

  const profile = readProfile(mergedBody);

  const duplicate = await get(
    `SELECT id FROM students
     WHERE id <> ? AND (LOWER(email) = LOWER(?) OR LOWER(student_id) = LOWER(?))`,
    [existing.id, profile.email, profile.student_id]
  );
  if (duplicate) {
    throw new ApiError('That email address or Student ID is already used by another account.', 409);
  }

  const updateFields = profileFields.filter((field) => field !== 'school_logo');
  const values = updateFields.map((field) => profile[field]);

  await run(
    `UPDATE students SET ${updateFields.map((field) => `${field} = ?`).join(', ')},
      updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [...values, existing.id]
  );

  const student = await get('SELECT * FROM students WHERE id = ?', [existing.id]);
  req.student = student;
  res.json(sanitizeStudent(student));
}

async function uploadLogo(req, res) {
  const student = await requireStudent(req);
  if (student.role === 'student' && student.completion_status === 'completed') {
    throw new ApiError(
      'Your OJT is already authorized. The school logo can no longer be changed.',
      403
    );
  }
  if (!req.file) {
    throw new ApiError('Please choose a logo image to upload.', 400);
  }

  const logoPath = `/uploads/${req.file.filename}`;
  await run(
    'UPDATE students SET school_logo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [logoPath, student.id]
  );

  if (student.school_logo && student.school_logo !== logoPath) {
    removeStoredFile(student.school_logo);
  }

  res.json({ school_logo: logoPath });
}

module.exports = { getProfile, createProfile, updateProfile, uploadLogo };
