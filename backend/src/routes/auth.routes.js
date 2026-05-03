const express = require('express');
const authController = require('../controllers/authController');
const { validate } = require('../middlewares/validate');
const { login } = require('../middlewares/schemas');

const router = express.Router();
router.post('/login', validate(login), authController.login);

module.exports = router;
