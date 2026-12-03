const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireEditableOjt = require('../middleware/ojtRecordMiddleware');
const controller = require('../controllers/attendanceController');

const router = express.Router();

router.get('/', asyncHandler(controller.listAttendance));
router.post('/', requireEditableOjt, asyncHandler(controller.createAttendance));
router.put('/:id', asyncHandler(controller.updateAttendance));
router.delete('/:id', asyncHandler(controller.deleteAttendance));

module.exports = router;
