const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireEditableOjt = require('../middleware/ojtRecordMiddleware');
const controller = require('../controllers/journalController');

const router = express.Router();

router.get('/', asyncHandler(controller.listJournals));
router.get('/:id', asyncHandler(controller.getJournal));
router.post('/', requireEditableOjt, asyncHandler(controller.createJournal));
router.put('/:id', asyncHandler(controller.updateJournal));
router.delete('/:id', asyncHandler(controller.deleteJournal));

module.exports = router;
