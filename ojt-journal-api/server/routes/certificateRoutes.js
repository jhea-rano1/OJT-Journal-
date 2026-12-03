const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/certificateController');

const router = express.Router();

router.get('/', asyncHandler(controller.generateCertificate));

module.exports = router;
