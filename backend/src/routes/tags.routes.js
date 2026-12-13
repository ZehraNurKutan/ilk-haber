const express = require('express');
const tagsCtrl = require('../controllers/tags.controller');
const { authRequired } = require('../middleware/auth');
const { requireRoles } = require('../middleware/admin');

const router = express.Router();

router.get('/', tagsCtrl.list);
router.post(
  '/',
  authRequired,
  requireRoles('admin', 'editor'),
  tagsCtrl.create
);
router.delete(
  '/:id',
  authRequired,
  requireRoles('admin'),
  tagsCtrl.remove
);

module.exports = router;
