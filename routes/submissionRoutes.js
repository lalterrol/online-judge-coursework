const express = require('express');
const router = express.Router();
const controller = require('../controllers/submissionController');
const authenticateToken = require('../middleware/auth');

router.use(authenticateToken);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
