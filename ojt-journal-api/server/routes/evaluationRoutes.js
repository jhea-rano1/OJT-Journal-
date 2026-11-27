const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const requireRole = require('../middleware/roleMiddleware');
const controller = require('../controllers/evaluationController');

const router = express.Router();

router.get('/', asyncHandler(controller.listEvaluations));
router.get('/:id', asyncHandler(controller.getEvaluation));
router.post('/', requireRole(['admin', 'supervisor']), asyncHandler(controller.createEvaluation));
router.put('/:id', requireRole(['admin', 'supervisor']), asyncHandler(controller.updateEvaluation));
router.delete('/:id', requireRole(['admin']), asyncHandler(controller.deleteEvaluation));

module.exports = router;
