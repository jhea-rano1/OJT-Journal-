const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/reportController');

const router = express.Router();

router.get('/summary', asyncHandler(controller.getReportSummary));

module.exports = router;
