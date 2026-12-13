const express = require('express');
const ctrl = require('../controllers/yorumlar.controller');
const { authRequired } = require('../middleware/auth');
const { requireRoles } = require('../middleware/admin');

const router = express.Router();

router.post('/', ctrl.createGuest);

router.get(
  '/',
  authRequired,
  requireRoles('admin', 'editor'),
  ctrl.listAll
);

router.put(
  '/:id/durum',
  authRequired,
  requireRoles('admin', 'editor'),
  ctrl.updateDurum
);

router.delete(
  '/:id',
  authRequired,
  requireRoles('admin', 'editor'),
  ctrl.remove
);

module.exports = router;
