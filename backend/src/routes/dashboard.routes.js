const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, requireRoles } = require('../middlewares/auth');

const router = express.Router();
router.get('/stats', authenticate, requireRoles('SUPER_ADMIN'), dashboardController.stats);

module.exports = router;
