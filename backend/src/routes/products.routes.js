const express = require('express');
const productController = require('../controllers/productController');
const { authenticate, requireRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { createProduct, updateProduct, patchStock } = require('../middlewares/schemas');

const router = express.Router();

router.get('/', authenticate, productController.list);

router.post('/', authenticate, requireRoles('SUPER_ADMIN'), validate(createProduct), productController.create);

router.put('/:id', authenticate, requireRoles('SUPER_ADMIN'), validate(updateProduct), productController.update);

router.delete('/:id', authenticate, requireRoles('SUPER_ADMIN'), productController.remove);

router.patch('/:id/stock', authenticate, requireRoles('SUPER_ADMIN', 'KITCHEN_ADMIN'), validate(patchStock), productController.patchStock);

module.exports = router;
