const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/dashboardController');

const router = express.Router();

router.get('/', asyncHandler(controller.getDashboard));

module.exports = router;
