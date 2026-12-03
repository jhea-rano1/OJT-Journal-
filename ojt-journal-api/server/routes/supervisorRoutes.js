const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireRole = require('../middleware/roleMiddleware');
const requireEditableOjt = require('../middleware/ojtRecordMiddleware');
const controller = require('../controllers/supervisorController');

const router = express.Router();

router.get('/', asyncHandler(controller.getSupervisor));
router.post('/', requireEditableOjt, asyncHandler(controller.createSupervisor));
router.put('/', requireRole(['admin', 'supervisor']), asyncHandler(controller.updateSupervisor));

module.exports = router;
