const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { logoUpload } = require('../middleware/uploadMiddleware');
const controller = require('../controllers/profileController');

const router = express.Router();

router.get('/', asyncHandler(controller.getProfile));
router.post('/', asyncHandler(controller.createProfile));
router.put('/', asyncHandler(controller.updateProfile));
router.post('/logo', logoUpload.single('logo'), asyncHandler(controller.uploadLogo));

module.exports = router;
