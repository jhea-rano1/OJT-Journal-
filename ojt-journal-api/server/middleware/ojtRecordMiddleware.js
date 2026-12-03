const ApiError = require('../utils/ApiError');

function requireEditableOjt(req, res, next) {
  if (req.student && req.student.completion_status === 'completed') {
    return next(
      new ApiError(
        'Your OJT completion is authorized. Your OJT records are now read-only.',
        403
      )
    );
  }

  return next();
}

module.exports = requireEditableOjt;
