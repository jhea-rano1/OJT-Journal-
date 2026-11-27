const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireEditableOjt = require('../middleware/ojtRecordMiddleware');
const controller = require('../controllers/weeklyReportController');

const router = express.Router();

router.get('/', asyncHandler(controller.listReports));
router.get('/:id', asyncHandler(controller.getReport));
router.post('/', requireEditableOjt, asyncHandler(controller.createReport));
router.put('/:id', asyncHandler(controller.updateReport));
router.delete('/:id', asyncHandler(controller.deleteReport));

module.exports = router;
