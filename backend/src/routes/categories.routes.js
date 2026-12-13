const express = require('express');
const catCtrl = require('../controllers/categories.controller');
const { authRequired } = require('../middleware/auth');
const { requireRoles } = require('../middleware/admin');

const router = express.Router();

router.get('/', catCtrl.list);
router.get('/:slug', catCtrl.detail);
router.post(
  '/',
  authRequired,
  requireRoles('admin'),
  catCtrl.create
);
router.put(
  '/:id',
  authRequired,
  requireRoles('admin'),
  catCtrl.update
);
router.delete(
  '/:id',
  authRequired,
  requireRoles('admin'),
  catCtrl.remove
);

module.exports = router;
