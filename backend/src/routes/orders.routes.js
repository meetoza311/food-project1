const express = require('express');
const orderController = require('../controllers/orderController');
const { authenticate, requireRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { orderItems, updateOrderItems, orderStatus, orderItemLineStatus } = require('../middlewares/schemas');

const router = express.Router();

router.use(authenticate);

router.get('/', orderController.list);
router.get('/:id/invoice', requireRoles('SUPER_ADMIN', 'COUNTER_ADMIN'), orderController.invoice);
router.patch(
  '/:id/items/:itemId/line-status',
  requireRoles('SUPER_ADMIN', 'KITCHEN_ADMIN'),
  validate(orderItemLineStatus),
  orderController.updateItemLineStatus,
);
router.get('/:id', orderController.getById);

router.post('/', requireRoles('SUPER_ADMIN', 'COUNTER_ADMIN'), validate(orderItems), orderController.create);

router.patch('/:id/status', requireRoles('SUPER_ADMIN', 'KITCHEN_ADMIN'), validate(orderStatus), orderController.updateStatus);

router.put('/:id', requireRoles('SUPER_ADMIN', 'COUNTER_ADMIN'), validate(updateOrderItems), orderController.updateItems);

router.delete('/:id', requireRoles('SUPER_ADMIN'), orderController.remove);

module.exports = router;
