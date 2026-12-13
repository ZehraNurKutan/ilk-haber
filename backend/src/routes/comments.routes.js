const express = require('express');
const cCtrl = require('../controllers/comments.controller');
const { authRequired } = require('../middleware/auth');
const { requireRoles } = require('../middleware/admin');

const router = express.Router();

router.get(
  '/admin/list',
  authRequired,
  requireRoles('admin', 'editor'),
  cCtrl.adminList
);

router.get('/news/:newsId', cCtrl.listForNews);
router.post(
  '/news/:newsId',
  authRequired,
  cCtrl.create
);
router.put(
  '/:id/status',
  authRequired,
  requireRoles('admin', 'editor'),
  cCtrl.setStatus
);
router.delete(
  '/:id',
  authRequired,
  cCtrl.remove
);

module.exports = router;
