const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireRole = require('../middleware/roleMiddleware');
const controller = require('../controllers/completionController');

const router = express.Router();

router.get('/', asyncHandler(controller.getCompletionStatus));
router.put('/', requireRole(['admin', 'supervisor']), asyncHandler(controller.markCompleted));
router.delete('/', requireRole(['admin']), asyncHandler(controller.revokeCompletion));

module.exports = router;
