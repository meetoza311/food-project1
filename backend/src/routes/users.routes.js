const express = require('express');
const userController = require('../controllers/userController');
const { authenticate, requireRoles } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { createUser, updateUser } = require('../middlewares/schemas');

const router = express.Router();
router.use(authenticate, requireRoles('SUPER_ADMIN'));

router.get('/', userController.list);
router.post('/', validate(createUser), userController.create);
router.put('/:id', validate(updateUser), userController.update);
router.delete('/:id', userController.remove);

module.exports = router;
