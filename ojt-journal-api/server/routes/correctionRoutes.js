const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireRole = require('../middleware/roleMiddleware');
const controller = require('../controllers/workflowController');

const router = express.Router();

router.get('/', asyncHandler(controller.listCorrections));
router.post('/', asyncHandler(controller.requestCorrection));
router.put('/:id/review', requireRole(['admin', 'supervisor']), asyncHandler(controller.reviewCorrection));

module.exports = router;
