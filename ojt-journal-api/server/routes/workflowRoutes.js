const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireRole = require('../middleware/roleMiddleware');
const controller = require('../controllers/workflowController');

const router = express.Router();

router.get('/submitted', requireRole(['admin', 'supervisor']), asyncHandler(controller.listSubmittedRecords));
router.put('/:recordType/:id/review', requireRole(['admin', 'supervisor']), asyncHandler(controller.reviewRecord));
router.post('/:recordType/:id/submit', asyncHandler(controller.submitRecord));

module.exports = router;
