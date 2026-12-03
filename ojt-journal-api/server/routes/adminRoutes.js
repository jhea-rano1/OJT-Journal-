const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireRole = require('../middleware/roleMiddleware');
const controller = require('../controllers/adminController');

const router = express.Router();

router.get('/', requireRole(['admin']), asyncHandler(controller.getAdminStats));
router.get('/students', requireRole(['admin']), asyncHandler(controller.listStudents));
router.get('/students/:id', requireRole(['admin']), asyncHandler(controller.getStudentDetail));
router.put(
  '/students/:id/complete',
  requireRole(['admin']),
  asyncHandler(controller.markStudentCompleted)
);
router.delete(
  '/students/:id/complete',
  requireRole(['admin']),
  asyncHandler(controller.revokeStudentCompletion)
);

module.exports = router;
