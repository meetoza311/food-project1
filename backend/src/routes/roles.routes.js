const express = require('express');
const roleController = require('../controllers/roleController');
const { authenticate, requireRoles } = require('../middlewares/auth');

const router = express.Router();
router.get('/', authenticate, requireRoles('SUPER_ADMIN'), roleController.list);

module.exports = router;
