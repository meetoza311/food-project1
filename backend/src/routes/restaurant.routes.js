const express = require('express');
const restaurantSettingsController = require('../controllers/restaurantSettingsController');
const { authenticate, requireRoles } = require('../middlewares/auth');

const router = express.Router();

router.get('/settings', authenticate, requireRoles('SUPER_ADMIN'), restaurantSettingsController.getOne);
router.put('/settings', authenticate, requireRoles('SUPER_ADMIN'), restaurantSettingsController.updateOne);

module.exports = router;
