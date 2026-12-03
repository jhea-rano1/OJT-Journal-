const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/authController');

const router = express.Router();

router.post('/register', asyncHandler(controller.register));
router.post('/login', asyncHandler(controller.login));
router.get('/me', asyncHandler(controller.getCurrentUser));
router.post('/logout', asyncHandler(controller.logout));

module.exports = router;
