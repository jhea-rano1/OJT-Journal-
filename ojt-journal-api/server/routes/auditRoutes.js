const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireRole = require('../middleware/roleMiddleware');
const controller = require('../controllers/workflowController');

const router = express.Router();

router.get('/', requireRole(['admin', 'supervisor']), asyncHandler(controller.listAuditLogs));

module.exports = router;
