const express = require('express');
const router = express.Router();
const controller = require('../controllers/mongoProblemController');
const authenticateToken = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');

router.get('/', controller.getAllProblems);
router.get('/stats', controller.getStats);
router.get('/:id', controller.getProblemById);
router.get('/:id/samples', controller.getSampleTests);
router.get('/:id/tests', authenticateToken, isAdmin, controller.getAllTests);

router.post('/', authenticateToken, isAdmin, controller.createProblem);
router.put('/:id', authenticateToken, isAdmin, controller.updateProblem);
router.delete('/:id', authenticateToken, isAdmin, controller.deleteProblem);
router.post('/:id/tests', authenticateToken, isAdmin, controller.addTest);
router.patch('/:id/tests/:testId', authenticateToken, isAdmin, controller.incrementTestPoints);
router.delete('/:id/tests/:testId', authenticateToken, isAdmin, controller.deleteTest);
router.post('/:id/tags', authenticateToken, isAdmin, controller.addTag);

module.exports = router;
