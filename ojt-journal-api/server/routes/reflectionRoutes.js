const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/reflectionController');

const router = express.Router();

router.get('/', asyncHandler(controller.listReflections));
router.get('/:id', asyncHandler(controller.getReflection));
router.post('/', asyncHandler(controller.createReflection));
router.put('/:id', asyncHandler(controller.updateReflection));
router.delete('/:id', asyncHandler(controller.deleteReflection));

module.exports = router;
