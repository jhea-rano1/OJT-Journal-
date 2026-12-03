const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireEditableOjt = require('../middleware/ojtRecordMiddleware');
const { photoUpload } = require('../middleware/uploadMiddleware');
const controller = require('../controllers/photoController');

const router = express.Router();

router.get('/', asyncHandler(controller.listPhotos));
router.post('/', requireEditableOjt, photoUpload.single('photo'), asyncHandler(controller.createPhoto));
router.put('/:id', photoUpload.single('photo'), asyncHandler(controller.updatePhoto));
router.delete('/:id', asyncHandler(controller.deletePhoto));

module.exports = router;
