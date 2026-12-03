const fs = require('fs');
const path = require('path');
const express = require('express');
const { get } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.get(
  '/:filename',
  asyncHandler(async (req, res) => {
    const filename = path.basename(req.params.filename);
    const publicPath = `/uploads/${filename}`;

    const [photo, owner] = await Promise.all([
      get('SELECT id FROM photos WHERE file_path = ? AND student_id = ?', [publicPath, req.student.id]),
      get('SELECT school_logo FROM students WHERE id = ?', [req.student.id]),
    ]);

    const ownsFile = Boolean(photo) || owner?.school_logo === publicPath;
    if (!ownsFile) {
      throw new ApiError('File not found.', 404);
    }

    const absolutePath = path.join(__dirname, '..', 'uploads', filename);
    if (!fs.existsSync(absolutePath)) {
      throw new ApiError('File not found.', 404);
    }

    res.sendFile(absolutePath);
  })
);

module.exports = router;
