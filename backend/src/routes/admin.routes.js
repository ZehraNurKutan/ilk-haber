const express = require('express');
const adminCtrl = require('../controllers/admin.controller');
const { authRequired } = require('../middleware/auth');
const { requireRoles } = require('../middleware/admin');

const router = express.Router();

router.get('/stats', authRequired, requireRoles('admin'), adminCtrl.stats);

module.exports = router;
