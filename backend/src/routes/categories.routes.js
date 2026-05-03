const express = require('express');
const categoryController = require('../controllers/categoryController');
const { authenticate, requireRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { createCategory } = require('../middlewares/schemas');

const router = express.Router();

router.get('/', authenticate, categoryController.list);

router.post('/', authenticate, requireRoles('SUPER_ADMIN'), validate(createCategory), categoryController.create);

router.put('/:id', authenticate, requireRoles('SUPER_ADMIN'), categoryController.update);

router.delete('/:id', authenticate, requireRoles('SUPER_ADMIN'), categoryController.remove);

module.exports = router;
