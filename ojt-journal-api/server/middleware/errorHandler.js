const multer = require('multer');
const ApiError = require('../utils/ApiError');

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'The uploaded file is too large.' });
    }
    return res.status(400).json({ message: error.message });
  }

  if (error instanceof ApiError || error.status) {
    return res.status(error.status || 400).json({ message: error.message });
  }

  if (error.code === 'SQLITE_CONSTRAINT') {
    return res.status(409).json({
      message: 'This record conflicts with an existing record. Please check for duplicates.',
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request body contains invalid JSON.' });
  }

  console.error(error);
  return res.status(500).json({ message: 'An unexpected server error occurred. Please try again.' });
}

module.exports = errorHandler;
