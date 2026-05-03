const express = require('express');
const publicSiteController = require('../controllers/publicSiteController');

const router = express.Router();

router.get('/site', publicSiteController.site);
router.get('/menu', publicSiteController.menu);

module.exports = router;
