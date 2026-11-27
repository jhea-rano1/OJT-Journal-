const ApiError = require('../utils/ApiError');

function requireRole(allowedRoles) {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return function roleMiddleware(req, res, next) {
    if (!req.student) {
      return res.status(401).json({ message: 'You must be signed in to access this resource.' });
    }

    if (!roles.includes(req.student.role)) {
      return next(
        new ApiError('You do not have permission to perform this action.', 403)
      );
    }

    return next();
  };
}

module.exports = requireRole;
