const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireRole = require('../middleware/roleMiddleware');
const requireEditableOjt = require('../middleware/ojtRecordMiddleware');
const controller = require('../controllers/companyController');

const router = express.Router();

router.get('/', asyncHandler(controller.getCompany));
router.post('/', requireEditableOjt, asyncHandler(controller.createCompany));
router.put('/', requireRole(['admin', 'supervisor']), asyncHandler(controller.updateCompany));

module.exports = router;
