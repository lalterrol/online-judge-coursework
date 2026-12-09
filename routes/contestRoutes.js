const express = require('express');
const router = express.Router();
const controller = require('../controllers/contestController');
const authenticateToken = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');

router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', authenticateToken, isAdmin, controller.create);
router.put('/:id', authenticateToken, isAdmin, controller.update);
router.delete('/:id', authenticateToken, isAdmin, controller.remove);

module.exports = router;
