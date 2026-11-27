const { get, all, run } = require('../database');
const ApiError = require('../utils/ApiError');
const { text, requireFields, requireDate, dateRange } = require('../utils/validate');
const { requireStudent } = require('../utils/student');
const { assertStudentCanModify, writeAuditLog } = require('../utils/recordWorkflow');
const { removeStoredFile } = require('../middleware/uploadMiddleware');

async function listPhotos(req, res) {
  const student = await requireStudent(req);
  const { from, to } = dateRange(req.query.from, req.query.to);
  const search = text(req.query.search);

  const clauses = ['student_id = ?'];
  const params = [student.id];
  if (from) {
    clauses.push('activity_date >= ?');
    params.push(from);
  }
  if (to) {
    clauses.push('activity_date <= ?');
    params.push(to);
  }
  if (search) {
    clauses.push('(caption LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const photos = await all(
    `SELECT * FROM photos WHERE ${clauses.join(' AND ')}
     ORDER BY activity_date DESC, id DESC`,
    params
  );
  res.json(photos);
}

async function createPhoto(req, res) {
  try {
    const student = await requireStudent(req);
    requireFields(req.body, [['caption', 'Caption']]);
    const caption = text(req.body.caption);
    const description = text(req.body.description) || null;
    const activityDate = requireDate(req.body.activity_date, 'Activity date');

    if (!req.file) {
      throw new ApiError('Please choose a photo to upload.', 400);
    }

    const filePath = `/uploads/${req.file.filename}`;
    const result = await run(
      `INSERT INTO photos (student_id, caption, description, activity_date, file_path,
        original_name, mime_type, file_size) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        student.id,
        caption,
        description,
        activityDate,
        filePath,
        req.file.originalname,
        req.file.mimetype,
        req.file.size,
      ]
    );

    const created = await get('SELECT * FROM photos WHERE id = ?', [result.id]);
    await writeAuditLog(req, {
      studentId: student.id,
      recordType: 'photo',
      recordId: created.id,
      action: 'created',
      updatedValues: created,
      reason: 'Draft photo documentation created.',
    });

    res.status(201).json(created);
  } catch (error) {
    if (req.file) removeStoredFile(`/uploads/${req.file.filename}`);
    throw error;
  }
}

async function updatePhoto(req, res) {
  try {
    const student = await requireStudent(req);
    const existing = await get('SELECT * FROM photos WHERE id = ? AND student_id = ?', [
      req.params.id,
      student.id,
    ]);
    if (!existing) throw new ApiError('Photo not found.', 404);
    assertStudentCanModify(req, existing, 'This photo');

    requireFields(req.body, [['caption', 'Caption']]);
    const caption = text(req.body.caption);
    const description = text(req.body.description) || null;
    const activityDate = requireDate(req.body.activity_date, 'Activity date');

    const filePath = req.file ? `/uploads/${req.file.filename}` : existing.file_path;
    const originalName = req.file ? req.file.originalname : existing.original_name;
    const mimeType = req.file ? req.file.mimetype : existing.mime_type;
    const fileSize = req.file ? req.file.size : existing.file_size;

    await run(
      `UPDATE photos SET caption = ?, description = ?, activity_date = ?, file_path = ?,
       original_name = ?, mime_type = ?, file_size = ?
       WHERE id = ? AND student_id = ?`,
      [
        caption,
        description,
        activityDate,
        filePath,
        originalName,
        mimeType,
        fileSize,
        req.params.id,
        student.id,
      ]
    );

    const updated = await get('SELECT * FROM photos WHERE id = ?', [req.params.id]);
    if (req.file && existing.file_path !== filePath) {
      removeStoredFile(existing.file_path);
    }

    await writeAuditLog(req, {
      studentId: student.id,
      recordType: 'photo',
      recordId: existing.id,
      action: 'updated',
      previousValues: existing,
      updatedValues: updated,
      reason: text(req.body.reason) || 'Draft photo documentation updated.',
    });

    res.json(updated);
  } catch (error) {
    if (req.file) removeStoredFile(`/uploads/${req.file.filename}`);
    throw error;
  }
}

async function deletePhoto(req, res) {
  const student = await requireStudent(req);
  const photo = await get('SELECT * FROM photos WHERE id = ? AND student_id = ?', [
    req.params.id,
    student.id,
  ]);
  if (!photo) throw new ApiError('Photo not found.', 404);
  assertStudentCanModify(req, photo, 'This photo');

  const reason = text(req.body?.reason);
  if (!reason) throw new ApiError('A reason is required when deleting a photo.', 400);

  await run('DELETE FROM photos WHERE id = ? AND student_id = ?', [req.params.id, student.id]);
  removeStoredFile(photo.file_path);

  await writeAuditLog(req, {
    studentId: student.id,
    recordType: 'photo',
    recordId: photo.id,
    action: 'deleted',
    previousValues: photo,
    reason,
  });

  res.json({ message: 'Photo deleted successfully.' });
}

module.exports = { listPhotos, createPhoto, updatePhoto, deletePhoto };
